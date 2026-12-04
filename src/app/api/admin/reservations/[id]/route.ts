import type { NextRequest } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin";
import {
  changeReservation,
  deleteReservation,
  markNoShow,
  markReady,
  setAdminNotes,
  setStatus,
  setWaitlist,
} from "@/lib/reservations";
import { sendReservationEmail } from "@/lib/email";
import { handleError, json, sameOrigin } from "@/lib/http";

export const dynamic = "force-dynamic";

const schema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("status"), status: z.enum(["pending", "confirmed", "cancelled", "completed", "no_show"]) }),
  z.object({ action: z.literal("change"), date: z.string(), time: z.string(), partySize: z.coerce.number().int() }),
  z.object({ action: z.literal("notes"), notes: z.string().max(1000) }),
  // Lista de espera con la demora estimada que elige el equipo.
  z.object({ action: z.literal("waitlist"), minutes: z.coerce.number().int().min(1, "Indicá la demora").max(600, "Máximo 600 minutos") }),
  // La mesa en espera ya está lista: se avisa a la persona.
  z.object({ action: z.literal("ready") }),
  // No asistió: libera el lugar y avisa al siguiente de la lista de espera.
  z.object({ action: z.literal("no_show") }),
]);

export async function PATCH(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  if (!sameOrigin(req)) return json({ error: "Origen no permitido" }, 403);
  if (!(await requireAdmin(req))) return json({ error: "No autorizado" }, 401);
  const { id } = await ctx.params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return json({ error: "Reserva no encontrada" }, 404);
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: "Datos inválidos" }, 400);
  const b = parsed.data;
  try {
    let emailSent = false;
    if (b.action === "status") {
      const r = await setStatus(id, b.status);
      if (b.status === "confirmed") emailSent = await sendReservationEmail("confirmed", r);
      if (b.status === "cancelled") emailSent = await sendReservationEmail("cancelled", r);
      return json({ reservation: r, emailSent });
    }
    if (b.action === "change") {
      const r = await changeReservation(id, b, "admin");
      emailSent = await sendReservationEmail("modified", r);
      return json({ reservation: r, emailSent });
    }
    if (b.action === "waitlist") {
      const r = await setWaitlist(id, b.minutes);
      emailSent = await sendReservationEmail("waitlist", r);
      return json({ reservation: r, emailSent });
    }
    if (b.action === "ready") {
      const r = await markReady(id);
      emailSent = await sendReservationEmail("ready", r);
      return json({ reservation: r, emailSent });
    }
    if (b.action === "no_show") {
      const { reservation, notified } = await markNoShow(id);
      const notifiedEmailSent = notified ? await sendReservationEmail("ready", notified) : false;
      return json({
        reservation,
        notified: notified ? { name: notified.name, time: notified.time, emailSent: notifiedEmailSent } : null,
      });
    }
    return json({ reservation: await setAdminNotes(id, b.notes) });
  } catch (e) {
    return handleError(e);
  }
}

export async function DELETE(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  if (!sameOrigin(req)) return json({ error: "Origen no permitido" }, 403);
  if (!(await requireAdmin(req))) return json({ error: "No autorizado" }, 401);
  const { id } = await ctx.params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return json({ error: "Reserva no encontrada" }, 404);
  try {
    await deleteReservation(id);
    return json({ ok: true });
  } catch (e) {
    return handleError(e);
  }
}
