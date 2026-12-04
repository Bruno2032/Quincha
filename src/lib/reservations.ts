import "server-only";
import { randomInt } from "crypto";
import type { PoolClient } from "pg";
import { query, tx } from "./db";
import { addDays, daysBetween, fromMinutes, isValidDate, minutesUntil, nowIn, toMinutes, weekdayOf } from "./time";
import { reservationSchema, slotSchema, type ReservationInput } from "./validation";

// ============================================================================
// Tipos
// ============================================================================

export type Settings = {
  timezone: string;
  slotMinutes: number;
  capacityPerSlot: number;
  maxPartySize: number;
  minAdvanceMinutes: number;
  bookingWindowDays: number;
  modifyCancelLimitHours: number;
  autoConfirm: boolean;
};

export type OpeningHour = { id: string; weekday: number; label: string | null; startTime: string; lastSeating: string };

export type ReservationStatus = "pending" | "waitlist" | "confirmed" | "cancelled" | "completed" | "no_show";
// Activas: ocupan la identidad de la persona ese día (no se puede duplicar).
export const ACTIVE: ReservationStatus[] = ["pending", "waitlist", "confirmed"];

export type Reservation = {
  id: string;
  code: string;
  name: string;
  phone: string;
  email: string;
  partySize: number;
  date: string;
  time: string;
  seating: "adentro" | "afuera";
  comments: string | null;
  status: ReservationStatus;
  cancelledBy: "customer" | "admin" | null;
  adminNotes: string | null;
  waitMinutes: number | null;
  readyAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type DayStatus = "available" | "full" | "closed" | "blocked" | "past" | "out_of_window";
export type Slot = { time: string; remaining: number; available: boolean };

export class ReservationError extends Error {
  constructor(
    public code:
      | "INVALID"
      | "PARTY_TOO_LARGE"
      | "DATE_PAST"
      | "DATE_OUT_OF_WINDOW"
      | "DATE_BLOCKED"
      | "DATE_CLOSED"
      | "SLOT_INVALID"
      | "SLOT_TOO_SOON"
      | "SLOT_FULL"
      | "DUPLICATE"
      | "NOT_FOUND"
      | "NOT_ACTIVE"
      | "TOO_LATE_TO_CHANGE",
    message: string,
    public status = 409,
    public field?: string,
  ) {
    super(message);
  }
}

type Db = Pick<PoolClient, "query">;
const q = async <T>(db: Db | null, text: string, params: unknown[] = []) =>
  db ? ((await db.query(text, params)).rows as T[]) : await query<T>(text, params);

// ============================================================================
// Configuración
// ============================================================================

export async function getSettings(db: Db | null = null): Promise<Settings> {
  const [r] = await q<Record<string, unknown>>(db, "select * from settings where id = 1");
  if (!r) throw new Error("Falta la fila de configuración. Ejecutá la migración SQL.");
  return {
    timezone: String(r.timezone),
    slotMinutes: Number(r.slot_minutes),
    capacityPerSlot: Number(r.capacity_per_slot),
    maxPartySize: Number(r.max_party_size),
    minAdvanceMinutes: Number(r.min_advance_minutes),
    bookingWindowDays: Number(r.booking_window_days),
    modifyCancelLimitHours: Number(r.modify_cancel_limit_hours),
    autoConfirm: Boolean(r.auto_confirm),
  };
}

export async function updateSettings(s: Partial<Settings>) {
  const map: Record<keyof Settings, string> = {
    timezone: "timezone",
    slotMinutes: "slot_minutes",
    capacityPerSlot: "capacity_per_slot",
    maxPartySize: "max_party_size",
    minAdvanceMinutes: "min_advance_minutes",
    bookingWindowDays: "booking_window_days",
    modifyCancelLimitHours: "modify_cancel_limit_hours",
    autoConfirm: "auto_confirm",
  };
  const sets: string[] = [];
  const vals: unknown[] = [];
  for (const [k, v] of Object.entries(s)) {
    const col = map[k as keyof Settings];
    if (!col || v === undefined) continue;
    vals.push(v);
    sets.push(`${col} = $${vals.length}`);
  }
  if (!sets.length) return getSettings();
  await query(`update settings set ${sets.join(", ")}, updated_at = now() where id = 1`, vals);
  return getSettings();
}

export async function getOpeningHours(db: Db | null = null): Promise<OpeningHour[]> {
  const rows = await q<Record<string, unknown>>(
    db,
    "select id, weekday, label, to_char(start_time,'HH24:MI') s, to_char(last_seating,'HH24:MI') l from opening_hours order by weekday, start_time",
  );
  return rows.map((r) => ({
    id: String(r.id),
    weekday: Number(r.weekday),
    label: (r.label as string) ?? null,
    startTime: String(r.s),
    lastSeating: String(r.l),
  }));
}

export async function replaceOpeningHours(hours: Omit<OpeningHour, "id">[]) {
  for (const h of hours) {
    if (toMinutes(h.lastSeating) < toMinutes(h.startTime))
      throw new ReservationError("INVALID", "El último horario de ingreso debe ser posterior al inicio del turno", 400);
  }
  await tx(async (c) => {
    await c.query("delete from opening_hours");
    for (const h of hours) {
      await c.query("insert into opening_hours (weekday, label, start_time, last_seating) values ($1,$2,$3,$4)", [
        h.weekday,
        h.label || null,
        h.startTime,
        h.lastSeating,
      ]);
    }
  });
  return getOpeningHours();
}

export async function getBlockedDates(from?: string) {
  return query<{ date: string; reason: string | null }>(
    "select date, reason from blocked_dates where ($1::date is null or date >= $1::date) order by date",
    [from ?? null],
  );
}

export async function blockDate(date: string, reason?: string) {
  if (!isValidDate(date)) throw new ReservationError("INVALID", "Fecha inválida", 400);
  await query("insert into blocked_dates (date, reason) values ($1,$2) on conflict (date) do update set reason = excluded.reason", [
    date,
    reason || null,
  ]);
}

export async function unblockDate(date: string) {
  await query("delete from blocked_dates where date = $1", [date]);
}

// ============================================================================
// Disponibilidad
// ============================================================================

export function slotsFor(date: string, hours: OpeningHour[], slotMinutes: number) {
  const wd = weekdayOf(date);
  const set = new Set<number>();
  for (const h of hours.filter((x) => x.weekday === wd)) {
    for (let m = toMinutes(h.startTime); m <= toMinutes(h.lastSeating); m += slotMinutes) set.add(m);
  }
  return [...set].sort((a, b) => a - b).map(fromMinutes);
}

function dateStatusBase(date: string, s: Settings, hours: OpeningHour[], blocked: Set<string>): DayStatus | null {
  const today = nowIn(s.timezone).date;
  const diff = daysBetween(today, date);
  if (diff < 0) return "past";
  if (diff > s.bookingWindowDays) return "out_of_window";
  if (blocked.has(date)) return "blocked";
  if (!slotsFor(date, hours, s.slotMinutes).length) return "closed";
  return null;
}

// Los pedidos no tienen límite de cupo: cualquiera puede pedir un horario.
// El equipo decide después si confirma, pone en lista de espera o cancela.
function buildSlots(date: string, party: number, s: Settings, hours: OpeningHour[], _booked: Map<string, number>): Slot[] {
  return slotsFor(date, hours, s.slotMinutes).map((time) => {
    const tooSoon = minutesUntil(s.timezone, date, time) < s.minAdvanceMinutes;
    return { time, remaining: s.maxPartySize, available: !tooSoon && party <= s.maxPartySize };
  });
}

async function bookedMap(from: string, to: string, excludeId?: string, db: Db | null = null) {
  const rows = await q<{ d: string; t: string; covers: string }>(
    db,
    `select date::text d, to_char(time,'HH24:MI') t, sum(party_size) covers
       from reservations
      where date between $1 and $2 and status = any($3) and ($4::uuid is null or id <> $4::uuid)
      group by date, time`,
    [from, to, ACTIVE, excludeId ?? null],
  );
  return new Map(rows.map((r) => [`${r.d} ${r.t}`, Number(r.covers)]));
}

export async function getDayAvailability(date: string, party: number, excludeId?: string) {
  const s = await getSettings();
  const [hours, blockedRows] = await Promise.all([
    getOpeningHours(),
    query<{ date: string }>("select date::text date from blocked_dates where date = $1", [date]),
  ]);
  const base = dateStatusBase(date, s, hours, new Set(blockedRows.map((r) => r.date)));
  if (base) return { date, status: base, slots: [] as Slot[] };
  const booked = await bookedMap(date, date, excludeId);
  const slots = buildSlots(date, party, s, hours, booked);
  return { date, status: (slots.some((x) => x.available) ? "available" : "full") as DayStatus, slots };
}

/** Estado de cada día de un mes, para pintar el calendario. */
export async function getMonthAvailability(month: string, party: number) {
  const first = `${month}-01`;
  if (!isValidDate(first)) throw new ReservationError("INVALID", "Mes inválido", 400);
  const [y, m] = month.split("-").map(Number);
  const last = new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10);
  const s = await getSettings();
  const [hours, blockedRows, booked] = await Promise.all([
    getOpeningHours(),
    query<{ date: string }>("select date::text date from blocked_dates where date between $1 and $2", [first, last]),
    bookedMap(first, last),
  ]);
  const blocked = new Set(blockedRows.map((r) => r.date));
  const days: { date: string; status: DayStatus }[] = [];
  for (let d = first; d <= last; d = addDays(d, 1)) {
    const base = dateStatusBase(d, s, hours, blocked);
    if (base) {
      days.push({ date: d, status: base });
      continue;
    }
    const ok = buildSlots(d, party, s, hours, booked).some((x) => x.available);
    days.push({ date: d, status: ok ? "available" : "full" });
  }
  return {
    days,
    today: nowIn(s.timezone).date,
    maxPartySize: s.maxPartySize,
    bookingWindowDays: s.bookingWindowDays,
    hasHours: hours.length > 0,
  };
}

