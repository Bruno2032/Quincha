import type { MetadataRoute } from "next";
import { siteUrl } from "@/config/restaurant";

// Dirección pública de producción (evita localhost si la variable no está cargada).
const PRODUCTION_URL = "https://quincha-web.vercel.app";
const base = siteUrl.includes("localhost") ? PRODUCTION_URL : siteUrl;

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/admin", "/api", "/reserva/gestionar"] }],
    sitemap: `${base}/sitemap.xml`,
  };
}
