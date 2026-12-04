import type { NextRequest } from "next/server";
import { createReservation } from "@/lib/reservations";
import { sendReservationEmail } from "@/lib/email";
import { handleError, json, rateLimit, sameOrigin, tooMany } from "@/lib/http";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  if (!sameOrigin(req)) return json({ error: "Origen no permitido" }, 403);
  if (!rateLimit(req, "create", 8, 10 * 60_000)) return tooMany();
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return json({ error: "Solicitud inválida" }, 400);
  }
  try {
    const r = await createReservation(body);
    const emailSent = await sendReservationEmail("created", r);
    return json(
      {
        reservation: { code: r.code, name: r.name, date: r.date, time: r.time, partySize: r.partySize, seating: r.seating, status: r.status, email: r.email },
        emailSent,
      },
      201,
    );
  } catch (e) {
    return handleError(e);
  }
}
