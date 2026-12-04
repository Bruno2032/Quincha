"use client";
import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { Calendar, type MonthData } from "@/components/booking/Calendar";
import { SlotPicker } from "@/components/booking/SlotPicker";
import { formatLongDate } from "@/lib/time";

type R = {
  code: string;
  name: string;
  date: string;
  time: string;
  partySize: number;
  seating: "adentro" | "afuera";
  status: "pending" | "waitlist" | "confirmed" | "cancelled" | "completed" | "no_show";
  comments: string | null;
  canChange: boolean;
  limitHours: number;
};

const STATUS: Record<R["status"], string> = {
  pending: "Pedido enviado",
  waitlist: "En lista de espera",
  confirmed: "Confirmada",
  cancelled: "Cancelada",
  completed: "Finalizada",
  no_show: "No asistió",
};

export function Manage() {
  const sp = useSearchParams();
  const [code, setCode] = useState((sp.get("codigo") ?? "").toUpperCase());
  const [email, setEmail] = useState("");
  const [r, setR] = useState<R | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [mode, setMode] = useState<"view" | "modify" | "confirmCancel">("view");
  const [nDate, setNDate] = useState<string | null>(null);
  const [nTime, setNTime] = useState<string | null>(null);
  const [nParty, setNParty] = useState(2);
  const [meta, setMeta] = useState<MonthData | null>(null);

  async function call(body: Record<string, unknown>) {
    setLoading(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch("/api/reservations/manage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: code.trim(), email: email.trim(), ...body }),
      });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(j.error ?? "No se pudo completar la operación.");
        return null;
      }
      setR(j.reservation);
      return j;
    } catch {
      setError("Sin conexión. Intentá de nuevo.");
      return null;
    } finally {
      setLoading(false);
    }
  }

  if (!r)
    return (
      <form
        className="mt-12 border border-carbon/10 bg-[#f7f3ec] p-6 md:p-10"
        onSubmit={(e) => {
          e.preventDefault();
          call({ action: "lookup" });
        }}
      >
        <p className="font-sans text-sm text-tinta">Ingresá el número de confirmación y el correo con el que reservaste.</p>
        <div className="mt-8 grid gap-7 md:grid-cols-2">
          <label className="block">
            <span className="field-label">N.º de confirmación</span>
            <input className="field uppercase tracking-[0.15em]" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} required placeholder="QXXXXXXX" />
          </label>
          <label className="block">
            <span className="field-label">Correo electrónico</span>
            <input className="field" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
          </label>
        </div>
        {error && (
          <p role="alert" className="mt-6 font-sans text-sm text-brasa">
            {error}
          </p>
        )}
        <button className="btn-brasa mt-10" disabled={loading || !code || !email}>
          {loading ? <span className="spinner" /> : null} Buscar reserva
        </button>
      </form>
    );

  const active = r.status === "pending" || r.status === "waitlist" || r.status === "confirmed";

  return (
    <div className="mt-12 space-y-6">
      <div className="step-in border border-carbon/10 bg-[#f7f3ec] p-6 md:p-10">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="eyebrow text-tinta">Reserva {r.code}</p>
            <p className="display mt-3 text-3xl first-letter:uppercase">{formatLongDate(r.date)}</p>
            <p className="mt-1 font-sans text-tinta">
              {r.time} h · {r.partySize} {r.partySize === 1 ? "persona" : "personas"} · {r.seating === "afuera" ? "Afuera (terraza)" : "Adentro"} · {r.name}
            </p>
          </div>
          <span
            className={`px-3 py-1.5 font-sans text-[11px] font-semibold uppercase tracking-[0.16em] ${
              r.status === "confirmed" ? "bg-salvia/20 text-[#4f5540]" : r.status === "pending" || r.status === "waitlist" ? "bg-tostado/25 text-[#7a5a36]" : "bg-carbon/10 text-tinta"
            }`}
          >
            {STATUS[r.status]}
          </span>
        </div>

        {notice && <p className="fade-in mt-6 border-l-2 border-salvia bg-salvia/10 px-4 py-3 font-sans text-sm">{notice}</p>}
        {error && (
          <p role="alert" className="fade-in mt-6 border-l-2 border-brasa bg-brasa/[0.07] px-4 py-3 font-sans text-sm text-brasa-2">
            {error}
          </p>
        )}

        {active && !r.canChange && (
          <p className="mt-6 font-sans text-sm text-tinta">
            Los cambios online se aceptan hasta {r.limitHours} h antes de la reserva. Para cambios de último momento, comunicate con el restaurante.
          </p>
        )}

        {active && r.canChange && mode === "view" && (
          <div className="mt-8 flex flex-wrap gap-3">
            <button
              className="btn-ghost-dark"
              onClick={() => {
                setMode("modify");
                setNDate(null);
                setNTime(null);
                setNParty(r.partySize);
              }}
            >
              Modificar
            </button>
            <button className="btn text-brasa hover:bg-brasa/10" onClick={() => setMode("confirmCancel")}>
              Cancelar reserva
            </button>
          </div>
        )}

        {mode === "confirmCancel" && (
          <div className="fade-in mt-8 border-t border-carbon/10 pt-6">
            <p className="font-sans">¿Seguro que querés cancelar tu reserva? Esta acción no se puede deshacer.</p>
            <div className="mt-5 flex flex-wrap gap-3">
              <button
                className="btn-brasa"
                disabled={loading}
                onClick={async () => {
                  const j = await call({ action: "cancel" });
                  if (j) {
                    setMode("view");
                    setNotice("Tu reserva fue cancelada." + (j.emailSent ? " Te enviamos la confirmación por correo." : ""));
                  }
                }}
              >
                {loading ? <span className="spinner" /> : null} Sí, cancelar
              </button>
              <button className="btn-ghost-dark" onClick={() => setMode("view")}>
                No, volver
              </button>
            </div>
          </div>
        )}
      </div>

      {mode === "modify" && (
        <div className="step-in border border-carbon/10 bg-[#f7f3ec] p-6 md:p-10">
          <h2 className="display text-3xl">Nueva fecha y horario</h2>
          <div className="mt-6">
            <span className="field-label">Personas</span>
            <div className="mt-2 flex flex-wrap gap-2">
              {Array.from({ length: meta?.maxPartySize ?? 10 }, (_, i) => i + 1).map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => {
                    setNParty(n);
                    setNTime(null);
                  }}
                  className={`h-11 w-11 border font-sans text-sm transition ${nParty === n ? "border-brasa bg-brasa text-white" : "border-carbon/15 hover:border-carbon"}`}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>
          <div className="mt-8 grid gap-10 md:grid-cols-2">
            <Calendar
              party={nParty}
              selected={nDate}
              onMeta={setMeta}
              onSelect={(d) => {
                setNDate(d);
                setNTime(null);
              }}
            />
            <div>
              {nDate ? (
                <>
                  <p className="mb-4 font-sans text-sm text-tinta first-letter:uppercase">{formatLongDate(nDate)}</p>
                  <SlotPicker
                    date={nDate}
                    party={nParty}
                    selected={nTime}
                    onSelect={(t) => setNTime(t)}
                    excludeHint={nDate === r.date ? "Tu reserva actual ya ocupa lugar en su horario; al confirmar se libera." : undefined}
                  />
                </>
              ) : (
                <p className="font-sans text-sm text-tinta">Elegí una fecha para ver los horarios.</p>
              )}
            </div>
          </div>
          <div className="mt-10 flex flex-wrap gap-3">
            <button
              className="btn-brasa"
              disabled={!nDate || !nTime || loading}
              onClick={async () => {
                const j = await call({ action: "modify", date: nDate, time: nTime, partySize: nParty });
                if (j) {
                  setMode("view");
                  setNotice("Tu reserva fue modificada." + (j.emailSent ? " Te enviamos los nuevos datos por correo." : ""));
                }
              }}
            >
              {loading ? <span className="spinner" /> : null} Guardar cambios
            </button>
            <button className="btn-ghost-dark" onClick={() => setMode("view")}>
              Volver
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
