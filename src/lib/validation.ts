import { z } from "zod";
import { isValidDate, TIME_RE } from "./time";

// Esquemas compartidos entre el navegador y el servidor.

const phone = z
  .string()
  .trim()
  .min(1, "Ingresá tu teléfono")
  .regex(/^[+()\-\s\d]+$/, "Usá solo números, espacios, + o guiones")
  .refine((v) => {
    const n = v.replace(/\D/g, "").length;
    return n >= 8 && n <= 15;
  }, "El teléfono debe tener entre 8 y 15 dígitos");

export const customerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(3, "Ingresá nombre y apellido")
    .max(80, "Máximo 80 caracteres")
    .refine((v) => v.split(/\s+/).filter(Boolean).length >= 2, "Ingresá nombre y apellido"),
  phone,
  email: z.string().trim().toLowerCase().min(1, "Ingresá tu correo").email("Correo electrónico inválido").max(120),
  comments: z
    .string()
    .trim()
    .max(500, "Máximo 500 caracteres")
    .optional()
    .transform((v) => (v ? v : undefined)),
});

export const slotSchema = z.object({
  date: z.string().refine(isValidDate, "Fecha inválida"),
  time: z.string().regex(TIME_RE, "Horario inválido"),
  partySize: z.coerce.number().int("Cantidad inválida").min(1, "Mínimo 1 persona").max(100),
});

export const SEATINGS = ["adentro", "afuera"] as const;
export type Seating = (typeof SEATINGS)[number];

export const reservationSchema = customerSchema.merge(slotSchema).extend({
  // Dónde quiere sentarse: adentro del salón o afuera (terraza).
  seating: z.enum(SEATINGS, { message: "Elegí si querés comer adentro o afuera" }),
  // Campo trampa anti-bots: debe llegar vacío.
  website: z.string().max(0).optional(),
});

export type ReservationInput = z.infer<typeof reservationSchema>;

export const manageSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("lookup"), code: z.string().trim().toUpperCase().min(4).max(20), email: z.string().trim().toLowerCase().email() }),
  z.object({ action: z.literal("cancel"), code: z.string().trim().toUpperCase().min(4).max(20), email: z.string().trim().toLowerCase().email() }),
  z.object({
    action: z.literal("modify"),
    code: z.string().trim().toUpperCase().min(4).max(20),
    email: z.string().trim().toLowerCase().email(),
    date: slotSchema.shape.date,
    time: slotSchema.shape.time,
    partySize: slotSchema.shape.partySize,
  }),
]);

export function firstError(err: z.ZodError) {
  const i = err.issues[0];
  return { field: String(i?.path?.[0] ?? ""), message: i?.message ?? "Datos inválidos" };
}

export function fieldErrors(err: z.ZodError) {
  const out: Record<string, string> = {};
  for (const i of err.issues) {
    const k = String(i.path[0] ?? "_");
    if (!out[k]) out[k] = i.message;
  }
  return out;
}
