import type { NextRequest } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin";
import {
  blockDate,
  getBlockedDates,
  getOpeningHours,
  getSettings,
  replaceOpeningHours,
  unblockDate,
  updateSettings,
} from "@/lib/reservations";
import { handleError, json, sameOrigin } from "@/lib/http";
import { nowIn, TIME_RE } from "@/lib/time";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  if (!(await requireAdmin(req))) return json({ error: "No autorizado" }, 401);
  try {
    const settings = await getSettings();
    const [hours, blocked] = await Promise.all([getOpeningHours(), getBlockedDates(nowIn(settings.timezone).date)]);
    return json({ settings, hours, blocked });
  } catch (e) {
    return handleError(e);
  }
}

const schema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("settings"),
    settings: z
      .object({
        slotMinutes: z.number().int().min(10).max(240),
        capacityPerSlot: z.number().int().min(1).max(1000),
        maxPartySize: z.number().int().min(1).max(100),
        minAdvanceMinutes: z.number().int().min(0).max(10080),
        bookingWindowDays: z.number().int().min(1).max(365),
        modifyCancelLimitHours: z.number().int().min(0).max(168),
        autoConfirm: z.boolean(),
      })
      .partial(),
  }),
  z.object({
    action: z.literal("hours"),
    hours: z
      .array(
        z.object({
          weekday: z.number().int().min(0).max(6),
          label: z.string().max(40).nullable(),
          startTime: z.string().regex(TIME_RE),
          lastSeating: z.string().regex(TIME_RE),
        }),
      )
      .max(50),
  }),
  z.object({ action: z.literal("block"), date: z.string(), reason: z.string().max(120).optional() }),
  z.object({ action: z.literal("unblock"), date: z.string() }),
]);

export async function POST(req: NextRequest) {
  if (!sameOrigin(req)) return json({ error: "Origen no permitido" }, 403);
  if (!(await requireAdmin(req))) return json({ error: "No autorizado" }, 401);
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: "Datos inválidos: " + parsed.error.issues[0]?.message }, 400);
  const b = parsed.data;
  try {
    if (b.action === "settings") await updateSettings(b.settings);
    if (b.action === "hours") await replaceOpeningHours(b.hours);
    if (b.action === "block") await blockDate(b.date, b.reason);
    if (b.action === "unblock") await unblockDate(b.date);
    const settings = await getSettings();
    const [hours, blocked] = await Promise.all([getOpeningHours(), getBlockedDates(nowIn(settings.timezone).date)]);
    return json({ settings, hours, blocked });
  } catch (e) {
    return handleError(e);
  }
}
