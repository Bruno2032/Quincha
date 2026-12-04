import "server-only";
import { restaurant, siteUrl } from "@/config/restaurant";
import { formatLongDate } from "./time";
import type { Reservation } from "./reservations";

// Envío de correos con Resend (https://resend.com) vía su API HTTP.
// Variables: RESEND_API_KEY, EMAIL_FROM (ej. "Quincha <reservas@tudominio.com>"),
// RESTAURANT_NOTIFY_EMAIL (opcional: copia de cada reserva nueva al restaurante).

export function isEmailConfigured() {
  return Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);
}

type Kind = "created" | "confirmed" | "modified" | "cancelled" | "waitlist" | "ready";

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

function subject(kind: Kind, r: Reservation) {
  return {
    created: r.status === "confirmed" ? `Tu mesa en Quincha está confirmada · ${r.code}` : `Recibimos tu pedido de mesa en Quincha · ${r.code}`,
    confirmed: `Tu reserva en Quincha está confirmada · ${r.code}`,
    modified: `Actualizamos tu reserva en Quincha · ${r.code}`,
    cancelled: `Tu reserva en Quincha fue cancelada · ${r.code}`,
    waitlist: `Estás en lista de espera en Quincha · ${r.code}`,
    ready: `¡Tu mesa en Quincha está lista! · ${r.code}`,
  }[kind];
}

function intro(kind: Kind, r: Reservation) {
  if (kind === "ready") return "Tu mesa ya está lista. Podés venir cuando quieras.";
  if (kind === "waitlist")
    return `En este momento no hay mesas libres. Tu demora estimada es de aprox. ${r.waitMinutes ?? "pocos"} minutos. Te avisamos por este correo cuando tu mesa esté lista.`;
  if (kind === "cancelled") return "Tu reserva fue cancelada. Si fue un error, podés volver a reservar cuando quieras.";
  if (kind === "modified")
    return r.status === "pending"
      ? "Registramos los cambios. Te avisaremos cuando el equipo confirme la nueva reserva."
      : "Registramos los cambios en tu reserva.";
  if (kind === "confirmed" || r.status === "confirmed") return "Tu mesa te está esperando. Estos son los datos de tu reserva:";
  return "Recibimos tu pedido de mesa. En unos 5 minutos te avisamos por correo si quedó confirmada, si quedaste en lista de espera o si no hay lugar.";
}

export function reservationEmailHtml(kind: Kind, r: Reservation) {
  const manage = `${siteUrl}/reserva/gestionar?codigo=${encodeURIComponent(r.code)}`;
  const row = (k: string, v: string) =>
    `<tr><td style="padding:10px 0;color:#8a7f72;font-size:13px;letter-spacing:.08em;text-transform:uppercase">${k}</td><td style="padding:10px 0;text-align:right;color:#1b1714;font-size:15px">${esc(v)}</td></tr>`;
  return `<!doctype html><html><body style="margin:0;background:#f3eee6;font-family:Georgia,'Times New Roman',serif">
  <table width="100%" cellpadding="0" cellspacing="0" style="padding:32px 12px"><tr><td align="center">
  <table width="560" cellpadding="0" cellspacing="0" style="max-width:560px;background:#fbf8f3;border:1px solid #e4dccf">
    <tr><td style="background:#1b1714;padding:36px 40px;text-align:center">
      <img src="${siteUrl}/brand/quincha-mark-blanco.png" width="64" alt="" style="display:block;margin:0 auto 14px;border:0">
      <img src="${siteUrl}/brand/quincha-wordmark-blanco.png" width="220" alt="QUINCHA" style="display:block;margin:0 auto;border:0;color:#f3eee6;font-size:28px;letter-spacing:.3em">
      <img src="${siteUrl}/brand/quincha-tagline-blanco.png" width="150" alt="${esc(restaurant.tagline)}" style="display:block;margin:12px auto 0;border:0;color:#c9a27a;font-size:12px">
    </td></tr>
    <tr><td style="padding:36px 40px 8px">
      <p style="font-size:17px;color:#1b1714;margin:0 0 6px">Hola ${esc(r.name.split(" ")[0])},</p>
      <p style="font-size:15px;line-height:1.6;color:#4a423a;margin:0 0 20px;font-family:Arial,sans-serif">${intro(kind, r)}</p>
      <table width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid #e4dccf;border-bottom:1px solid #e4dccf">
        ${row("Código", r.code)}${row("Fecha", formatLongDate(r.date))}${row("Horario", `${r.time} h`)}${row("Personas", String(r.partySize))}${row("Ubicación", r.seating === "afuera" ? "Afuera (terraza)" : "Adentro del salón")}${row("Titular", r.name)}
      </table>
    </td></tr>
    ${
      kind !== "cancelled"
        ? `<tr><td style="padding:24px 40px 36px;text-align:center">
      <a href="${manage}" style="display:inline-block;background:#b5532e;color:#fff;text-decoration:none;padding:14px 26px;font-family:Arial,sans-serif;font-size:13px;letter-spacing:.14em;text-transform:uppercase">Modificar o cancelar</a>
      <p style="font-family:Arial,sans-serif;font-size:12px;color:#8a7f72;margin:14px 0 0">Necesitarás tu código y este correo.</p>
    </td></tr>`
        : `<tr><td style="padding:24px 40px 36px;text-align:center"><a href="${siteUrl}/#reservas" style="color:#b5532e;font-family:Arial,sans-serif;font-size:14px">Hacer una nueva reserva</a></td></tr>`
    }
    <tr><td style="padding:20px 40px;border-top:1px solid #e4dccf;font-family:Arial,sans-serif;font-size:12px;color:#8a7f72;text-align:center">
      ${[restaurant.address, restaurant.phone, restaurant.instagram ? "@" + restaurant.instagram : null].filter(Boolean).map((x) => esc(String(x))).join(" · ")}
    </td></tr>
  </table></td></tr></table></body></html>`;
}

async function send(to: string, subj: string, html: string) {
  const res = await fetch(process.env.RESEND_API_URL || "https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: process.env.EMAIL_FROM, to: [to], subject: subj, html }),
  });
  if (!res.ok) throw new Error(`Resend ${res.status}: ${await res.text()}`);
}

/** Devuelve true si el correo se envió. Nunca lanza: la reserva ya está guardada. */
export async function sendReservationEmail(kind: Kind, r: Reservation): Promise<boolean> {
  if (!isEmailConfigured()) return false;
  try {
    await send(r.email, subject(kind, r), reservationEmailHtml(kind, r));
    const notify = process.env.RESTAURANT_NOTIFY_EMAIL;
    if (notify && (kind === "created" || kind === "modified" || (kind === "cancelled" && r.cancelledBy === "customer"))) {
      await send(
        notify,
        `[${kind === "created" ? "Nueva" : kind === "modified" ? "Modificada" : "Cancelada"}] ${r.name} · ${r.partySize} pers · ${r.date} ${r.time}`,
        reservationEmailHtml(kind, r),
      ).catch((e) => console.error("[email] aviso al restaurante", e));
    }
    return true;
  } catch (e) {
    console.error("[email] no se pudo enviar", e);
    return false;
  }
}
