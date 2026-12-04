import type { NextRequest } from "next/server";
import {
  cancelReservation,
  canCustomerChange,
  changeReservation,
  findByCodeAndEmail,
  getSettings,
  type Reservation,
} from "@/lib/reservations";
import { sendReservationEmail } from "@/lib/email";
import { handleError, json, rateLimit, sameOrigin, tooMany } from "@/lib/http";
import { manageSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

const publicView = (r: Reservation, canChange: boolean, limitHours: number) => ({
  code: r.code,
  name: r.name,
  date: r.date,
  time: r.time,
  partySize: r.partySize,
  seating: r.seating,
  status: r.status,
  comments: r.comments,
  waitMinutes: r.waitMinutes,
  readyAt: r.readyAt,
  canChange,
  limitHours,
});

export async function POST(req: NextRequest) {
  if (!sameOrigin(req)) return json({ error: "Origen no permitido" }, 403);
  if (!rateLimit(req, "manage", 20, 10 * 60_000)) return tooMany();
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return json({ error: "Solicitud inválida" }, 400);
  }
  const parsed = manageSchema.safeParse(body);
  if (!parsed.success) return json({ error: "Revisá el código y el correo." }, 400);
  const input = parsed.data;
  try {
    const found = await findByCodeAndEmail(input.code, input.email);
    // Mismo mensaje para código o correo incorrectos: no revela cuál falló.
    if (!found) return json({ error: "No encontramos una reserva con ese código y correo." }, 404);
    const s = await getSettings();

    if (input.action === "lookup") return json({ reservation: publicView(found, canCustomerChange(found, s), s.modifyCancelLimitHours) });

    if (input.action === "cancel") {
      const r = await cancelReservation(found.id, "customer");
      const emailSent = await sendReservationEmail("cancelled", r);
      return json({ reservation: publicView(r, false, s.modifyCancelLimitHours), emailSent });
    }

    const r = await changeReservation(
      found.id,
      { date: input.date, time: input.time, partySize: input.partySize },
      "customer",
    );
    const emailSent = await sendReservationEmail("modified", r);
    return json({ reservation: publicView(r, canCustomerChange(r, s), s.modifyCancelLimitHours), emailSent });
  } catch (e) {
    return handleError(e);
  }
}