// ============================================================================
// Validación de un horario dentro de una transacción (con bloqueo)
// ============================================================================

async function lockDate(c: Db, date: string) {
  await c.query("select pg_advisory_xact_lock(hashtext('quincha:' || $1))", [date]);
}

async function assertSlotBookable(
  c: Db,
  s: Settings,
  slot: { date: string; time: string; partySize: number },
  excludeId?: string,
) {
  const { date, time, partySize } = slot;
  if (partySize > s.maxPartySize)
    throw new ReservationError(
      "PARTY_TOO_LARGE",
      `Para grupos de más de ${s.maxPartySize} personas, contactanos directamente.`,
      400,
      "partySize",
    );
  const hours = await getOpeningHours(c);
  const blocked = await q<{ date: string }>(c, "select date::text date from blocked_dates where date = $1", [date]);
  const base = dateStatusBase(date, s, hours, new Set(blocked.map((r) => r.date)));
  if (base === "past") throw new ReservationError("DATE_PAST", "No se puede reservar en una fecha pasada.", 400, "date");
  if (base === "out_of_window")
    throw new ReservationError("DATE_OUT_OF_WINDOW", `Se puede reservar con hasta ${s.bookingWindowDays} días de anticipación.`, 400, "date");
  if (base === "blocked") throw new ReservationError("DATE_BLOCKED", "Ese día no recibimos reservas.", 409, "date");
  if (base === "closed") throw new ReservationError("DATE_CLOSED", "Ese día el restaurante está cerrado.", 409, "date");
  if (!slotsFor(date, hours, s.slotMinutes).includes(time))
    throw new ReservationError("SLOT_INVALID", "Ese horario no está disponible para reservas.", 409, "time");
  if (minutesUntil(s.timezone, date, time) < s.minAdvanceMinutes)
    throw new ReservationError("SLOT_TOO_SOON", "Ese horario ya no admite reservas online.", 409, "time");
}

