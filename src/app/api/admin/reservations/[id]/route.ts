import type { NextRequest } from "next/server";
import { requireAdmin } from "@/lib/admin";
import { dayStats, getSettings, listReservations } from "@/lib/reservations";
import { handleError, json } from "@/lib/http";
import { isValidDate, nowIn } from "@/lib/time";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  if (!(await requireAdmin(req))) return json({ error: "No autorizado" }, 401);
  const sp = req.nextUrl.searchParams;
  try {
    const s = await getSettings();
    const today = nowIn(s.timezone).date;
    const date = sp.get("date") || undefined;
    const requested = sp.get("statsDate") || date;
    const statsDate = requested && isValidDate(requested) ? requested : today;
    const [reservations, stats] = await Promise.all([
      listReservations({
        date,
        from: sp.get("from") || undefined,
        to: sp.get("to") || undefined,
        q: sp.get("q") || undefined,
        status: sp.get("status") || undefined,
      }),
      dayStats(statsDate),
    ]);
    return json({ reservations, stats, capacityPerSlot: s.capacityPerSlot });
  } catch (e) {
    return handleError(e);
  }
}
