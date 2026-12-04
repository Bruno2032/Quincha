import "server-only";
import { NextResponse, type NextRequest } from "next/server";
import { NotConfiguredError } from "./db";
import { ReservationError } from "./reservations";

export function json(data: unknown, status = 200) {
  return NextResponse.json(data, { status, headers: { "Cache-Control": "no-store" } });
}

export function handleError(e: unknown) {
  if (e instanceof ReservationError) return json({ error: e.message, code: e.code, field: e.field }, e.status);
  if (e instanceof NotConfiguredError)
    return json(
      { error: "El sistema de reservas todavía no está conectado. Comunicate con el restaurante para reservar.", code: "NOT_CONFIGURED" },
      503,
    );
  console.error(e);
  return json({ error: "Ocurrió un error inesperado. Intentá nuevamente en unos minutos.", code: "SERVER_ERROR" }, 500);
}

// Límite de solicitudes simple en memoria por IP (best-effort por instancia).
// En producción con varias instancias, complementar con el firewall de la plataforma.
const buckets = new Map<string, { n: number; reset: number }>();
export function rateLimit(req: NextRequest, key: string, limit: number, windowMs: number) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "local";
  const k = `${key}:${ip}`;
  const now = Date.now();
  const b = buckets.get(k);
  if (!b || b.reset < now) {
    buckets.set(k, { n: 1, reset: now + windowMs });
    return true;
  }
  b.n++;
  if (buckets.size > 5000) for (const [kk, v] of buckets) if (v.reset < now) buckets.delete(kk);
  return b.n <= limit;
}

export function tooMany() {
  return json({ error: "Demasiados intentos. Esperá unos minutos e intentá de nuevo.", code: "RATE_LIMIT" }, 429);
}

/** Rechaza POST/PATCH/DELETE de otros orígenes (defensa CSRF). */
export function sameOrigin(req: NextRequest) {
  const origin = req.headers.get("origin");
  if (!origin) return true;
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}
