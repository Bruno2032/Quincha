import type { Metadata, Viewport } from "next";
import "@fontsource-variable/fraunces/full.css";
import "@fontsource-variable/fraunces/full-italic.css";
import "@fontsource-variable/manrope/index.css";
import "./globals.css";
import { instagramUrl, restaurant, siteUrl } from "@/config/restaurant";

const description =
  "Reservá tu mesa online en Quincha, Comida & Encuentro, en Del Viso (Pilar). Elegí día, horario y cantidad de personas, y te avisamos por mail.";

const shareImage = "/fotos/nuevas/salon-dia-nuevo.jpg";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: "Quincha · Comida & Encuentro en Del Viso", template: "%s · Quincha" },
  description,
  applicationName: "Quincha",
  keywords: ["Quincha", "restaurante", "reservas", "reservar mesa", "Comida & Encuentro", "Del Viso", "Pilar", "quincha.pilar"],
  alternates: { canonical: "/" },
  icons: { icon: "/favicon.svg", apple: "/favicon.svg" },
  openGraph: {
    type: "website",
    locale: "es_AR",
    url: siteUrl,
    siteName: "Quincha",
    title: "Quincha · Comida & Encuentro en Del Viso",
    description,
    images: [{ url: shareImage, alt: "Salón de Quincha" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Quincha · Comida & Encuentro en Del Viso",
    description,
    images: [shareImage],
  },
  robots: { index: true, follow: true },
  verification: { google: "tJG_MmHloC6uus_KjOiUEJRcp6oVWAG3UBAoqnDJ73I" },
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
