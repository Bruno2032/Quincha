import "server-only";
import bcrypt from "bcryptjs";
import type { NextRequest } from "next/server";
import { query } from "./db";
import { SESSION_COOKIE, verifySession } from "./auth";

export async function requireAdmin(req: NextRequest) {
  return verifySession(req.cookies.get(SESSION_COOKIE)?.value);
}

// Hash ficticio para comparar en tiempo constante aunque el correo no exista.
const DUMMY = "$2b$12$kBt6/NP/nIHO1UC39LwvUOxMI7J/5NbYuAIPHuOzw2DoBqUd4/Dl6";

export async function checkCredentials(email: string, password: string) {
  const rows = await query<{ email: string; password_hash: string }>(
    "select email, password_hash from admin_users where email = $1",
    [email.trim().toLowerCase()],
  );
  const hash = rows[0]?.password_hash ?? DUMMY;
  const ok = await bcrypt.compare(password, hash);
  return ok && rows[0] ? rows[0].email : null;
}

// Ingreso solo con contraseña: se compara contra todos los administradores
// y se devuelve el correo de quien coincide (queda registrado en la sesión).
export async function checkPassword(password: string) {
  const rows = await query<{ email: string; password_hash: string }>("select email, password_hash from admin_users");
  let found: string | null = null;
  for (const r of rows) {
    if (await bcrypt.compare(password, r.password_hash)) found = found ?? r.email;
  }
  return found;
}
