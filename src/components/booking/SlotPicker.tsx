"use client";
import { useEffect, useState } from "react";

export type Slot = { time: string; remaining: number; available: boolean };

/** Lista de horarios de un día para la cantidad de personas elegida. */
export function SlotPicker({
  date,
  party,
  selected,
  onSelect,
  excludeHint,
  wide = false,
}: {
  date: string;
  party: number;
  selected: string | null;
  onSelect: (time: string, remaining: number) => void;
  excludeHint?: string;
  wide?: boolean;
}) {
  const cols = `grid grid-cols-3 gap-2 sm:grid-cols-4 ${wide ? "lg:grid-cols-6" : ""}`;
  const [slots, setSlots] = useState<Slot[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let alive = true;
    setSlots(null);
    setError(null);
    fetch(`/api/availability?date=${date}&party=${party}`, { cache: "no-store" })
      .then(async (r) => {
        const j = await r.json().catch(() => ({}));
        if (!alive) return;
        if (!r.ok) return setError(j.error ?? "No se pudieron cargar los horarios.");
        setSlots(j.slots ?? []);
      })
      .catch(() => alive && setError("Sin conexión. Revisá tu internet."));
    return () => {
      alive = false;
    };
  }, [date, party, reload]);

  if (error)
    return (
      <div className="border border-brasa/30 bg-brasa/5 p-5 font-sans text-sm text-brasa-2">
        {error}{" "}
        <button type="button" className="ml-1 underline underline-offset-4" onClick={() => setReload((x) => x + 1)}>
          Reintentar
        </button>
      </div>
    );

  if (!slots)
    return (
      <div className={cols}>
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="skeleton h-[68px]" />
        ))}
      </div>
    );

  if (!slots.length) return <p className="font-sans text-tinta">No hay horarios para este día.</p>;

  const anyAvailable = slots.some((s) => s.available);

  return (
    <div>
      {!anyAvailable && <p className="mb-4 font-sans text-sm text-brasa-2">Ya no quedan horarios para reservar hoy. Probá con otra fecha.</p>}
      <div className={cols} role="radiogroup" aria-label="Horarios disponibles">
        {slots.map((s) => {
          const sel = s.time === selected;
          const label = !s.available ? (s.remaining === 0 ? "Completo" : "Sin lugar") : s.remaining <= 2 ? "Últimos lugares" : "Disponible";
          return (
            <button
              key={s.time}
              type="button"
              role="radio"
              aria-checked={sel}
              disabled={!s.available}
              onClick={() => onSelect(s.time, s.remaining)}
              className={`group relative flex h-[62px] flex-col items-center justify-center border font-sans transition-all duration-300 ${
                sel
                  ? "border-brasa bg-brasa text-white"
                  : !s.available
                    ? "cursor-not-allowed border-carbon/5 text-tinta/35"
                    : "border-carbon/15 bg-white/40 text-carbon hover:-translate-y-0.5 hover:border-carbon hover:shadow-[0_10px_24px_-14px_rgba(23,19,16,.5)]"
              }`}
            >
              <span className={`text-[17px] font-semibold tabular-nums ${!s.available ? "line-through" : ""}`}>{s.time}</span>
              <span className={`mt-0.5 text-[10px] uppercase tracking-[0.12em] ${sel ? "text-white/85" : !s.available ? "text-tinta/50" : "text-tinta/60"}`}>
                {label}
              </span>
            </button>
          );
        })}
      </div>
      {excludeHint && <p className="mt-2 font-sans text-xs text-tinta/70">{excludeHint}</p>}
    </div>
  );
}
