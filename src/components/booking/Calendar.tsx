"use client";
import { useEffect, useState } from "react";

export type DayStatus = "available" | "full" | "closed" | "blocked" | "past" | "out_of_window";
export type MonthData = {
  days: { date: string; status: DayStatus }[];
  today: string;
  maxPartySize: number;
  bookingWindowDays: number;
  hasHours: boolean;
};

const WD = ["Lu", "Ma", "Mi", "Ju", "Vi", "Sá", "Do"];
const MONTHS = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];

const shiftMonth = (m: string, d: number) => {
  const [y, mm] = m.split("-").map(Number);
  const dt = new Date(Date.UTC(y, mm - 1 + d, 1));
  return dt.toISOString().slice(0, 7);
};

export function Calendar({
  party,
  selected,
  onSelect,
  onMeta,
  onError,
  tone = "light",
}: {
  party: number;
  selected: string | null;
  onSelect: (date: string) => void;
  onMeta?: (m: MonthData) => void;
  onError?: (e: { status: number; message: string }) => void;
  tone?: "light" | "dark";
}) {
  const [month, setMonth] = useState<string | null>(selected ? selected.slice(0, 7) : null);
  const [data, setData] = useState<MonthData | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    const m = month ?? new Date().toISOString().slice(0, 7);
    setLoading(true);
    setFailed(false);
    fetch(`/api/availability?month=${m}&party=${party}`, { cache: "no-store" })
      .then(async (r) => {
        const j = await r.json().catch(() => ({}));
        if (!alive) return;
        if (!r.ok) {
          setFailed(true);
          onError?.({ status: r.status, message: j.error ?? "No se pudo cargar la disponibilidad." });
          return;
        }
        // Si es la primera carga y el mes local difiere del mes del restaurante, ajustar.
        if (!month && j.today.slice(0, 7) !== m) {
          setMonth(j.today.slice(0, 7));
          return;
        }
        setData(j);
        onMeta?.(j);
      })
      .catch(() => {
        if (!alive) return;
        setFailed(true);
        onError?.({ status: 0, message: "Sin conexión. Revisá tu internet e intentá de nuevo." });
      })
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [month, party]);

  const current = month ?? data?.today.slice(0, 7) ?? new Date().toISOString().slice(0, 7);
  const [y, mm] = current.split("-").map(Number);
  const firstWd = (new Date(Date.UTC(y, mm - 1, 1)).getUTCDay() + 6) % 7;
  const canPrev = data ? current > data.today.slice(0, 7) : false;
  const lastAllowed = data
    ? new Date(Date.parse(`${data.today}T00:00:00Z`) + data.bookingWindowDays * 86_400_000).toISOString().slice(0, 7)
    : current;
  const canNext = data ? current < lastAllowed : false;
  const dark = tone === "dark";

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <button
          type="button"
          onClick={() => setMonth(shiftMonth(current, -1))}
          disabled={!canPrev || loading}
          className="flex h-10 w-10 items-center justify-center border border-carbon/15 transition hover:border-brasa hover:text-brasa disabled:opacity-25 disabled:hover:border-carbon/15 disabled:hover:text-current"
          aria-label="Mes anterior"
        >
          <svg width="14" height="10" viewBox="0 0 18 10" fill="none" stroke="currentColor" strokeWidth="1.5" className="rotate-180" aria-hidden>
            <path d="M0 5h16M12 1l4 4-4 4" />
          </svg>
        </button>
        <p className="display text-2xl" aria-live="polite">
          {MONTHS[mm - 1]} <span className="text-tinta/60">{y}</span>
        </p>
        <button
          type="button"
          onClick={() => setMonth(shiftMonth(current, 1))}
          disabled={!canNext || loading}
          className="flex h-10 w-10 items-center justify-center border border-carbon/15 transition hover:border-brasa hover:text-brasa disabled:opacity-25 disabled:hover:border-carbon/15 disabled:hover:text-current"
          aria-label="Mes siguiente"
        >
          <svg width="14" height="10" viewBox="0 0 18 10" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
            <path d="M0 5h16M12 1l4 4-4 4" />
          </svg>
        </button>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center" role="grid" aria-label="Calendario de reservas">
        {WD.map((d) => (
          <div key={d} className="pb-2 font-sans text-[10px] font-semibold uppercase tracking-[0.18em] text-tinta/70">
            {d}
          </div>
        ))}
        {Array.from({ length: firstWd }).map((_, i) => (
          <div key={`e${i}`} />
        ))}
        {loading || failed || !data
          ? Array.from({ length: new Date(Date.UTC(y, mm, 0)).getUTCDate() }).map((_, i) => (
              <div key={i} className={`h-11 ${failed ? "opacity-30" : "skeleton"}`} />
            ))
          : data.days.map((d) => {
              const day = Number(d.date.slice(8));
              const ok = d.status === "available";
              const sel = selected === d.date;
              const isToday = d.date === data.today;
              return (
                <button
                  key={d.date}
                  type="button"
                  disabled={!ok}
                  onClick={() => onSelect(d.date)}
                  aria-pressed={sel}
                  aria-label={`${day} de ${MONTHS[mm - 1]}${ok ? "" : d.status === "full" ? ", completo" : ", no disponible"}`}
                  className={`relative flex h-11 flex-col items-center justify-center font-sans text-[15px] transition-all duration-300 ${
                    sel
                      ? "bg-brasa font-semibold text-white"
                      : ok
                        ? `${dark ? "text-hueso hover:bg-hueso/10" : "text-carbon hover:bg-carbon/[0.06]"} font-medium`
                        : d.status === "full"
                          ? "cursor-not-allowed text-tinta/40 line-through"
                          : "cursor-not-allowed text-tinta/25"
                  }`}
                >
                  {day}
                  {isToday && !sel && <span className="absolute bottom-1.5 h-1 w-1 rounded-full bg-brasa" />}
                  {ok && !sel && <span className="absolute bottom-1.5 h-px w-3 bg-salvia/70" style={{ display: isToday ? "none" : undefined }} />}
                </button>
              );
            })}
      </div>

      <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 font-sans text-[11px] text-tinta">
        <span className="flex items-center gap-2">
          <span className="h-px w-3 bg-salvia" /> Disponible
        </span>
        <span className="flex items-center gap-2">
          <span className="line-through">12</span> Completo
        </span>
        <span className="flex items-center gap-2">
          <span className="h-1 w-1 rounded-full bg-brasa" /> Hoy
        </span>
      </div>
      {data && !data.hasHours && (
        <p className="mt-4 font-sans text-sm text-brasa">Todavía no hay horarios habilitados para reservas online.</p>
      )}
    </div>
  );
}
