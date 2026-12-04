import type { Metadata, Viewport } from "next";
import "@fontsource-variable/fraunces/full.css";
import "@fontsource-variable/fraunces/full-italic.css";
import "@fontsource-variable/manrope/index.css";
import "./globals.css";
import { instagramUrl, restaurant, siteUrl } from "@/config/restaurant";

const description =
  "Quincha · Comida & Encuentro. Reservá tu mesa online en segundos: elegí día, horario y cantidad de personas, y recibí tu confirmación.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: "Quincha · Comida & Encuentro | Reservá tu mesa", template: "%s · Quincha" },
  description,
  applicationName: "Quincha",
  keywords: ["Quincha", "restaurante", "reservas", "reservar mesa", "Comida & Encuentro", "quincha.pilar"],
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    locale: "es_AR",
    url: siteUrl,
    siteName: "Quincha",
    title: "Quincha · Comida & Encuentro",
    description,
  },
  twitter: { card: "summary_large_image", title: "Quincha · Comida & Encuentro", description },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: "#171310",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  // Datos estructurados: solo incluye información confirmada.
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Restaurant",
    name: restaurant.name,
    slogan: restaurant.tagline,
    url: siteUrl,
    acceptsReservations: `${siteUrl}/#reservas`,
    ...(restaurant.address ? { address: restaurant.address } : {}),
    ...(restaurant.phone ? { telephone: restaurant.phone } : {}),
    ...(instagramUrl() ? { sameAs: [instagramUrl()] } : {}),
  };
  return (
    <html lang="es-AR">
      <body className="font-sans">
        <a href="#reservas" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:bg-brasa focus:px-4 focus:py-2 focus:text-white">
          Ir a reservas
        </a>
        {children}
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      </body>
    </html>
  );
}