async function assertNoDuplicate(c: Db, date: string, email: string, phoneDigits: string, excludeId?: string) {
  const rows = await q<{ id: string }>(
    c,
    `select id from reservations where date = $1 and status = any($2)
       and (email_lower = $3 or phone_digits = $4) and ($5::uuid is null or id <> $5::uuid) limit 1`,
    [date, ACTIVE, email, phoneDigits, excludeId ?? null],
  );
  if (rows.length)
    throw new ReservationError(
      "DUPLICATE",
      "Ya existe una reserva activa a tu nombre para ese día. Podés modificarla desde el enlace de tu confirmación.",
      409,
    );
}

// ============================================================================
// Operaciones
// ============================================================================

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
function newCode() {
  let s = "Q";
  for (let i = 0; i < 7; i++) s += CODE_ALPHABET[randomInt(CODE_ALPHABET.length)];
  return s;
}

const SELECT = `select id, code, name, phone, email, party_size, date::text date, to_char(time,'HH24:MI') time, seating, comments,
  status, cancelled_by, admin_notes, wait_minutes, ready_at, created_at, updated_at from reservations`;

function mapRow(r: Record<string, unknown>): Reservation {
  return {
    id: String(r.id),
    code: String(r.code),
    name: String(r.name),
    phone: String(r.phone),
    email: String(r.email),
    partySize: Number(r.party_size),
    date: String(r.date),
    time: String(r.time),
    seating: r.seating === "afuera" ? "afuera" : "adentro",
    comments: (r.comments as string) ?? null,
    status: r.status as ReservationStatus,
    cancelledBy: (r.cancelled_by as Reservation["cancelledBy"]) ?? null,
    adminNotes: (r.admin_notes as string) ?? null,
    waitMinutes: r.wait_minutes == null ? null : Number(r.wait_minutes),
    readyAt: r.ready_at ? new Date(r.ready_at as string).toISOString() : null,
    createdAt: new Date(r.created_at as string).toISOString(),
    updatedAt: new Date(r.updated_at as string).toISOString(),
  };
}

