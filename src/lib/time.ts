// Utilidades de fecha/hora sin dependencias. Las fechas viajan como "YYYY-MM-DD"
// y los horarios como "HH:MM", siempre en la zona horaria del restaurante.

export const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
export const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

export function toMinutes(t: string) {
  const [h, m] = t.slice(0, 5).split(":").map(Number);
  return h * 60 + m;
}

export function fromMinutes(min: number) {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function isValidDate(d: string) {
  if (!DATE_RE.test(d)) return false;
  const dt = new Date(`${d}T00:00:00Z`);
  return !Number.isNaN(dt.getTime()) && dt.toISOString().slice(0, 10) === d;
}

export function weekdayOf(d: string) {
  return new Date(`${d}T00:00:00Z`).getUTCDay();
}

export function addDays(d: string, n: number) {
  const dt = new Date(`${d}T00:00:00Z`);
  dt.setUTCDate(dt.getUTCDate() + n);
  return dt.toISOString().slice(0, 10);
}

export function daysBetween(a: string, b: string) {
  return Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000);
}

/** Fecha y minuto actuales en la zona horaria indicada. */
export function nowIn(tz: string, now = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: tz,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "00";
  return {
    date: `${get("year")}-${get("month")}-${get("day")}`,
    minutes: Number(get("hour")) * 60 + Number(get("minute")),
  };
}

/** Minutos que faltan desde "ahora" (en tz) hasta date+time. Negativo si ya pasó. */
export function minutesUntil(tz: string, date: string, time: string, now = new Date()) {
  const n = nowIn(tz, now);
  return daysBetween(n.date, date) * 1440 + toMinutes(time) - n.minutes;
}

const MONTHS = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const DAYS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
export const DAY_NAMES = DAYS;
export const MONTH_NAMES = MONTHS;

export function formatLongDate(d: string) {
  const [y, m, day] = d.split("-").map(Number);
  return `${DAYS[weekdayOf(d)]} ${day} de ${MONTHS[m - 1]} de ${y}`;
}
