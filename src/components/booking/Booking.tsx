"use client";
import { useEffect, useRef, useState } from "react";
import { customerSchema, fieldErrors, type Seating } from "@/lib/validation";
import { formatLongDate } from "@/lib/time";
import { instagramUrl, phoneUrl, restaurant, whatsappUrl } from "@/config/restaurant";
import { Calendar, type MonthData } from "./Calendar";
import { SlotPicker } from "./SlotPicker";

const STEPS = ["Fecha", "Horario", "Ubicación", "Personas", "Tus datos", "Confirmar"];

const SEATING_OPTIONS: { value: Seating; title: string; text: string }[] = [
  { value: "adentro", title: "Adentro", text: "En el salón del restaurante." },
  { value: "afuera", title: "Afuera", text: "En la terraza." },
];

type Done = {
  code: string;
  name: string;
  date: string;
  time: string;
  partySize: number;
  seating: Seating;
  status: string;
  email: string;
  emailSent: boolean;
  waitMinutes?: number | null;
  readyAt?: string | null;
};

// La reserva activa queda guardada en este navegador: al recargar o volver,
// se muestra la misma reserva y no se puede crear otra hasta cancelarla.
const STORE_KEY = "quincha_reserva";
const ACTIVE_STATUSES = ["pending", "waitlist", "confirmed"];

function saveMine(code: string, email: string) {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify({ code, email }));
  } catch {}
}

function readMine(): { code: string; email: string } | null {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) return null;
    const v = JSON.parse(raw);
    return typeof v?.code === "string" && typeof v?.email === "string" ? v : null;
  } catch {
    return null;
  }
}

function clearMine() {
  try {
    localStorage.removeItem(STORE_KEY);
  } catch {}
}