export async function createReservation(raw: unknown): Promise<Reservation> {
  const parsed = reservationSchema.safeParse(raw);
  if (!parsed.success) {
    const i = parsed.error.issues[0];
    throw new ReservationError("INVALID", i.message, 400, String(i.path[0] ?? ""));
  }
  const input: ReservationInput = parsed.data;
  if (input.website) throw new ReservationError("INVALID", "Solicitud inválida", 400);
  const phoneDigits = input.phone.replace(/\D/g, "");

  try {
    return await tx(async (c) => {
      await lockDate(c, input.date);
      const s = await getSettings(c);
      await assertSlotBookable(c, s, input);
      await assertNoDuplicate(c, input.date, input.email, phoneDigits);
      // Se confirma sola solo si hay lugar de sobra; si no, queda pendiente para el equipo.
      const [{ covers }] = await q<{ covers: string }>(
        c,
        "select coalesce(sum(party_size),0) covers from reservations where date = $1 and time = $2 and status in ('pending','confirmed')",
        [input.date, input.time],
      );
      const fits = Number(covers) + input.partySize <= s.capacityPerSlot;
      const status = s.autoConfirm && fits ? "confirmed" : "pending";
      for (let attempt = 0; attempt < 5; attempt++) {
        const code = newCode();
        const exists = await c.query("select 1 from reservations where code = $1", [code]);
        if (exists.rowCount) continue;
        const res = await c.query(
          `insert into reservations (code, name, phone, phone_digits, email, email_lower, party_size, date, time, comments, status, seating)
           values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
           returning id`,
          [
            code,
            input.name.replace(/\s+/g, " "),
            input.phone,
            phoneDigits,
            input.email,
            input.email.toLowerCase(),
            input.partySize,
            input.date,
            input.time,
            input.comments ?? null,
            status,
            input.seating,
          ],
        );
        const [row] = (await c.query(`${SELECT} where id = $1`, [res.rows[0].id])).rows;
        return mapRow(row);
      }
      throw new Error("No se pudo generar un código de reserva único");
    });
  } catch (e) {
    if ((e as { code?: string }).code === "23505")
      throw new ReservationError("DUPLICATE", "Ya existe una reserva activa a tu nombre para ese día.", 409);
    throw e;
  }
}

export async function findByCodeAndEmail(code: string, email: string) {
  const rows = await query<Record<string, unknown>>(`${SELECT} where code = $1 and email_lower = $2`, [
    code.toUpperCase(),
    email.toLowerCase(),
  ]);
  return rows[0] ? mapRow(rows[0]) : null;
}

export async function getReservation(id: string) {
  const rows = await query<Record<string, unknown>>(`${SELECT} where id = $1`, [id]);
  return rows[0] ? mapRow(rows[0]) : null;
}

/** Política para cambios del cliente: hasta X horas antes de la reserva. */
export function canCustomerChange(r: Reservation, s: Settings) {
  if (!ACTIVE.includes(r.status)) return false;
  return minutesUntil(s.timezone, r.date, r.time) >= s.modifyCancelLimitHours * 60;
}

