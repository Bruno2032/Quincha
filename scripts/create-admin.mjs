// Crea o actualiza un usuario administrador del panel.
// Uso: npm run admin:create -- correo@dominio.com
// La contraseña se pide por consola (o por la variable ADMIN_PASSWORD) y se guarda solo como hash bcrypt.
import { existsSync } from "node:fs";
import { createInterface } from "node:readline";
import bcrypt from "bcryptjs";
import pg from "pg";

if (existsSync(".env.local")) process.loadEnvFile?.(".env.local");
const email = (process.argv[2] || "").trim().toLowerCase();
if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
  console.error("Uso: npm run admin:create -- correo@dominio.com");
  process.exit(1);
}

async function ask(q) {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  return new Promise((r) => rl.question(q, (a) => (rl.close(), r(a))));
}

const password = process.env.ADMIN_PASSWORD || (await ask("Contraseña (mínimo 10 caracteres): "));
if (password.length < 10) {
  console.error("La contraseña debe tener al menos 10 caracteres.");
  process.exit(1);
}

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("Falta DATABASE_URL");
  process.exit(1);
}
const local = /@(localhost|127\.0\.0\.1)[:/]/.test(url) || process.env.DATABASE_SSL === "disable";
const client = new pg.Client({ connectionString: url, ssl: local ? undefined : { rejectUnauthorized: false } });
await client.connect();
const hash = await bcrypt.hash(password, 12);
await client.query(
  "insert into admin_users (email, password_hash) values ($1,$2) on conflict (email) do update set password_hash = excluded.password_hash",
  [email, hash],
);
await client.end();
console.log(`Administrador ${email} listo.`);
