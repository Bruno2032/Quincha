// Secciones de la portada. Cada una ocupa la pantalla completa y se avanza
// con botones (menú, puntos laterales, "Siguiente" o teclado), no con el scroll.
export const SECTIONS = [
  { id: "inicio", label: "Inicio", tone: "dark" },
  { id: "experiencia", label: "Nuestra experiencia", tone: "light" },
  { id: "carta", label: "Carta", tone: "dark" },
  { id: "galeria", label: "Galería", tone: "dark" },
  { id: "reservas", label: "Reservas", tone: "light" },
  { id: "ubicacion", label: "Ubicación", tone: "light" },
] as const;

export type SectionId = (typeof SECTIONS)[number]["id"];
export const PANEL_EVENT = "quincha:panel";