export async function changeReservation(
  id: string,
  next: { date: string; time: string; partySize: number },
  actor: "customer" | "admin",
) {
  const parsed = slotSchema.safeParse(next);
  if (!parsed.success) {
    const i = parsed.error.issues[0];
    throw new ReservationError("INVALID", i.message, 400, String(i.path[0] ?? ""));
  }
  const n = parsed.data;
  const current = await getReservation(id);
  if (!current) throw new ReservationError("NOT_FOUND", "Reserva no encontrada", 404);

  return tx(async (c) => {
    // Bloqueo ordenado de ambas fechas para evitar interbloqueos.
    for (const d of [...new Set([current.date, n.date])].sort()) await lockDate(c, d);
    const [row] = (await c.query(`${SELECT} where id = $1 for update`, [id])).rows;
    const r = mapRow(row);
    const s = await getSettings(c);
    if (!ACTIVE.includes(r.status)) throw new ReservationError("NOT_ACTIVE", "La reserva no está activa.", 409);
    if (actor === "customer" && !canCustomerChange(r, s))
      throw new ReservationError(
        "TOO_LATE_TO_CHANGE",
        `Los cambios online se aceptan hasta ${s.modifyCancelLimitHours} h antes. Comunicate con el restaurante.`,
        409,
      );
    await assertSlotBookable(c, s, n, id);
    if (n.date !== r.date) {
      const [full] = (await c.query("select email_lower, phone_digits from reservations where id = $1", [id])).rows;
      await assertNoDuplicate(c, n.date, full.email_lower, full.phone_digits, id);
    }
    await c.query(
      `update reservations set date = $2, time = $3, party_size = $4,
         status = case when $5 = 'customer' and status = 'confirmed' and not $6 then 'pending' else status end,
         updated_at = now() where id = $1`,
      [id, n.date, n.time, n.partySize, actor, s.autoConfirm],
    );
    const [out] = (await c.query(`${SELECT} where id = $1`, [id])).rows;
    return mapRow(out);
  });
}

export async function cancelReservation(id: string, actor: "customer" | "admin") {
  return tx(async (c) => {
    const [row] = (await c.query(`${SELECT} where id = $1 for update`, [id])).rows;
    if (!row) throw new ReservationError("NOT_FOUND", "Reserva no encontrada", 404);
    const r = mapRow(row);
    if (!ACTIVE.includes(r.status)) throw new ReservationError("NOT_ACTIVE", "La reserva ya no está activa.", 409);
    if (actor === "customer") {
      const s = await getSettings(c);
      if (!canCustomerChange(r, s))
        throw new ReservationError(
          "TOO_LATE_TO_CHANGE",
          `Las cancelaciones online se aceptan hasta ${s.modifyCancelLimitHours} h antes. Comunicate con el restaurante.`,
          409,
        );
    }
    await c.query("update reservations set status = 'cancelled', cancelled_by = $2, updated_at = now() where id = $1", [id, actor]);
    const [out] = (await c.query(`${SELECT} where id = $1`, [id])).rows;
    return mapRow(out);
  });
}

export async function setStatus(id: string, status: ReservationStatus) {
  if (status === "cancelled") return cancelReservation(id, "admin");
  const current = await getReservation(id);
  if (!current) throw new ReservationError("NOT_FOUND", "Reserva no encontrada", 404);
  if (current.status === "cancelled" && ACTIVE.includes(status)) {
    // Reactivar una cancelada exige volver a validar capacidad y duplicados.
    return tx(async (c) => {
      await lockDate(c, current.date);
      const s = await getSettings(c);
      const [{ covers }] = (
        await c.query(
          "select coalesce(sum(party_size),0) covers from reservations where date=$1 and time=$2 and status = any($3) and id <> $4",
          [current.date, current.time, ACTIVE, id],
        )
      ).rows;
      if (Number(covers) + current.partySize > s.capacityPerSlot)
        throw new ReservationError("SLOT_FULL", "No hay lugar en ese horario para reactivar la reserva.", 409);
      const [full] = (await c.query("select email_lower, phone_digits from reservations where id = $1", [id])).rows;
      await assertNoDuplicate(c, current.date, full.email_lower, full.phone_digits, id);
      await c.query("update reservations set status=$2, cancelled_by=null, updated_at=now() where id=$1", [id, status]);
      return mapRow((await c.query(`${SELECT} where id = $1`, [id])).rows[0]);
    });
  }
  await query("update reservations set status = $2, updated_at = now() where id = $1", [id, status]);
  return (await getReservation(id))!;
}

export async function setAdminNotes(id: string, notes: string) {
  await query("update reservations set admin_notes = $2, updated_at = now() where id = $1", [id, notes.slice(0, 1000) || null]);
  return getReservation(id);
}

