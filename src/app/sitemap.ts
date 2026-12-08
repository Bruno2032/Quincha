import type { MetadataRoute } from "next";
import { siteUrl } from "@/config/restaurant";

// Dirección pública de producción. Si NEXT_PUBLIC_SITE_URL no está cargada
// (o apunta a localhost), usamos esta para que el sitemap nunca tenga localhost.
const PRODUCTION_URL = "https://quincha-web.vercel.app";
const base = siteUrl.includes("localhost") ? PRODUCTION_URL : siteUrl;

// Solo páginas públicas. Quedan afuera /admin, /api y /reserva/gestionar.
export default function sitemap(): MetadataRoute.Sitemap {
  return [{ url: `${base}/`, changeFrequency: "weekly", priority: 1 }];
}
