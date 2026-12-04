import { Navbar } from "@/components/Navbar";
import { Hero } from "@/components/Hero";
import { Experience } from "@/components/Experience";
import { Gallery } from "@/components/Gallery";
import { Menu } from "@/components/Menu";
import { BookingSection, Location } from "@/components/Sections";
import { Stage } from "@/components/Stage";
import { isDbConfigured } from "@/lib/db";
import { getOpeningHours, type OpeningHour } from "@/lib/reservations";

// Los horarios salen de la base de datos (se editan en el panel).
export const revalidate = 300;

async function loadHours(): Promise<OpeningHour[] | null> {
  if (!isDbConfigured()) return null;
  try {
    return await getOpeningHours();
  } catch (e) {
    console.error("[home] no se pudieron cargar los horarios", e);
    return null;
  }
}

export default async function Home() {
  const hours = await loadHours();
  return (
    <>
      {/* Activa el modo "secciones a pantalla completa" antes de pintar, para evitar saltos. */}
      <script dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.add('staged')" }} />
      <Navbar />
      <main>
        <Hero />
        <Experience />
        <Menu />
        <Gallery />
        <BookingSection />
        <Location hours={hours} />
      </main>
      <Stage />
    </>
  );
}