export async function listReservations(f: { date?: string; from?: string; to?: string; q?: string; status?: string }) {
  const where: string[] = [];
  const vals: unknown[] = [];
  const add = (sql: string, v: unknown) => {
    vals.push(v);
    where.push(sql.replace("?", `$${vals.length}`));
  };
  if (f.date && isValidDate(f.date)) add("date = ?", f.date);
  if (f.from && isValidDate(f.from)) add("date >= ?", f.from);
  if (f.to && isValidDate(f.to)) add("date <= ?", f.to);
  if (f.status && f.status !== "all") {
    if (f.status === "active") add("status = any(?)", ACTIVE);
    else add("status = ?", f.status);
  }
  if (f.q?.trim()) {
    const term = f.q.trim();
    const digits = term.replace(/\D/g, "");
    vals.push(`%${term.toLowerCase()}%`);
    const i = vals.length;
    let cond = `(lower(name) like $${i} or email_lower like $${i} or code ilike $${i}`;
    if (digits.length >= 3) {
      vals.push(`%${digits}%`);
      cond += ` or phone_digits like $${vals.length}`;
    }
    where.push(cond + ")");
  }
  const rows = await query<Record<string, unknown>>(
    `${SELECT} ${where.length ? "where " + where.join(" and ") : ""} order by date, time, created_at limit 500`,
    vals,
  );
  return rows.map(mapRow);
}

export async function dayStats(date: string) {
  const s = await getSettings();
  const rows = await query<{ status: string; n: string; covers: string }>(
    "select status, count(*) n, coalesce(sum(party_size),0) covers from reservations where date = $1 group by status",
    [date],
  );
  const by = Object.fromEntries(rows.map((r) => [r.status, { count: Number(r.n), covers: Number(r.covers) }]));
  const get = (k: string) => by[k] ?? { count: 0, covers: 0 };
  return {
    date,
    today: nowIn(s.timezone).date,
    pending: get("pending"),
    confirmed: get("confirmed"),
    cancelled: get("cancelled"),
    activeCount: get("pending").count + get("confirmed").count,
    activeCovers: get("pending").covers + get("confirmed").covers,
  };
}

// Elimina una reserva que ya no está activa (cancelada, asistida o no asistida).
export async function deleteReservation(id: string) {
  const [row] = await query<{ status: string }>("select status from reservations where id = $1", [id]);
  if (!row) throw new ReservationError("NOT_FOUND", "Reserva no encontrada", 404);
  if (ACTIVE.includes(row.status as ReservationStatus))
    throw new ReservationError("NOT_ACTIVE", "Primero cancelá la reserva para poder eliminarla.", 409);
  await query("delete from reservations where id = $1", [id]);
}

// Pone una reserva pendiente en lista de espera, con la demora estimada en minutos.
export async function setWaitlist(id: string, minutes: number) {
  const current = await getReservation(id);
  if (!current) throw new ReservationError("NOT_FOUND", "Reserva no encontrada", 404);
  if (!["pending", "waitlist"].includes(current.status))
    throw new ReservationError("NOT_ACTIVE", "Solo se puede poner en espera una reserva pendiente.", 409);
  await query(
    "update reservations set status = 'waitlist', wait_minutes = $2, wait_set_at = now(), updated_at = now() where id = $1",
    [id, minutes],
  );
  return (await getReservation(id))!;
}

// Avisa que la mesa en espera ya está lista: pasa a confirmada.
export async function markReady(id: string) {
  const rows = await query<{ id: string }>(
    "update reservations set status = 'confirmed', ready_at = now(), updated_at = now() where id = $1 and status = 'waitlist' returning id",
    [id],
  );
  if (!rows.length) throw new ReservationError("NOT_ACTIVE", "Solo se puede avisar que la mesa está lista a una reserva en lista de espera.", 409);
  return (await getReservation(id))!;
}

// No asistió: libera el lugar y avisa al primero de la lista de espera de ese día.
export async function markNoShow(id: string) {
  const current = await getReservation(id);
  if (!current) throw new ReservationError("NOT_FOUND", "Reserva no encontrada", 404);
  if (!ACTIVE.includes(current.status)) throw new ReservationError("NOT_ACTIVE", "La reserva ya no está activa.", 409);
  await query("update reservations set status = 'no_show', updated_at = now() where id = $1", [id]);
  const [next] = await query<{ id: string }>(
    "select id from reservations where date = $1 and status = 'waitlist' order by wait_set_at asc nulls last, created_at asc limit 1",
    [current.date],
  );
  const notified = next ? await markReady(next.id) : null;
  return { reservation: (await getReservation(id))!, notified };
}
