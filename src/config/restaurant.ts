// ============================================================================
// DATOS DEL RESTAURANTE
// Completá los campos en `null` con la información oficial de Quincha.
// Mientras un dato esté en null, la web NO lo inventa: muestra "a confirmar"
// y oculta el botón correspondiente (por ejemplo, WhatsApp o "Cómo llegar").
//
// Los HORARIOS DE ATENCIÓN no se cargan acá: se configuran en el panel
// /admin → Disponibilidad, y la web los muestra automáticamente.
// ============================================================================

export const restaurant = {
  name: "Quincha",
  tagline: "Comida & Encuentro",

  /** Usuario de Instagram sin @ */
  instagram: "quincha.pilar" as string | null,

  /** Dirección completa, ej. "Calle 123, Pilar, Buenos Aires" */
  address: "Manuel Luis de Oliden 9351, B1669EPW Del Viso, Provincia de Buenos Aires" as string | null,

  /** Teléfono tal como se muestra, ej. "+54 9 11 1234-5678" */
  phone: null as string | null,

  /** WhatsApp en formato internacional, solo números, ej. "5491112345678" */
  whatsapp: null as string | null,

  /** Correo de contacto público */
  email: null as string | null,

  /**
   * Opcional: URL de "Insertar mapa" de Google Maps (el src del iframe).
   * Si queda en null y hay dirección, se genera automáticamente desde `address`.
   */
  mapsEmbedUrl: null as string | null,
};

export const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");

export function instagramUrl() {
  return restaurant.instagram ? `https://www.instagram.com/${restaurant.instagram}/` : null;
}

export function whatsappUrl(text = "Hola Quincha, quería hacer una consulta.") {
  return restaurant.whatsapp ? `https://wa.me/${restaurant.whatsapp}?text=${encodeURIComponent(text)}` : null;
}

export function phoneUrl() {
  return restaurant.phone ? `tel:${restaurant.phone.replace(/[^\d+]/g, "")}` : null;
}

export function directionsUrl() {
  return restaurant.address
    ? `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(restaurant.address)}`
    : null;
}

export function mapEmbedUrl() {
  if (restaurant.mapsEmbedUrl) return restaurant.mapsEmbedUrl;
  return restaurant.address
    ? `https://www.google.com/maps?q=${encodeURIComponent(restaurant.address)}&output=embed`
    : null;
}
