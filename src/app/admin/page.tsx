"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Logo, Mark } from "@/components/Logo";
import { addDays, formatLongDate } from "@/lib/time";

// ============================================================================
// Tipos
// ============================================================================
type Status = "pending" | "waitlist" | "confirmed" | "cancelled" | "completed" | "no_show";
type Res = {
  id: string;
  code: string;
  name: string;
  phone: string;
  email: string;
  partySize: number;
  seating: "adentro" | "afuera";
  date: string;
  time: string;
  comments: string | null;
  status: Status;
  cancelledBy: "customer" | "admin" | null;
  adminNotes: string | null;
  waitMinutes: number | null;
  readyAt: string | null;
  createdAt: string;
};
type Stats = {
  date: string;
  today: string;
  pending: { count: number; covers: number };
  confirmed: { count: number; covers: number };
  cancelled: { count: number; covers: number };
  activeCount: number;
  activeCovers: number;
};
type Settings = {
  timezone: string;
  slotMinutes: number;
  capacityPerSlot: number;
  maxPartySize: number;
  minAdvanceMinutes: number;
  bookingWindowDays: number;
  modifyCancelLimitHours: number;
  autoConfirm: boolean;
};
type Hour = { weekday: number; label: string | null; startTime: string; lastSeating: string };

const STATUS: Record<Status, { label: string; cls: string }> = {
  pending: { label: "Pendiente", cls: "bg-tostado/25 text-[#7a5a36]" },
  waitlist: { label: "En espera", cls: "bg-brasa/20 text-brasa-2" },
  confirmed: { label: "Confirmada", cls: "bg-salvia/25 text-[#4f5540]" },
  cancelled: { label: "Cancelada", cls: "bg-carbon/10 text-tinta line-through" },
  completed: { label: "Asistió", cls: "bg-carbon text-hueso" },
  no_show: { label: "No asistió", cls: "bg-brasa/15 text-brasa-2" },
};

async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, { ...init, headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) }, cache: "no-store" });
  if (res.status === 401) {
    window.location.href = "/admin/login";
    throw new Error("Sesión vencida");
  }
  const j = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(j.error ?? "Error inesperado");
  return j as T;
}

// ============================================================================
// Página
// ============================================================================
export default function Admin() {
  const [tab, setTab] = useState<"reservas" | "agenda" | "disponibilidad">("reservas");
  const [toast, setToast] = useState<{ msg: string; err?: boolean } | null>(null);
  const notify = useCallback((msg: string, err = false) => {
    setToast({ msg, err });
    setTimeout(() => setToast(null), 4000);
  }, []);

  return (
    <div className="min-h-screen bg-hueso-2 font-sans">
      <header className="sticky top-0 z-30 border-b border-carbon/10 bg-hueso/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 md:px-8">
          <div className="flex items-center gap-3 sm:gap-6">
            <span className="hidden sm:block">
              <Logo compact />
            </span>
            <Mark className="w-9 sm:hidden" />
            <nav className="flex gap-1" aria-label="Secciones del panel">
              {(["reservas", "agenda", "disponibilidad"] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => setTab(t)}
                  className={`px-3 py-2 text-xs font-semibold uppercase tracking-[0.14em] transition ${
                    tab === t ? "bg-carbon text-hueso" : "text-tinta hover:text-carbon"
                  }`}
                >
                  {t === "reservas" ? "Reservas" : t === "agenda" ? "Agenda" : "Disponibilidad"}
                </button>
              ))}
            </nav>
          </div>
          <div className="flex items-center gap-4">
            <a href="/" target="_blank" className="hidden text-xs text-tinta hover:text-carbon sm:inline">
              Ver sitio ↗
            </a>
            <button
              className="text-xs font-semibold uppercase tracking-[0.14em] text-tinta hover:text-brasa"
              onClick={async () => {
                await fetch("/api/admin/logout", { method: "POST" });
                window.location.href = "/admin/login";
              }}
            >
              Salir
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 md:px-8">
        {tab === "reservas" ? <Reservations notify={notify} /> : tab === "agenda" ? <Agenda notify={notify} /> : <Availability notify={notify} />}
      </main>

      {toast && (
        <div
          role="status"
          className={`fade-in fixed bottom-5 left-1/2 z-50 -translate-x-1/2 px-5 py-3 text-sm shadow-xl ${toast.err ? "bg-brasa text-white" : "bg-carbon text-hueso"}`}
        >
          {toast.msg}
        </div>
      )}
    </div>
  );
}

