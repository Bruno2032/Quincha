import type { NextRequest } from "next/server";
import { z } from "zod";
import { checkCredentials } from "@/lib/admin";
import { SESSION_COOKIE, cookieOptions, createSession } from "@/lib/auth";
import { handleError, json, rateLimit, sameOrigin, tooMany } from "@/lib/http";

export const dynamic = "force-dynamic";

const schema = z.object({ email: z.string().email(), password: z.string().min(1).max(200) });

export async function POST(req: NextRequest) {
  if (!sameOrigin(req)) return json({ error: "Origen no permitido" }, 403);
  if (!rateLimit(req, "login", 8, 15 * 60_000)) return tooMany();
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: "Ingresá correo y contraseña" }, 400);
  try {
    const email = await checkCredentials(parsed.data.email, parsed.data.password);
    if (!email) return json({ error: "Correo o contraseña incorrectos" }, 401);
    const res = json({ ok: true });
    res.cookies.set(SESSION_COOKIE, await createSession(email), cookieOptions);
    return res;
  } catch (e) {
    return handleError(e);
  }
}
