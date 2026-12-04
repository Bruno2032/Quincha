// Prueba de punta a punta del sistema de reservas contra un servidor en marcha.
// ⚠️ Usar SOLO con una base de datos de prueba: modifica horarios y crea reservas.
// Uso: BASE_URL=http://localhost:3000 ADMIN_EMAIL=... ADMIN_PASSWORD=... npm test
import assert from "node:assert/strict";

const BASE = process.env.BASE_URL || "http://localhost:3000";
const ADMIN_EMAIL = process.env.ADMIN_EMAIL;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;
if (!ADMIN_EMAIL || !ADMIN_PASSWORD) throw new Error("Definí ADMIN_EMAIL y ADMIN_PASSWORD");

let ipSeq = 1;
let cookie = "";
const results = [];

async function call(path, { method = "GET", body, admin = false, headers = {} } = {}) {
  const res = await fetch(BASE + path, {
    method,
    redirect: "manual",
    headers: {
      "Content-Type": "application/json",
      "x-forwarded-for": `10.0.${Math.floor(ipSeq / 250)}.${ipSeq++ % 250}`,
      ...(admin && cookie ? { cookie } : {}),
      ...headers,
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {}
  return { status: res.status, json, headers: res.headers };
}

async function test(name, fn) {
  try {
    await fn();
    results.push(["✓", name]);
  } catch (e) {
    results.push(["✗", name, e.message]);
  }
}

const tz = "America/Argentina/Buenos_Aires";
const todayTz = new Intl.DateTimeFormat("en-CA", { timeZone: tz }).format(new Date());
const plus = (d, n) => {
  const x = new Date(`${d}T00:00:00Z`);
  x.setUTCDate(x.getUTCDate() + n);
  return x.toISOString().slice(0, 10);
};
const D1 = plus(todayTz, 2);
const D2 = plus(todayTz, 3);
const person = (i, extra = {}) => ({
  name: `Cliente Prueba${i}`,
  phone: `+54 11 5555-${String(1000 + i)}`,
  email: `cliente${i}@prueba.test`,
  seating: "adentro",
  ...extra,
});

// ---------------------------------------------------------------------------
await test("Admin: rechaza credenciales incorrectas", async () => {
  const r = await call("/api/admin/login", { method: "POST", body: { email: ADMIN_EMAIL, password: "incorrecta" } });
  assert.equal(r.status, 401);
});

await test("Admin: login correcto crea cookie HttpOnly", async () => {
  const r = await call("/api/admin/login", { method: "POST", body: { email: ADMIN_EMAIL, password: ADMIN_PASSWORD } });
  assert.equal(r.status, 200);
  const sc = r.headers.get("set-cookie");
  assert.match(sc, /HttpOnly/i);
  cookie = sc.split(";")[0];
});

await test("Admin: API protegida sin sesión → 401", async () => {
  const r = await call("/api/admin/settings");
  assert.equal(r.status, 401);
});

await test("Admin: configura horarios, capacidad y reglas", async () => {
  const hours = [];
  for (let wd = 0; wd < 7; wd++) {
    hours.push({ weekday: wd, label: "Mediodía", startTime: "12:00", lastSeating: "14:00" });
    hours.push({ weekday: wd, label: "Noche", startTime: "20:00", lastSeating: "22:30" });
  }
  let r = await call("/api/admin/settings", { method: "POST", admin: true, body: { action: "hours", hours } });
  assert.equal(r.status, 200, JSON.stringify(r.json));
  assert.equal(r.json.hours.length, 14);
  r = await call("/api/admin/settings", {
    method: "POST",
    admin: true,
    body: {
      action: "settings",
      settings: { capacityPerSlot: 10, slotMinutes: 30, maxPartySize: 8, minAdvanceMinutes: 0, bookingWindowDays: 60, modifyCancelLimitHours: 3, autoConfirm: false },
    },
  });
  assert.equal(r.status, 200);
  assert.equal(r.json.settings.capacityPerSlot, 10);
});

await test("Disponibilidad: calendario mensual marca pasado y disponible", async () => {
  const r = await call(`/api/availability?month=${D1.slice(0, 7)}&party=1`);
  assert.equal(r.status, 200);
  const d = r.json.days.find((x) => x.date === D1);
  assert.equal(d.status, "available");
  const past = r.json.days.find((x) => x.date < todayTz);
  if (past) assert.equal(past.status, "past");
});

await test("Disponibilidad: horarios del día con cupos reales", async () => {
  const r = await call(`/api/availability?date=${D1}&party=2`);
  assert.equal(r.status, 200);
  assert.deepEqual(
    r.json.slots.map((s) => s.time),
    ["12:00", "12:30", "13:00", "13:30", "14:00", "20:00", "20:30", "21:00", "21:30", "22:00", "22:30"],
  );
  assert.ok(r.json.slots.every((s) => s.remaining === 10 && s.available));
});

let first;
await test("Reserva: se crea y se guarda en la base (pendiente)", async () => {
  const r = await call("/api/reservations", { method: "POST", body: { ...person(1), date: D1, time: "20:30", partySize: 4, comments: "Cumpleaños" } });
  assert.equal(r.status, 201, JSON.stringify(r.json));
  first = r.json.reservation;
  assert.match(first.code, /^Q[A-Z2-9]{7}$/);
  assert.equal(first.status, "pending");
  const a = await call(`/api/availability?date=${D1}&party=1`);
  assert.equal(a.json.slots.find((s) => s.time === "20:30").remaining, 6);
});

await test("Reserva: bloquea duplicado (mismo correo, mismo día)", async () => {
  const r = await call("/api/reservations", { method: "POST", body: { ...person(1), date: D1, time: "21:00", partySize: 2 } });
  assert.equal(r.status, 409);
  assert.equal(r.json.code, "DUPLICATE");
});

await test("Reserva: bloquea duplicado (mismo teléfono, otro correo)", async () => {
  const r = await call("/api/reservations", { method: "POST", body: { ...person(1), email: "otro@prueba.test", date: D1, time: "21:00", partySize: 2 } });
  assert.equal(r.status, 409);
  assert.equal(r.json.code, "DUPLICATE");
});

await test("Concurrencia: 8 reservas simultáneas de 2 para 21:00 (cupo 10) → entran 5, el resto SLOT_FULL", async () => {
  const reqs = Array.from({ length: 8 }, (_, i) =>
    call("/api/reservations", { method: "POST", body: { ...person(100 + i), date: D1, time: "21:00", partySize: 2 } }),
  );
  const out = await Promise.all(reqs);
  const ok = out.filter((x) => x.status === 201).length;
  const full = out.filter((x) => x.json?.code === "SLOT_FULL").length;
  assert.equal(ok, 5, `creadas: ${ok}`);
  assert.equal(full, 3);
  const a = await call(`/api/availability?date=${D1}`);
  assert.equal(a.json.slots.find((x) => x.time === "21:00").remaining, 0);
});

await test("Validación: fecha pasada", async () => {
  const r = await call("/api/reservations", { method: "POST", body: { ...person(2), date: plus(todayTz, -1), time: "20:00", partySize: 2 } });
  assert.equal(r.json.code, "DATE_PAST");
});

await test("Validación: horario inexistente (20:15)", async () => {
  const r = await call("/api/reservations", { method: "POST", body: { ...person(2), date: D1, time: "20:15", partySize: 2 } });
  assert.equal(r.json.code, "SLOT_INVALID");
});

await test("Validación: grupo mayor al máximo", async () => {
  const r = await call("/api/reservations", { method: "POST", body: { ...person(2), date: D1, time: "20:00", partySize: 9 } });
  assert.equal(r.json.code, "PARTY_TOO_LARGE");
});

await test("Validación: datos personales (correo, nombre, teléfono)", async () => {
  let r = await call("/api/reservations", { method: "POST", body: { ...person(2, { email: "no-es-correo" }), date: D1, time: "20:00", partySize: 2 } });
  assert.equal(r.status, 400);
  assert.equal(r.json.field, "email");
  r = await call("/api/reservations", { method: "POST", body: { ...person(2, { name: "Ana" }), date: D1, time: "20:00", partySize: 2 } });
  assert.equal(r.json.field, "name");
  r = await call("/api/reservations", { method: "POST", body: { ...person(2, { phone: "123" }), date: D1, time: "20:00", partySize: 2 } });
  assert.equal(r.json.field, "phone");
});

await test("Ubicación: es obligatoria (adentro o afuera)", async () => {
  const { seating, ...sin } = person(5);
  const r = await call("/api/reservations", { method: "POST", body: { ...sin, date: D1, time: "20:00", partySize: 2 } });
  assert.equal(r.status, 400);
  assert.equal(r.json.field, "seating");
  const bad = await call("/api/reservations", { method: "POST", body: { ...person(5), seating: "techo", date: D1, time: "20:00", partySize: 2 } });
  assert.equal(bad.status, 400);
});

await test("Ubicación: una reserva en la terraza queda guardada como afuera", async () => {
  const r = await call("/api/reservations", { method: "POST", body: { ...person(6), seating: "afuera", date: D2, time: "13:00", partySize: 2 } });
  assert.equal(r.status, 201, JSON.stringify(r.json));
  assert.equal(r.json.reservation.seating, "afuera");
  const list = await call(`/api/admin/reservations?date=${D2}`, { admin: true });
  const row = list.json.reservations.find((x) => x.code === r.json.reservation.code);
  assert.equal(row.seating, "afuera");
});

await test("Seguridad: campo trampa anti-bots", async () => {
  const r = await call("/api/reservations", { method: "POST", body: { ...person(3), website: "spam", date: D1, time: "20:00", partySize: 2 } });
  assert.equal(r.status, 400);
});

await test("Seguridad: POST desde otro origen → 403", async () => {
  const r = await call("/api/reservations", { method: "POST", headers: { origin: "https://malicioso.example" }, body: { ...person(3), date: D1, time: "20:00", partySize: 2 } });
  assert.equal(r.status, 403);
});

await test("Fechas bloqueadas: no se puede reservar y vuelve a habilitarse", async () => {
  await call("/api/admin/settings", { method: "POST", admin: true, body: { action: "block", date: D2, reason: "Evento privado" } });
  let r = await call("/api/reservations", { method: "POST", body: { ...person(4), date: D2, time: "20:00", partySize: 2 } });
  assert.equal(r.json.code, "DATE_BLOCKED");
  const m = await call(`/api/availability?month=${D2.slice(0, 7)}&party=1`);
  assert.equal(m.json.days.find((x) => x.date === D2).status, "blocked");
  await call("/api/admin/settings", { method: "POST", admin: true, body: { action: "unblock", date: D2 } });
  r = await call(`/api/availability?date=${D2}&party=2`);
  assert.equal(r.json.status, "available");
});

await test("Cliente: búsqueda con correo incorrecto → 404", async () => {
  const r = await call("/api/reservations/manage", { method: "POST", body: { action: "lookup", code: first.code, email: "x@prueba.test" } });
  assert.equal(r.status, 404);
});

await test("Cliente: consulta su reserva", async () => {
  const r = await call("/api/reservations/manage", { method: "POST", body: { action: "lookup", code: first.code.toLowerCase(), email: "CLIENTE1@prueba.test" } });
  assert.equal(r.status, 200);
  assert.equal(r.json.reservation.canChange, true);
});

await test("Cliente: no puede pasar a un horario sin lugar", async () => {
  const r = await call("/api/reservations/manage", {
    method: "POST",
    body: { action: "modify", code: first.code, email: "cliente1@prueba.test", date: D1, time: "21:00", partySize: 6 },
  });
  assert.equal(r.json.code, "SLOT_FULL");
});

await test("Cliente: modifica fecha, hora y personas (libera el cupo anterior)", async () => {
  const r = await call("/api/reservations/manage", {
    method: "POST",
    body: { action: "modify", code: first.code, email: "cliente1@prueba.test", date: D2, time: "22:00", partySize: 5 },
  });
  assert.equal(r.status, 200, JSON.stringify(r.json));
  assert.equal(r.json.reservation.time, "22:00");
  const a = await call(`/api/availability?date=${D1}`);
  assert.equal(a.json.slots.find((s) => s.time === "20:30").remaining, 10);
});

await test("Cliente: cancela y no puede cancelar dos veces", async () => {
  let r = await call("/api/reservations/manage", { method: "POST", body: { action: "cancel", code: first.code, email: "cliente1@prueba.test" } });
  assert.equal(r.status, 200);
  assert.equal(r.json.reservation.status, "cancelled");
  r = await call("/api/reservations/manage", { method: "POST", body: { action: "cancel", code: first.code, email: "cliente1@prueba.test" } });
  assert.equal(r.json.code, "NOT_ACTIVE");
});

await test("Cliente: tras cancelar puede volver a reservar ese día", async () => {
  const r = await call("/api/reservations", { method: "POST", body: { ...person(1), date: D2, time: "20:00", partySize: 2 } });
  assert.equal(r.status, 201, JSON.stringify(r.json));
});

let adminList;
await test("Admin: lista por fecha y estadísticas del día", async () => {
  const r = await call(`/api/admin/reservations?date=${D1}`, { admin: true });
  assert.equal(r.status, 200);
  adminList = r.json.reservations;
  // D1 a las 21:00: 5 grupos de 2 personas.
  assert.equal(adminList.length, 5);
  assert.equal(r.json.stats.activeCount, 5);
  assert.equal(r.json.stats.activeCovers, 10);
});

await test("Admin: búsqueda por nombre y por teléfono", async () => {
  let r = await call(`/api/admin/reservations?q=prueba100`, { admin: true });
  assert.ok(r.json.reservations.length >= 1);
  r = await call(`/api/admin/reservations?q=5555-1100`, { admin: true });
  assert.ok(r.json.reservations.some((x) => x.phone.endsWith("1100")));
});

await test("Admin: confirma, modifica horario y cancela", async () => {
  const id = adminList[0].id;
  let r = await call(`/api/admin/reservations/${id}`, { method: "PATCH", admin: true, body: { action: "status", status: "confirmed" } });
  assert.equal(r.json.reservation.status, "confirmed");
  r = await call(`/api/admin/reservations/${id}`, { method: "PATCH", admin: true, body: { action: "change", date: D1, time: "13:00", partySize: 3 } });
  assert.equal(r.status, 200, JSON.stringify(r.json));
  assert.equal(r.json.reservation.time, "13:00");
  assert.equal(r.json.reservation.status, "confirmed");
  r = await call(`/api/admin/reservations/${id}`, { method: "PATCH", admin: true, body: { action: "status", status: "cancelled" } });
  assert.equal(r.json.reservation.cancelledBy, "admin");
});

await test("Admin: no reactiva una reserva si el horario ya no tiene lugar", async () => {
  // Completar 13:00 (4 + 6 = 10 personas) y luego intentar reactivar la cancelada de 3 personas.
  await call("/api/reservations", { method: "POST", body: { ...person(300), date: D1, time: "13:00", partySize: 4 } });
  await call("/api/reservations", { method: "POST", body: { ...person(301), date: D1, time: "13:00", partySize: 6 } });
  const id = adminList[0].id;
  const r = await call(`/api/admin/reservations/${id}`, { method: "PATCH", admin: true, body: { action: "status", status: "confirmed" } });
  assert.equal(r.status, 409);
  assert.equal(r.json.code, "SLOT_FULL");
});

await test("Política: cambios online bloqueados a menos de 3 h", async () => {
  const day = await call(`/api/availability?date=${todayTz}&party=1`);
  const now = new Intl.DateTimeFormat("en-GB", { timeZone: tz, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date());
  const toMin = (t) => +t.slice(0, 2) * 60 + +t.slice(3, 5);
  const soon = (day.json.slots ?? []).find((s) => s.available && toMin(s.time) - toMin(now) < 180);
  if (!soon) {
    results.push(["·", "  (omitido: no hay horarios de hoy dentro de las próximas 3 h)"]);
    return;
  }
  const c = await call("/api/reservations", { method: "POST", body: { ...person(400), date: todayTz, time: soon.time, partySize: 2 } });
  assert.equal(c.status, 201);
  const r = await call("/api/reservations/manage", { method: "POST", body: { action: "cancel", code: c.json.reservation.code, email: "cliente400@prueba.test" } });
  assert.equal(r.json.code, "TOO_LATE_TO_CHANGE");
});

await test("Admin: cierre de sesión invalida el acceso del navegador", async () => {
  const r = await call("/api/admin/logout", { method: "POST", admin: true });
  assert.match(r.headers.get("set-cookie"), /Max-Age=0/i);
});

// ---------------------------------------------------------------------------
console.log("\nPruebas del sistema de reservas\n");
for (const [s, n, e] of results) console.log(`${s} ${n}${e ? `\n    → ${e}` : ""}`);
const failed = results.filter((r) => r[0] === "✗").length;
console.log(`\n${results.filter((r) => r[0] === "✓").length} correctas, ${failed} con errores\n`);
process.exit(failed ? 1 : 0);
