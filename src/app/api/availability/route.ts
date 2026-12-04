import type { NextRequest } from "next/server";
import { getDayAvailability, getMonthAvailability } from "@/lib/reservations";
import { handleError, json, rateLimit, tooMany } from "@/lib/http";
import { isValidDate } from "@/lib/time";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  if (!rateLimit(req, "avail", 120, 60_000)) return tooMany();
  const sp = req.nextUrl.searchParams;
  const party = Math.min(100, Math.max(1, Number(sp.get("party") ?? 2) || 2));
  try {
    const month = sp.get("month");
    if (month) {
      if (!/^\d{4}-\d{2}$/.test(month)) return json({ error: "Mes inválido" }, 400);
      return json(await getMonthAvailability(month, party));
    }
    const date = sp.get("date");
    if (!date || !isValidDate(date)) return json({ error: "Fecha inválida" }, 400);
    return json(await getDayAvailability(date, party));
  } catch (e) {
    return handleError(e);
  }
}