export function Booking() {
  const [step, setStep] = useState(0);
  const [date, setDate] = useState<string | null>(null);
  const [time, setTime] = useState<string | null>(null);
  const [slotRemaining, setSlotRemaining] = useState(0);
  const [seating, setSeating] = useState<Seating | null>(null);
  const [party, setParty] = useState<number | null>(null);
  const [form, setForm] = useState({ name: "", phone: "", email: "", comments: "", website: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [meta, setMeta] = useState<MonthData | null>(null);
  const [systemError, setSystemError] = useState<string | null>(null);
  const [banner, setBanner] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState<Done | null>(null);
  const top = useRef<HTMLDivElement>(null);
  const [restoring, setRestoring] = useState(false);
  const [cancelAsk, setCancelAsk] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  // Al cargar, si hay una reserva guardada en este navegador, la vuelve a mostrar.
  useEffect(() => {
    const mine = readMine();
    if (!mine) return;
    let alive = true;
    setRestoring(true);
    fetch("/api/reservations/manage", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "lookup", code: mine.code, email: mine.email }),
    })
      .then(async (res) => {
        const j = await res.json().catch(() => ({}));
        if (!alive) return;
        const r = j.reservation;
        if (res.ok && r && ACTIVE_STATUSES.includes(r.status)) {
          setDone({
            code: r.code,
            name: r.name,
            date: r.date,
            time: r.time,
            partySize: r.partySize,
            seating: r.seating,
            status: r.status,
            email: mine.email,
            emailSent: false,
            waitMinutes: r.waitMinutes,
            readyAt: r.readyAt,
          });
        } else {
          clearMine();
        }
      })
      .catch(() => {
        if (alive) setBanner("No pudimos verificar tu reserva por la conexión. Recargá la página para revisarla.");
      })
      .finally(() => {
        if (alive) setRestoring(false);
      });
    return () => {
      alive = false;
    };
  }, []);

  const maxParty = meta?.maxPartySize ?? 10;
  const partyOptions = Math.max(0, Math.min(maxParty, slotRemaining));

  const goto = (s: number) => {
    setStep(s);
    setBanner(null);
    requestAnimationFrame(() => {
      const el = top.current;
      if (el && el.getBoundingClientRect().top < 0) el.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  };

  const validateDetails = () => {
    const r = customerSchema.safeParse(form);
    if (!r.success) {
      setErrors(fieldErrors(r.error));
      return false;
    }
    setErrors({});
    return true;
  };

  async function submit() {
    if (!date || !time || !party) return;
    setSubmitting(true);
    setBanner(null);
    try {
      const res = await fetch("/api/reservations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, date, time, partySize: party, seating }),
      });
      const j = await res.json().catch(() => ({}));
      if (res.ok && j.reservation) {
        setDone({ ...j.reservation, emailSent: j.emailSent });
        saveMine(j.reservation.code, j.reservation.email);
        requestAnimationFrame(() => top.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
        return;
      }
      const msg = j.error ?? "No pudimos registrar la reserva. Intentá de nuevo.";
      if (res.status === 503) return setSystemError(msg);
      if (["SLOT_TOO_SOON", "SLOT_INVALID", "SLOT_FULL"].includes(j.code)) {
        setTime(null);
        setParty(null);
        goto(1);
        return setBanner(msg);
      }
      if (["DATE_PAST", "DATE_BLOCKED", "DATE_CLOSED", "DATE_OUT_OF_WINDOW"].includes(j.code)) {
        setDate(null);
        setTime(null);
        setParty(null);
        goto(0);
        return setBanner(msg);
      }
      if (j.code === "PARTY_TOO_LARGE") {
        goto(3);
        return setBanner(msg);
      }
      if (j.code === "INVALID" && j.field === "seating") {
        setSeating(null);
        goto(2);
        return setBanner(msg);
      }
      if (j.code === "INVALID" && j.field && ["name", "phone", "email", "comments"].includes(j.field)) {
        setErrors({ [j.field]: msg });
        goto(4);
        return;
      }
      setBanner(msg);
    } catch {
      setBanner("Sin conexión. Tu reserva no se registró: revisá tu internet e intentá de nuevo.");
    } finally {
      setSubmitting(false);
    }
  }

  // Mientras el pedido está pendiente o en espera, consulta cada minuto si el equipo ya respondió.
  // (El límite del servidor es 20 consultas cada 10 minutos, por eso no se consulta más seguido.)
  useEffect(() => {
    if (!done || !(done.status === "pending" || done.status === "waitlist")) return;
    let alive = true;
    const check = async () => {
      const mine = readMine();
      if (!mine) return;
      try {
        const res = await fetch("/api/reservations/manage", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "lookup", code: mine.code, email: mine.email }),
        });
        const j = await res.json().catch(() => ({}));
        if (!alive || !res.ok || !j.reservation) return;
        const r = j.reservation;
        if (ACTIVE_STATUSES.includes(r.status)) {
          setDone((prev) => (prev ? { ...prev, status: r.status, waitMinutes: r.waitMinutes, readyAt: r.readyAt } : prev));
        } else {
          clearMine();
          setDone(null);
          setBanner("Tu pedido no pudo confirmarse. Podés pedir otra mesa en otro horario.");
        }
      } catch {}
    };
    const id = setInterval(check, 60_000);
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, [done?.code, done?.status]);

  async function cancelMine() {
    if (!done) return;
    setCancelling(true);
    setBanner(null);
    try {
      const res = await fetch("/api/reservations/manage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "cancel", code: done.code, email: done.email }),
      });
      const j = await res.json().catch(() => ({}));
      setCancelAsk(false);
      if (res.ok) {
        clearMine();
        setDone(null);
        setDate(null);
        setTime(null);
        setSeating(null);
        setParty(null);
        setForm({ name: "", phone: "", email: "", comments: "", website: "" });
        setStep(0);
        setBanner("Tu reserva fue cancelada. Si querés, podés reservar otra mesa.");
      } else {
        setBanner(j.error ?? "No pudimos cancelar la reserva. Intentá de nuevo.");
      }
    } catch {
      setCancelAsk(false);
      setBanner("Sin conexión. No pudimos cancelar tu reserva: intentá de nuevo.");
    } finally {
      setCancelling(false);
    }
  }

  const contact = (
    <div className="mt-6 flex flex-wrap gap-3">
      {whatsappUrl() && (
        <a href={whatsappUrl("Hola Quincha, quería reservar una mesa.")!} target="_blank" rel="noopener noreferrer" className="btn-brasa">
          WhatsApp
        </a>
      )}
      {phoneUrl() && (
        <a href={phoneUrl()!} className="btn-ghost-dark">
          Llamar
        </a>
      )}
      {instagramUrl() && (
        <a href={instagramUrl()!} target="_blank" rel="noopener noreferrer" className="btn-ghost-dark">
          Instagram
        </a>
      )}
    </div>
  );

  // ---------------------------------------------------------------- confirmado
  if (restoring && !done) {
    return (
      <div className="border border-carbon/10 bg-[#f7f3ec] p-8 font-sans text-sm text-tinta md:p-12">
        Buscando tu reserva…
      </div>
    );
  }

  if (done) {
    const pending = done.status === "pending";
    const waiting = done.status === "waitlist";
    const ready = done.status === "confirmed" && !!done.readyAt;
    const title = pending
      ? "PEDIDO ENVIADO"
      : waiting
        ? "ESTÁS EN LISTA DE ESPERA"
        : ready
          ? "¡TU MESA ESTÁ LISTA!"
          : "¡TU MESA ESTÁ CONFIRMADA!";
    const text = pending
      ? "Recibimos tu pedido de mesa. En unos 5 minutos te decimos si quedó confirmada, si quedaste en lista de espera o si no hay lugar. También te avisamos por correo."
      : waiting
        ? `En este momento no hay mesas libres. Tu demora estimada es de aprox. ${done.waitMinutes ?? "pocos"} minutos. Te avisamos cuando tu mesa esté lista.`
        : ready
          ? "Ya podés venir."
          : "Tu mesa está confirmada para esa hora.";
    const statusLabel = pending ? "Pedido enviado" : waiting ? "En lista de espera" : "Confirmada";
    return (
      <div ref={top} className="step-in relative overflow-hidden bg-carbon p-8 text-hueso md:p-14">
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[radial-gradient(circle,rgba(181,83,46,.45),transparent_65%)] blur-2xl" />
        <svg viewBox="0 0 52 52" className="draw relative h-14 w-14 text-brasa-soft" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
          <circle cx="26" cy="26" r="24" />
          <path d="M15 27l7 7 15-16" />
        </svg>
        <h3 className="display relative mt-8 text-[clamp(2.1rem,5vw,3.6rem)] font-light leading-[1.02]">{title}</h3>
        <p className="relative mt-4 max-w-lg font-sans text-hueso/70">
          {text}
        </p>

        <dl className="relative mt-10 grid grid-cols-2 gap-px bg-hueso/10 font-sans md:grid-cols-3">
          {[
            ["Titular", done.name],
            ["Fecha", formatLongDate(done.date)],
            ["Horario", `${done.time} h`],
            ["Personas", String(done.partySize)],
            ["Ubicación", done.seating === "afuera" ? "Afuera (terraza)" : "Adentro"],
            ["Estado", statusLabel],
          ].map(([k, v]) => (
            <div key={k} className={`bg-carbon p-5 ${k === "Estado" ? "col-span-2 md:col-span-1" : ""}`}>
              <dt className="text-[10px] font-semibold uppercase tracking-[0.22em] text-hueso/45">{k}</dt>
              <dd className="mt-2 text-[15px] first-letter:uppercase">{v}</dd>
            </div>
          ))}
          <div className="col-span-2 bg-brasa p-5 md:col-span-1">
            <dt className="text-[10px] font-semibold uppercase tracking-[0.22em] text-white/70">N.º de confirmación</dt>
            <dd className="mt-2 text-xl font-bold tracking-[0.18em]" data-testid="codigo">
              {done.code}
            </dd>
          </div>
        </dl>

        <p className="relative mt-6 font-sans text-sm text-hueso/55">
          {done.emailSent
            ? `Te enviamos los detalles a ${done.email}.`
            : "Guardá tu número de confirmación: lo necesitás para modificar o cancelar tu reserva."}
        </p>

        {banner && (
          <div role="alert" className="fade-in relative mt-8 border-l-2 border-brasa-soft bg-hueso/[0.06] px-4 py-3 font-sans text-sm text-hueso">
            {banner}
          </div>
        )}

        <div className="relative mt-10">
          {cancelAsk ? (
            <div className="fade-in flex flex-col gap-3 sm:flex-row sm:items-center">
              <p className="font-sans text-hueso/80">¿Seguro que querés cancelar tu reserva?</p>
              <div className="flex gap-3">
                <button type="button" onClick={cancelMine} disabled={cancelling} className="btn-brasa">
                  {cancelling ? "Cancelando…" : "Sí, cancelar"}
                </button>
                <button type="button" onClick={() => setCancelAsk(false)} disabled={cancelling} className="btn-ghost-light">
                  No, mantenerla
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-3 sm:flex-row">
              <button type="button" onClick={() => setCancelAsk(true)} className="btn-ghost-light">
                Cancelar mi reserva
              </button>
              <a href="#inicio" className="btn-brasa">
                Volver al menú principal
              </a>
            </div>
          )}
          {!pending && !waiting && (
            <button type="button" onClick={() => downloadIcs(done)} className="mt-6 block font-sans text-sm text-hueso/55 underline underline-offset-4 hover:text-hueso">
              Agregar al calendario
            </button>
          )}
        </div>
      </div>
    );
  }

  // ---------------------------------------------------------- sin conexión a BD
  if (systemError) {
    return (
      <div className="border border-carbon/10 bg-white/50 p-8 md:p-12">
        <p className="eyebrow text-brasa">Reservas online</p>
        <h3 className="display mt-4 text-3xl">Muy pronto vas a poder reservar acá.</h3>
        <p className="mt-4 max-w-md font-sans text-tinta">{systemError}</p>
        {contact}
      </div>
    );
  }

  // ------------------------------------------------------------------ pasos
  return (
    <div ref={top} className="scroll-mt-24 border border-carbon/10 bg-[#f7f3ec] shadow-[0_50px_100px_-50px_rgba(23,19,16,.35)]">
      {/* Barra de progreso */}
      <div className="border-b border-carbon/10 px-5 pb-4 pt-5 md:px-10">
        <div className="flex items-center justify-between font-sans text-[10px] font-semibold uppercase tracking-[0.2em]">
          <span className="text-brasa">
            Paso {step + 1} de {STEPS.length}
          </span>
          <span className="text-tinta">{STEPS[step]}</span>
        </div>
        <div className="relative mt-4 h-[2px] bg-carbon/10" role="progressbar" aria-valuemin={1} aria-valuemax={STEPS.length} aria-valuenow={step + 1}>
          <div className="absolute inset-y-0 left-0 bg-brasa transition-all duration-700 ease-suave" style={{ width: `${((step + 1) / STEPS.length) * 100}%` }} />
        </div>
        <ol className="mt-4 hidden grid-cols-6 gap-2 sm:grid">
          {STEPS.map((s, i) => {
            const reachable = i < step;
            return (
              <li key={s}>
                <button
                  type="button"
                  disabled={!reachable}
                  onClick={() => goto(i)}
                  className={`font-sans text-[11px] tracking-wide transition-colors ${
                    i === step ? "font-semibold text-carbon" : reachable ? "text-tinta underline-offset-4 hover:text-brasa hover:underline" : "text-tinta/40"
                  }`}
                >
                  {i + 1}. {s}
                </button>
              </li>
            );
          })}
        </ol>
      </div>

      <div className="px-5 py-7 md:px-10 md:py-7">
        {banner && (
          <div role="alert" className="fade-in mb-6 border-l-2 border-brasa bg-brasa/[0.07] px-4 py-3 font-sans text-sm text-brasa-2">
            {banner}
          </div>
        )}

        {step === 0 && (
          <div className="step-in" key="s0">
            <h3 className="display text-3xl md:text-[2.1rem]">¿Qué día venís?</h3>
            <p className="mt-2 font-sans text-sm text-tinta">Solo se muestran habilitados los días con lugares disponibles.</p>
            <div className="mt-6 max-w-[400px]">
              <Calendar
                party={1}
                selected={date}
                onMeta={setMeta}
                onError={(e) => (e.status === 503 ? setSystemError(e.message) : setBanner(e.message))}
                onSelect={(d) => {
                  if (d !== date) {
                    setTime(null);
                    setSeating(null);
                    setParty(null);
                  }
                  setDate(d);
                  goto(1);
                }}
              />
            </div>
          </div>
        )}

        {step === 1 && date && (
          <div className="step-in" key="s1">
            <h3 className="display text-3xl md:text-[2.1rem]">Elegí un horario</h3>
            <p className="mt-2 font-sans text-sm text-tinta first-letter:uppercase">{formatLongDate(date)}</p>
            <div className="mt-8">
              <SlotPicker
                wide
                date={date}
                party={1}
                selected={time}
                onSelect={(t, remaining) => {
                  setTime(t);
                  setSlotRemaining(remaining);
                  goto(2);
                }}
              />
            </div>
            <Nav onBack={() => goto(0)} />
          </div>
        )}

        {step === 2 && (
          <div className="step-in" key="s2">
            <h3 className="display text-3xl md:text-[2.1rem]">¿Dónde querés comer?</h3>
            <p className="mt-2 font-sans text-sm text-tinta">
              {date && formatLongDate(date)} · {time} h
            </p>
            <div className="mt-8 grid gap-4 sm:grid-cols-2" role="radiogroup" aria-label="Ubicación">
              {SEATING_OPTIONS.map((o) => (
                <button
                  key={o.value}
                  type="button"
                  role="radio"
                  aria-checked={seating === o.value}
                  onClick={() => {
                    setSeating(o.value);
                    goto(3);
                  }}
                  className={`border p-6 text-left font-sans transition-all duration-300 ${
                    seating === o.value ? "border-brasa bg-brasa text-white" : "border-carbon/15 bg-white/40 hover:-translate-y-0.5 hover:border-carbon"
                  }`}
                >
                  <span className="display block text-2xl">{o.title}</span>
                  <span className="mt-2 block text-sm opacity-80">{o.text}</span>
                </button>
              ))}
            </div>
            <Nav onBack={() => goto(1)} />
          </div>
        )}

        {step === 3 && (
          <div className="step-in" key="s3">
            <h3 className="display text-3xl md:text-[2.1rem]">¿Cuántas personas?</h3>
            <p className="mt-2 font-sans text-sm text-tinta">
              {date && formatLongDate(date)} · {time} h
            </p>
            <div className="mt-8 grid grid-cols-5 gap-2 sm:grid-cols-6" role="radiogroup" aria-label="Cantidad de personas">
              {Array.from({ length: maxParty }, (_, i) => i + 1).map((n) => {
                const enabled = n <= partyOptions;
                return (
                  <button
                    key={n}
                    type="button"
                    role="radio"
                    aria-checked={party === n}
                    disabled={!enabled}
                    onClick={() => {
                      setParty(n);
                      goto(4);
                    }}
                    className={`flex aspect-square flex-col items-center justify-center border font-sans transition-all duration-300 ${
                      party === n
                        ? "border-brasa bg-brasa text-white"
                        : enabled
                          ? "border-carbon/15 bg-white/40 hover:-translate-y-0.5 hover:border-carbon"
                          : "cursor-not-allowed border-carbon/5 text-tinta/30"
                    }`}
                  >
                    <span className="display text-2xl">{n}</span>
                    <span className="text-[9px] uppercase tracking-[0.14em] text-current opacity-60">{n === 1 ? "persona" : "personas"}</span>
                  </button>
                );
              })}
            </div>
            {partyOptions < maxParty && (
              <p className="mt-4 font-sans text-xs text-tinta">
                En esa hora quedan lugares para hasta {partyOptions} {partyOptions === 1 ? "persona" : "personas"}.
              </p>
            )}
            <p className="mt-4 font-sans text-sm text-tinta">
              ¿Son más de {maxParty}?{" "}
              {whatsappUrl() ? (
                <a href={whatsappUrl("Hola Quincha, quería reservar para un grupo grande.")!} target="_blank" rel="noopener noreferrer" className="text-brasa underline underline-offset-4">
                  Escribinos por WhatsApp
                </a>
              ) : instagramUrl() ? (
                <a href={instagramUrl()!} target="_blank" rel="noopener noreferrer" className="text-brasa underline underline-offset-4">
                  Escribinos por Instagram
                </a>
              ) : (
                "Comunicate con el restaurante"
              )}{" "}
              y lo organizamos.
            </p>
            <Nav onBack={() => goto(2)} />
          </div>
        )}

        {step === 4 && (
          <form
            className="step-in"
            key="s3"
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              if (validateDetails()) goto(5);
            }}
          >
            <h3 className="display text-3xl md:text-[2.1rem]">Tus datos</h3>
            <p className="mt-2 font-sans text-sm text-tinta">Los usamos solo para gestionar tu reserva.</p>
            <div className="mt-8 grid gap-7 md:grid-cols-2">
              <Field label="Nombre y apellido" error={errors.name} className="md:col-span-2">
                <input
                  className="field"
                  autoComplete="name"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  aria-invalid={!!errors.name}
                  placeholder="Ej. Ana Pérez"
                />
              </Field>
              <Field label="Teléfono" error={errors.phone}>
                <input
                  className="field"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  aria-invalid={!!errors.phone}
                  placeholder="Con código de área"
                />
              </Field>
              <Field label="Correo electrónico" error={errors.email}>
                <input
                  className="field"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  aria-invalid={!!errors.email}
                  placeholder="nombre@correo.com"
                />
              </Field>
              <Field label="Comentarios (opcional)" error={errors.comments} className="md:col-span-2">
                <textarea
                  className="field min-h-[84px] resize-none"
                  maxLength={500}
                  value={form.comments}
                  onChange={(e) => setForm({ ...form, comments: e.target.value })}
                  placeholder="Celebración, alergias, silla para bebé…"
                />
              </Field>
              {/* Campo trampa anti-bots, invisible para personas */}
              <div className="absolute -left-[9999px]" aria-hidden>
                <label>
                  No completar
                  <input tabIndex={-1} autoComplete="off" value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} />
                </label>
              </div>
            </div>
            <Nav onBack={() => goto(3)} next="Revisar reserva" />
          </form>
        )}

        {step === 5 && date && time && party && seating && (
          <div className="step-in" key="s5">
            <h3 className="display text-3xl md:text-[2.1rem]">Revisá y confirmá</h3>
            <p className="mt-2 font-sans text-sm text-tinta">Verificá que todo esté bien antes de confirmar.</p>
            <dl className="mt-8 divide-y divide-carbon/10 border-y border-carbon/10 font-sans">
              {(
                [
                  ["Fecha", formatLongDate(date), 0],
                  ["Horario", `${time} h`, 1],
                  ["Personas", `${party} ${party === 1 ? "persona" : "personas"}`, 3],
                  ["Ubicación", seating === "afuera" ? "Afuera (terraza)" : "Adentro del salón", 2],
                  ["Titular", form.name, 4],
                  ["Teléfono", form.phone, 4],
                  ["Correo", form.email, 4],
                  ...(form.comments.trim() ? [["Comentarios", form.comments.trim(), 4]] : []),
                ] as [string, string, number][]
              ).map(([k, v, s]) => (
                <div key={k} className="flex items-baseline justify-between gap-6 py-4">
                  <dt className="shrink-0 text-[11px] font-semibold uppercase tracking-[0.18em] text-tinta">{k}</dt>
                  <dd className="flex min-w-0 items-baseline gap-3 text-right text-[15px]">
                    <span className={`break-words ${k === "Fecha" ? "first-letter:uppercase" : ""}`}>{v}</span>
                    <button type="button" onClick={() => goto(s)} className="shrink-0 text-xs text-brasa underline-offset-4 hover:underline">
                      Editar
                    </button>
                  </dd>
                </div>
              ))}
            </dl>
            <div className="mt-10 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
              <button type="button" onClick={() => goto(4)} className="btn !px-0 text-tinta hover:text-carbon">
                ← Volver
              </button>
              <button type="button" onClick={submit} disabled={submitting} className="btn-brasa min-w-[240px] !py-5" data-testid="confirmar">
                {submitting ? (
                  <>
                    <span className="spinner" /> Confirmando…
                  </>
                ) : (
                  "Confirmar reserva"
                )}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function Nav({ onBack, next }: { onBack: () => void; next?: string }) {
  return (
    <div className="mt-8 flex items-center justify-between">
      <button type="button" onClick={onBack} className="btn !px-0 text-tinta hover:text-carbon">
        ← Volver
      </button>
      {next && (
        <button type="submit" className="btn-brasa">
          {next}
        </button>
      )}
    </div>
  );
}

function Field({ label, error, className = "", children }: { label: string; error?: string; className?: string; children: React.ReactNode }) {
  return (
    <label className={`block ${className}`}>
      <span className="field-label">{label}</span>
      {children}
      {error && (
        <span role="alert" className="fade-in mt-2 block font-sans text-xs text-brasa">
          {error}
        </span>
      )}
    </label>
  );
}

function downloadIcs(d: Done) {
  const dt = d.date.replace(/-/g, "") + "T" + d.time.replace(":", "") + "00";
  const [h, m] = d.time.split(":").map(Number);
  const endMin = h * 60 + m + 120;
  const end = new Date(Date.UTC(+d.date.slice(0, 4), +d.date.slice(5, 7) - 1, +d.date.slice(8, 10), 0, endMin));
  const endStr = end.toISOString().slice(0, 10).replace(/-/g, "") + "T" + end.toISOString().slice(11, 16).replace(":", "") + "00";
  const ics = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Quincha//Reservas//ES",
    "BEGIN:VEVENT",
    `UID:${d.code}@quincha`,
    `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, "").slice(0, 15)}Z`,
    `DTSTART:${dt}`,
    `DTEND:${endStr}`,
    `SUMMARY:Reserva en Quincha (${d.partySize} pers.)`,
    `DESCRIPTION:Código de reserva: ${d.code}`,
    ...(restaurant.address ? [`LOCATION:${restaurant.address}`] : []),
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
  const url = URL.createObjectURL(new Blob([ics], { type: "text/calendar" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `reserva-quincha-${d.code}.ics`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