// ============================================================================
// Reservas
// ============================================================================
function Reservations({ notify }: { notify: (m: string, e?: boolean) => void }) {
  const [date, setDate] = useState<string>("");
  const [scope, setScope] = useState<"day" | "upcoming" | "all">("day");
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("all");
  const [data, setData] = useState<{ reservations: Res[]; stats: Stats; capacityPerSlot: number } | null>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Res | null>(null);
  const [confirmCancel, setConfirmCancel] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [waiting, setWaiting] = useState<{ id: string; min: string } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const p = new URLSearchParams();
      const searching = q.trim().length > 0;
      if (!searching && scope === "day" && date) p.set("date", date);
      if (!searching && scope === "upcoming" && data?.stats.today) p.set("from", data.stats.today);
      if (searching) p.set("q", q.trim());
      if (status !== "all") p.set("status", status);
      if (searching || scope !== "day") {
        // Las estadísticas siguen mostrando el día seleccionado.
        if (date) p.set("statsDate", date);
      }
      const j = await api<{ reservations: Res[]; stats: Stats; capacityPerSlot: number }>(`/api/admin/reservations?${p}`);
      if (!date) setDate(j.stats.today);
      setData(j);
    } catch (e) {
      notify((e as Error).message, true);
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [date, scope, q, status]);

  useEffect(() => {
    const t = setTimeout(load, q ? 300 : 0);
    return () => clearTimeout(t);
  }, [load, q]);

  async function act(r: Res, body: Record<string, unknown>, ok: string) {
    try {
      const j = await api<{ emailSent?: boolean; notified?: { name: string } | null }>(`/api/admin/reservations/${r.id}`, {
        method: "PATCH",
        body: JSON.stringify(body),
      });
      notify(ok + (j.emailSent ? " · correo enviado al cliente" : "") + (j.notified ? ` · se avisó a ${j.notified.name}` : ""));
      setConfirmCancel(null);
      setWaiting(null);
      load();
    } catch (e) {
      notify((e as Error).message, true);
    }
  }

  async function remove(r: Res) {
    try {
      await api(`/api/admin/reservations/${r.id}`, { method: "DELETE" });
      notify("Reserva eliminada del historial");
      setConfirmDelete(null);
      load();
    } catch (e) {
      notify((e as Error).message, true);
    }
  }

  const today = data?.stats.today;
  const grouped = useMemo(() => {
    const m = new Map<string, Res[]>();
    for (const r of data?.reservations ?? []) {
      const k = scope === "day" && !q ? r.time : `${r.date}`;
      m.set(k, [...(m.get(k) ?? []), r]);
    }
    return [...m.entries()];
  }, [data, scope, q]);

  const s = data?.stats;

  return (
    <div>
      {/* Controles */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="eyebrow text-brasa">Reservas</p>
          <h1 className="display mt-2 text-3xl first-letter:uppercase md:text-4xl">
            {q ? `Resultados para “${q}”` : scope === "day" && date ? formatLongDate(date) : scope === "upcoming" ? "Próximas reservas" : "Todas las reservas"}
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex">
            {(["day", "upcoming", "all"] as const).map((v) => (
              <button
                key={v}
                onClick={() => setScope(v)}
                className={`border border-carbon/15 px-3 py-2 text-xs font-semibold uppercase tracking-[0.1em] ${scope === v ? "border-carbon bg-carbon text-hueso" : "bg-white hover:border-carbon"}`}
              >
                {v === "day" ? "Por día" : v === "upcoming" ? "Próximas" : "Todas"}
              </button>
            ))}
          </div>
          {scope === "day" && (
            <div className="flex items-center">
              <button className="border border-carbon/15 bg-white px-3 py-2 text-sm hover:border-carbon" onClick={() => date && setDate(addDays(date, -1))} aria-label="Día anterior">
                ←
              </button>
              <input type="date" className="admin-input !w-auto !py-[7px]" value={date} onChange={(e) => setDate(e.target.value)} aria-label="Fecha" />
              <button className="border border-carbon/15 bg-white px-3 py-2 text-sm hover:border-carbon" onClick={() => date && setDate(addDays(date, 1))} aria-label="Día siguiente">
                →
              </button>
              {today && date !== today && (
                <button className="ml-2 text-xs font-semibold uppercase tracking-[0.1em] text-brasa" onClick={() => setDate(today)}>
                  Hoy
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="mt-5 flex flex-col gap-2 sm:flex-row">
        <input
          className="admin-input sm:max-w-sm"
          placeholder="Buscar por nombre, teléfono, correo o código"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          aria-label="Buscar"
        />
        <select className="admin-input sm:max-w-[200px]" value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Estado">
          <option value="all">Todos los estados</option>
          <option value="active">Activas</option>
          <option value="pending">Pendientes</option>
          <option value="confirmed">Confirmadas</option>
          <option value="cancelled">Canceladas</option>
          <option value="completed">Asistieron</option>
          <option value="no_show">No asistieron</option>
        </select>
      </div>

      {/* Estadísticas del día */}
      {s && (
        <div className="mt-6 grid grid-cols-2 gap-px bg-carbon/10 md:grid-cols-5">
          {[
            ["Reservas del día", s.activeCount],
            ["Personas", s.activeCovers],
            ["Pendientes", s.pending.count],
            ["Confirmadas", s.confirmed.count],
            ["Canceladas", s.cancelled.count],
          ].map(([k, v]) => (
            <div key={k} className="bg-white p-5 last:col-span-2 md:last:col-span-1">
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-tinta">{k}</p>
              <p className="display mt-2 text-4xl" data-testid={`stat-${k}`}>
                {v}
              </p>
            </div>
          ))}
        </div>
      )}
      {s && scope !== "day" && <p className="mt-2 text-xs text-tinta">Las estadísticas corresponden a {formatLongDate(s.date)}.</p>}

      {/* Lista */}
      <div className="mt-8">
        {loading && !data ? (
          <div className="space-y-2">
            {[0, 1, 2].map((i) => (
              <div key={i} className="skeleton h-20" />
            ))}
          </div>
        ) : !grouped.length ? (
          <div className="border border-dashed border-carbon/20 bg-white/50 p-12 text-center text-tinta">No hay reservas para mostrar.</div>
        ) : (
          <div className={`space-y-8 transition-opacity ${loading ? "opacity-60" : ""}`}>
            {grouped.map(([k, list]) => {
              const covers = list.filter((r) => r.status === "pending" || r.status === "confirmed").reduce((a, r) => a + r.partySize, 0);
              return (
                <section key={k}>
                  <div className="mb-2 flex items-baseline justify-between border-b border-carbon/15 pb-2">
                    <h2 className="display text-xl first-letter:uppercase">{scope === "day" && !q ? `${k} h` : formatLongDate(k)}</h2>
                    <span className="text-xs text-tinta">
                      {covers} personas{scope === "day" && !q && data ? ` · ${data.capacityPerSlot - covers} lugares libres` : ""}
                    </span>
                  </div>
                  <ul className="divide-y divide-carbon/10 bg-white">
                    {list.map((r) => {
                      const active = r.status === "pending" || r.status === "confirmed";
                      return (
                        <li key={r.id} className="grid gap-3 p-4 md:grid-cols-[70px_1.4fr_1.2fr_auto] md:items-center" data-testid="reserva">
                          <div className="flex items-center gap-3 md:block">
                            <span className="display text-2xl tabular-nums">{r.time}</span>
                            <span className="text-xs text-tinta md:block">{r.partySize} pers. · {r.seating === "afuera" ? "Afuera" : "Adentro"}</span>
                          </div>
                          <div className="min-w-0">
                            <p className="font-semibold">
                              {r.name} <span className="ml-1 text-xs font-normal tracking-[0.1em] text-tinta">{r.code}</span>
                            </p>
                            <p className="truncate text-sm text-tinta">
                              <a href={`tel:${r.phone.replace(/[^\d+]/g, "")}`} className="hover:text-brasa">
                                {r.phone}
                              </a>{" "}
                              ·{" "}
                              <a href={`mailto:${r.email}`} className="hover:text-brasa">
                                {r.email}
                              </a>
                            </p>
                            {r.comments && <p className="mt-1 text-sm italic text-carbon/80">“{r.comments}”</p>}
                            {r.adminNotes && <p className="mt-1 text-xs text-brasa-2">Nota interna: {r.adminNotes}</p>}
                          </div>
                          <div>
                            <span className={`inline-block px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] ${STATUS[r.status].cls}`}>
                              {STATUS[r.status].label}
                            </span>
                            {r.status === "waitlist" && r.waitMinutes && <span className="ml-2 text-xs text-tinta">demora aprox. {r.waitMinutes} min</span>}
                            {r.status === "cancelled" && r.cancelledBy && (
                              <span className="ml-2 text-xs text-tinta">por {r.cancelledBy === "customer" ? "el cliente" : "el restaurante"}</span>
                            )}
                          </div>
                          <div className="flex flex-wrap gap-1.5 md:justify-end">
                            {confirmCancel === r.id ? (
                              <>
                                <span className="self-center text-xs text-tinta">¿Cancelar?</span>
                                <Btn tone="danger" onClick={() => act(r, { action: "status", status: "cancelled" }, "Reserva cancelada")}>
                                  Sí, cancelar
                                </Btn>
                                <Btn onClick={() => setConfirmCancel(null)}>No</Btn>
                              </>
                            ) : (
                              <>
                                {waiting?.id === r.id ? (
                                  <>
                                    <label className="flex items-center gap-2 text-xs text-tinta">
                                      Demora aprox.
                                      <input
                                        type="number"
                                        min={1}
                                        max={600}
                                        value={waiting.min}
                                        onChange={(e) => setWaiting({ id: r.id, min: e.target.value })}
                                        className="w-20 border border-carbon/20 bg-white px-2 py-1.5 text-sm text-carbon"
                                        aria-label="Demora en minutos"
                                      />
                                      min
                                    </label>
                                    <Btn tone="primary" onClick={() => act(r, { action: "waitlist", minutes: Number(waiting.min) }, "Puesta en lista de espera")}>
                                      Poner en espera
                                    </Btn>
                                    <Btn onClick={() => setWaiting(null)}>Volver</Btn>
                                  </>
                                ) : (
                                  r.status === "pending" && (
                                    <>
                                      <Btn tone="primary" onClick={() => act(r, { action: "status", status: "confirmed" }, "Mesa confirmada")}>
                                        Confirmar mesa
                                      </Btn>
                                      <Btn onClick={() => setWaiting({ id: r.id, min: "30" })}>Lista de espera</Btn>
                                    </>
                                  )
                                )}
                                {r.status === "waitlist" && (
                                  <Btn tone="primary" onClick={() => act(r, { action: "ready" }, "Avisamos que la mesa está lista")}>
                                    Mesa lista
                                  </Btn>
                                )}
                                {active && today && r.date <= today && (
                                  <>
                                    <Btn onClick={() => act(r, { action: "status", status: "completed" }, "Marcada como asistió")}>Asistió</Btn>
                                    <Btn onClick={() => act(r, { action: "no_show" }, "Marcada como no asistió")}>No asistió</Btn>
                                  </>
                                )}
                                {active && <Btn onClick={() => setEditing(r)}>Modificar</Btn>}
                                {active && (
                                  <Btn tone="danger" onClick={() => setConfirmCancel(r.id)}>
                                    Cancelar
                                  </Btn>
                                )}
                                {!active && (
                                  <Btn onClick={() => act(r, { action: "status", status: "confirmed" }, "Reserva reactivada")}>Reactivar</Btn>
                                )}
                                {!active &&
                                  (confirmDelete === r.id ? (
                                    <>
                                      <span className="self-center text-xs text-tinta">¿Eliminar del historial?</span>
                                      <Btn tone="danger" onClick={() => remove(r)}>
                                        Sí, eliminar
                                      </Btn>
                                      <Btn onClick={() => setConfirmDelete(null)}>No</Btn>
                                    </>
                                  ) : (
                                    <Btn tone="danger" onClick={() => setConfirmDelete(r.id)}>
                                      Eliminar
                                    </Btn>
                                  ))}
                              </>
                            )}
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              );
            })}
          </div>
        )}
      </div>

      {editing && (
        <EditModal
          r={editing}
          onClose={() => setEditing(null)}
          onSaved={(m) => {
            setEditing(null);
            notify(m);
            load();
          }}
          onError={(m) => notify(m, true)}
        />
      )}
    </div>
  );
}

function Btn({ children, onClick, tone }: { children: React.ReactNode; onClick: () => void; tone?: "primary" | "danger" }) {
  return (
    <button
      onClick={onClick}
      className={`px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.1em] transition ${
        tone === "primary"
          ? "bg-brasa text-white hover:bg-brasa-2"
          : tone === "danger"
            ? "border border-brasa/30 text-brasa hover:bg-brasa hover:text-white"
            : "border border-carbon/15 hover:border-carbon"
      }`}
    >
      {children}
    </button>
  );
}

function EditModal({ r, onClose, onSaved, onError }: { r: Res; onClose: () => void; onSaved: (m: string) => void; onError: (m: string) => void }) {
  const [date, setDate] = useState(r.date);
  const [time, setTime] = useState(r.time);
  const [party, setParty] = useState(r.partySize);
  const [notes, setNotes] = useState(r.adminNotes ?? "");
  const [slots, setSlots] = useState<{ time: string; remaining: number }[] | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setSlots(null);
    fetch(`/api/availability?date=${date}&party=1`)
      .then((x) => x.json())
      .then((j) => setSlots(j.slots ?? []))
      .catch(() => setSlots([]));
  }, [date]);

  async function save() {
    setSaving(true);
    try {
      const changed = date !== r.date || time !== r.time || party !== r.partySize;
      let emailSent = false;
      if (changed) {
        const j = await api<{ emailSent?: boolean }>(`/api/admin/reservations/${r.id}`, {
          method: "PATCH",
          body: JSON.stringify({ action: "change", date, time, partySize: party }),
        });
        emailSent = !!j.emailSent;
      }
      if (notes !== (r.adminNotes ?? "")) {
        await api(`/api/admin/reservations/${r.id}`, { method: "PATCH", body: JSON.stringify({ action: "notes", notes }) });
      }
      onSaved("Reserva actualizada" + (emailSent ? " · correo enviado al cliente" : ""));
    } catch (e) {
      onError((e as Error).message);
    } finally {
      setSaving(false);
    }
  }

  // El cupo propio cuenta como ocupado en el horario actual: se suma para mostrarlo bien.
  const remainingFor = (s: { time: string; remaining: number }) => s.remaining + (date === r.date && s.time === r.time ? r.partySize : 0);

  return (
    <div className="fade-in fixed inset-0 z-50 flex items-end justify-center bg-carbon/60 p-0 sm:items-center sm:p-4" onClick={onClose}>
      <div className="w-full max-w-lg bg-hueso p-6 md:p-8" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label="Modificar reserva">
        <p className="eyebrow text-brasa">Modificar {r.code}</p>
        <h3 className="display mt-2 text-2xl">{r.name}</h3>
        <div className="mt-6 grid grid-cols-2 gap-4">
          <label className="col-span-2 block sm:col-span-1">
            <span className="field-label">Fecha</span>
            <input type="date" className="admin-input" value={date} onChange={(e) => setDate(e.target.value)} />
          </label>
          <label className="col-span-2 block sm:col-span-1">
            <span className="field-label">Personas</span>
            <input type="number" min={1} max={100} className="admin-input" value={party} onChange={(e) => setParty(Number(e.target.value))} />
          </label>
          <label className="col-span-2 block">
            <span className="field-label">Horario</span>
            <select className="admin-input" value={time} onChange={(e) => setTime(e.target.value)}>
              {!slots ? (
                <option>Cargando…</option>
              ) : !slots.length ? (
                <option value="">Sin horarios ese día</option>
              ) : (
                slots.map((s) => (
                  <option key={s.time} value={s.time}>
                    {s.time} — {remainingFor(s)} lugares libres
                  </option>
                ))
              )}
            </select>
          </label>
          <label className="col-span-2 block">
            <span className="field-label">Nota interna</span>
            <textarea className="admin-input min-h-[70px]" value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={1000} />
          </label>
        </div>
        <div className="mt-6 flex justify-end gap-2">
          <Btn onClick={onClose}>Cerrar</Btn>
          <button onClick={save} disabled={saving || !time} className="btn-brasa !px-5 !py-2.5">
            {saving && <span className="spinner" />} Guardar
          </button>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// Disponibilidad
// ============================================================================
// ============================================================================
// Agenda: vista del día por horario, con detalle y acciones rápidas
// ============================================================================
function Agenda({ notify }: { notify: (m: string, e?: boolean) => void }) {
  const [date, setDate] = useState<string>("");
  const [data, setData] = useState<{ reservations: Res[]; stats: Stats } | null>(null);
  const [loading, setLoading] = useState(true);
  const [openId, setOpenId] = useState<string | null>(null);
  const [confirmCancel, setConfirmCancel] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const p = new URLSearchParams();
      if (date) p.set("date", date);
      const j = await api<{ reservations: Res[]; stats: Stats }>(`/api/admin/reservations?${p}`);
      if (!date) setDate(j.stats.today);
      setData(j);
    } catch (e) {
      notify((e as Error).message, true);
    } finally {
      setLoading(false);
    }
  }, [date, notify]);

  useEffect(() => {
    load();
  }, [load]);

  const reservas = useMemo(
    () =>
      (data?.reservations ?? [])
        .filter((r) => r.status !== "cancelled")
        .sort((a, b) => a.time.localeCompare(b.time) || a.name.localeCompare(b.name)),
    [data],
  );
  const porHora = useMemo(() => {
    const m = new Map<string, Res[]>();
    for (const r of reservas) m.set(r.time, [...(m.get(r.time) ?? []), r]);
    return [...m.entries()];
  }, [reservas]);

  const personas = (list: Res[]) => list.reduce((a, r) => a + r.partySize, 0);
  const sel = reservas.find((r) => r.id === openId) ?? null;
  const today = data?.stats.today;
  const pasado = !!(sel && today && sel.date <= today);

  async function act(r: Res, body: Record<string, unknown>, ok: string) {
    try {
      await api(`/api/admin/reservations/${r.id}`, { method: "PATCH", body: JSON.stringify(body) });
      notify(ok);
      setConfirmCancel(false);
      load();
    } catch (e) {
      notify((e as Error).message, true);
    }
  }

  return (
    <div>
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="eyebrow text-brasa">Agenda</p>
          <h1 className="display mt-2 text-3xl first-letter:uppercase md:text-4xl">{date ? formatLongDate(date) : "Agenda"}</h1>
        </div>
        <div className="flex items-center">
          <button className="border border-carbon/15 bg-white px-3 py-2 text-sm hover:border-carbon" onClick={() => date && setDate(addDays(date, -1))} aria-label="Día anterior">
            ←
          </button>
          <input type="date" className="admin-input !w-auto !py-[7px]" value={date} onChange={(e) => setDate(e.target.value)} aria-label="Fecha" />
          <button className="border border-carbon/15 bg-white px-3 py-2 text-sm hover:border-carbon" onClick={() => date && setDate(addDays(date, 1))} aria-label="Día siguiente">
            →
          </button>
          {today && date !== today && (
            <button className="ml-2 text-xs font-semibold uppercase tracking-[0.1em] text-brasa" onClick={() => setDate(today)}>
              Hoy
            </button>
          )}
        </div>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-px bg-carbon/10 md:grid-cols-4">
        {[
          ["Reservas", reservas.length],
          ["Personas", personas(reservas)],
          ["Confirmadas", reservas.filter((r) => r.status === "confirmed").length],
          ["Pendientes o en espera", reservas.filter((r) => r.status === "pending" || r.status === "waitlist").length],
        ].map(([k, v]) => (
          <div key={k} className="bg-white p-5">
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-tinta">{k}</p>
            <p className="display mt-2 text-4xl">{v}</p>
          </div>
        ))}
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_360px]">
        <div>
          {loading && !data ? (
            <div className="space-y-2">
              {[0, 1, 2].map((i) => (
                <div key={i} className="skeleton h-16" />
              ))}
            </div>
          ) : !porHora.length ? (
            <div className="border border-dashed border-carbon/20 bg-white/50 p-12 text-center text-tinta">No hay reservas para este día.</div>
          ) : (
            <div className={`space-y-6 transition-opacity ${loading ? "opacity-60" : ""}`}>
              {porHora.map(([hora, list]) => (
                <section key={hora}>
                  <div className="flex items-baseline justify-between border-b border-carbon/15 pb-2">
                    <h2 className="display text-2xl tabular-nums">{hora} h</h2>
                    <span className="text-xs text-tinta">
                      {list.length} {list.length === 1 ? "reserva" : "reservas"} · {personas(list)} personas
                    </span>
                  </div>
                  <ul className="divide-y divide-carbon/10 bg-white">
                    {list.map((r) => (
                      <li key={r.id}>
                        <button
                          onClick={() => {
                            setOpenId(r.id);
                            setConfirmCancel(false);
                          }}
                          className={`flex w-full items-center gap-4 p-4 text-left transition hover:bg-hueso-2 ${openId === r.id ? "bg-hueso-2" : ""}`}
                        >
                          <span className="flex h-12 w-12 shrink-0 flex-col items-center justify-center border border-carbon/15">
                            <span className="display text-xl leading-none tabular-nums">{r.partySize}</span>
                            <span className="text-[9px] uppercase tracking-[0.1em] text-tinta">pers.</span>
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate font-semibold">{r.name}</span>
                            <span className="block text-xs text-tinta">{r.seating === "afuera" ? "Afuera" : "Adentro"}</span>
                          </span>
                          <span className={`shrink-0 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] ${STATUS[r.status].cls}`}>
                            {STATUS[r.status].label}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>
          )}
        </div>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          {!sel ? (
            <div className="border border-dashed border-carbon/20 bg-white/50 p-8 text-center text-sm text-tinta">
              Tocá una reserva para ver sus datos y las acciones.
            </div>
          ) : (
            <div className="bg-white p-6" data-testid="agenda-detalle">
              <p className="text-xs text-tinta">
                {sel.time} h · {sel.code}
              </p>
              <h3 className="display mt-1 text-2xl">{sel.name}</h3>
              <span className={`mt-2 inline-block px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] ${STATUS[sel.status].cls}`}>
                {STATUS[sel.status].label}
              </span>

              <dl className="mt-5 space-y-3 text-sm">
                <Fila k="Personas" v={String(sel.partySize)} />
                <Fila k="Ubicación" v={sel.seating === "afuera" ? "Afuera" : "Adentro"} />
                <Fila
                  k="Teléfono"
                  v={
                    <a href={`tel:${sel.phone.replace(/[^\d+]/g, "")}`} className="hover:text-brasa">
                      {sel.phone}
                    </a>
                  }
                />
                <Fila
                  k="Correo"
                  v={
                    <a href={`mailto:${sel.email}`} className="break-all hover:text-brasa">
                      {sel.email}
                    </a>
                  }
                />
                {sel.comments && <Fila k="Comentarios" v={`“${sel.comments}”`} />}
                {sel.adminNotes && <Fila k="Nota interna" v={sel.adminNotes} />}
              </dl>

              <div className="mt-6 grid gap-2">
                {sel.status === "pending" && (
                  <Btn tone="primary" onClick={() => act(sel, { action: "status", status: "confirmed" }, "Mesa confirmada")}>
                    Confirmar mesa
                  </Btn>
                )}
                {sel.status === "waitlist" && (
                  <Btn tone="primary" onClick={() => act(sel, { action: "ready" }, "Avisamos que la mesa está lista")}>
                    Mesa lista
                  </Btn>
                )}
                {pasado && (
                  <>
                    <Btn onClick={() => act(sel, { action: "status", status: "completed" }, "Marcada como asistió")}>Asistió</Btn>
                    <Btn onClick={() => act(sel, { action: "no_show" }, "Marcada como no asistió")}>No asistió</Btn>
                  </>
                )}
                {confirmCancel ? (
                  <div className="grid grid-cols-2 gap-2">
                    <Btn tone="danger" onClick={() => act(sel, { action: "status", status: "cancelled" }, "Reserva cancelada")}>
                      Sí, cancelar
                    </Btn>
                    <Btn onClick={() => setConfirmCancel(false)}>No</Btn>
                  </div>
                ) : (
                  <Btn tone="danger" onClick={() => setConfirmCancel(true)}>
                    Cancelar reserva
                  </Btn>
                )}
                <p className="mt-1 text-xs text-tinta">Para modificar la reserva, usá la pestaña Reservas.</p>
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}

function Fila({ k, v }: { k: string; v: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-4 border-b border-carbon/10 pb-2">
      <dt className="shrink-0 text-tinta">{k}</dt>
      <dd className="min-w-0 text-right">{v}</dd>
    </div>
  );
}

const WEEK = [
  [1, "Lunes"],
  [2, "Martes"],
  [3, "Miércoles"],
  [4, "Jueves"],
  [5, "Viernes"],
  [6, "Sábado"],
  [0, "Domingo"],
] as const;

function Availability({ notify }: { notify: (m: string, e?: boolean) => void }) {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [hours, setHours] = useState<Hour[]>([]);
  const [blocked, setBlocked] = useState<{ date: string; reason: string | null }[]>([]);
  const [bDate, setBDate] = useState("");
  const [bReason, setBReason] = useState("");
  const [busy, setBusy] = useState(false);

  const apply = (j: { settings: Settings; hours: Hour[]; blocked: { date: string; reason: string | null }[] }) => {
    setSettings(j.settings);
    setHours(j.hours.map((h) => ({ weekday: h.weekday, label: h.label, startTime: h.startTime, lastSeating: h.lastSeating })));
    setBlocked(j.blocked);
  };

  useEffect(() => {
    api<{ settings: Settings; hours: Hour[]; blocked: { date: string; reason: string | null }[] }>("/api/admin/settings")
      .then(apply)
      .catch((e) => notify(e.message, true));
  }, [notify]);

  async function post(body: unknown, ok: string) {
    setBusy(true);
    try {
      apply(await api("/api/admin/settings", { method: "POST", body: JSON.stringify(body) }));
      notify(ok);
    } catch (e) {
      notify((e as Error).message, true);
    } finally {
      setBusy(false);
    }
  }

  if (!settings) return <div className="skeleton h-96" />;

  const num = (k: keyof Settings, label: string, hint: string, min: number, max: number) => (
    <label className="block">
      <span className="field-label">{label}</span>
      <input
        type="number"
        min={min}
        max={max}
        className="admin-input"
        value={settings[k] as number}
        onChange={(e) => setSettings({ ...settings, [k]: Number(e.target.value) })}
      />
      <span className="mt-1 block text-xs text-tinta">{hint}</span>
    </label>
  );

  return (
    <div className="grid gap-8 lg:grid-cols-2">
      {/* Horarios */}
      <section className="bg-white p-6 md:p-8 lg:row-span-2">
        <h2 className="display text-2xl">Horarios de reserva</h2>
        <p className="mt-1 text-sm text-tinta">
          Cargá uno o más turnos por día. “Desde” es el primer horario reservable y “Hasta” el último ingreso. Estos horarios también se muestran en la web.
        </p>
        <div className="mt-6 divide-y divide-carbon/10">
          {WEEK.map(([wd, name]) => {
            const list = hours.map((h, i) => ({ h, i })).filter((x) => x.h.weekday === wd);
            return (
              <div key={wd} className="py-4">
                <div className="flex items-center justify-between">
                  <span className="font-semibold">{name}</span>
                  <button
                    className="text-xs font-semibold uppercase tracking-[0.1em] text-brasa"
                    onClick={() => setHours([...hours, { weekday: wd, label: null, startTime: "20:00", lastSeating: "22:30" }])}
                  >
                    + Turno
                  </button>
                </div>
                {!list.length && <p className="mt-1 text-sm text-tinta/70">Cerrado</p>}
                {list.map(({ h, i }) => (
                  <div key={i} className="mt-2 grid grid-cols-[1fr_auto_auto_auto] items-center gap-2">
                    <input
                      className="admin-input"
                      placeholder="Nombre (ej. Noche)"
                      value={h.label ?? ""}
                      onChange={(e) => setHours(hours.map((x, j) => (j === i ? { ...x, label: e.target.value || null } : x)))}
                    />
                    <input
                      type="time"
                      className="admin-input !w-[128px]"
                      value={h.startTime}
                      aria-label="Desde"
                      onChange={(e) => setHours(hours.map((x, j) => (j === i ? { ...x, startTime: e.target.value } : x)))}
                    />
                    <input
                      type="time"
                      className="admin-input !w-[128px]"
                      value={h.lastSeating}
                      aria-label="Hasta"
                      onChange={(e) => setHours(hours.map((x, j) => (j === i ? { ...x, lastSeating: e.target.value } : x)))}
                    />
                    <button className="px-2 text-tinta hover:text-brasa" onClick={() => setHours(hours.filter((_, j) => j !== i))} aria-label="Quitar turno">
                      ✕
                    </button>
                  </div>
                ))}
              </div>
            );
          })}
        </div>
        <button className="btn-brasa mt-6" disabled={busy} onClick={() => post({ action: "hours", hours }, "Horarios guardados")}>
          Guardar horarios
        </button>
      </section>

      {/* Capacidad y reglas */}
      <section className="bg-white p-6 md:p-8">
        <h2 className="display text-2xl">Capacidad y reglas</h2>
        <div className="mt-6 grid gap-5 sm:grid-cols-2">
          {num("capacityPerSlot", "Capacidad por horario", "Cantidad de personas que pueden reservar en cada horario.", 1, 1000)}
          {num("slotMinutes", "Intervalo entre horarios (min)", "Ej. 30 → 20:00, 20:30, 21:00…", 10, 240)}
          {num("maxPartySize", "Máximo por reserva", "Grupos más grandes deben contactar al restaurante.", 1, 100)}
          {num("minAdvanceMinutes", "Anticipación mínima (min)", "Cuánto antes hay que reservar online.", 0, 10080)}
          {num("bookingWindowDays", "Reservas hasta (días)", "Con cuántos días de anticipación se puede reservar.", 1, 365)}
          {num("modifyCancelLimitHours", "Límite para cambios (h)", "Hasta cuántas horas antes el cliente puede modificar o cancelar.", 0, 168)}
        </div>
        <label className="mt-6 flex items-start gap-3">
          <input
            type="checkbox"
            className="mt-1 h-4 w-4 accent-[#B5532E]"
            checked={settings.autoConfirm}
            onChange={(e) => setSettings({ ...settings, autoConfirm: e.target.checked })}
          />
          <span>
            <span className="font-semibold">Confirmar automáticamente</span>
            <span className="block text-xs text-tinta">Si está desactivado, cada reserva nueva queda pendiente hasta que la confirmes acá.</span>
          </span>
        </label>
        <button
          className="btn-brasa mt-6"
          disabled={busy}
          onClick={() => {
            const { timezone: _tz, ...rest } = settings;
            void _tz;
            post({ action: "settings", settings: rest }, "Configuración guardada");
          }}
        >
          Guardar configuración
        </button>
        <p className="mt-3 text-xs text-tinta">Zona horaria: {settings.timezone}</p>
      </section>

      {/* Fechas bloqueadas */}
      <section className="bg-white p-6 md:p-8">
        <h2 className="display text-2xl">Fechas bloqueadas</h2>
        <p className="mt-1 text-sm text-tinta">Feriados, eventos privados o cierres: esos días no se aceptan reservas online.</p>
        <div className="mt-5 grid gap-2 sm:grid-cols-[auto_1fr_auto]">
          <input type="date" className="admin-input" value={bDate} onChange={(e) => setBDate(e.target.value)} aria-label="Fecha a bloquear" />
          <input className="admin-input" placeholder="Motivo (opcional)" value={bReason} onChange={(e) => setBReason(e.target.value)} />
          <button
            className="btn-brasa !px-5 !py-2.5"
            disabled={!bDate || busy}
            onClick={() => {
              post({ action: "block", date: bDate, reason: bReason || undefined }, "Fecha bloqueada");
              setBDate("");
              setBReason("");
            }}
          >
            Bloquear
          </button>
        </div>
        <ul className="mt-5 divide-y divide-carbon/10">
          {!blocked.length && <li className="py-3 text-sm text-tinta/70">No hay fechas bloqueadas.</li>}
          {blocked.map((b) => (
            <li key={b.date} className="flex items-center justify-between py-3">
              <span>
                <span className="first-letter:uppercase">{formatLongDate(b.date)}</span>
                {b.reason && <span className="ml-2 text-sm text-tinta">· {b.reason}</span>}
              </span>
              <button className="text-xs font-semibold uppercase tracking-[0.1em] text-brasa" onClick={() => post({ action: "unblock", date: b.date }, "Fecha habilitada")}>
                Quitar
              </button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
