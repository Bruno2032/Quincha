// Aplica las migraciones SQL de /supabase/migrations a la base indicada en DATABASE_URL.
// Uso: DATABASE_URL="postgresql://..." npm run db:migrate
// (Alternativa: pegar el contenido del .sql en Supabase → SQL Editor → Run.)
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { join } from "node:path";
import pg from "pg";

if (existsSync(".env.local")) process.loadEnvFile?.(".env.local");
const url = process.env.DATABASE_URL;
if (!url) {
  console.error("Falta DATABASE_URL");
  process.exit(1);
}
const local = /@(localhost|127\.0\.0\.1)[:/]/.test(url) || process.env.DATABASE_SSL === "disable";
const client = new pg.Client({ connectionString: url, ssl: local ? undefined : { rejectUnauthorized: false } });
await client.connect();
const dir = "supabase/migrations";
for (const f of readdirSync(dir).filter((x) => x.endsWith(".sql")).sort()) {
  process.stdout.write(`→ ${f} … `);
  await client.query(readFileSync(join(dir, f), "utf8"));
  console.log("ok");
}
await client.end();
