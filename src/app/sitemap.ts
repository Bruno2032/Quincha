import type { MetadataRoute } from "next";
import { siteUrl } from "@/config/restaurant";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: `${siteUrl}/`, changeFrequency: "weekly", priority: 1 },
    { url: `${siteUrl}/reserva/gestionar`, changeFrequency: "yearly", priority: 0.3 },
  ];
}
