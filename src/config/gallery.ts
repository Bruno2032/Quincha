// ============================================================================
// GALERÍA Y FOTOGRAFÍAS
// Subí las fotos oficiales a /public/fotos/ y completá `src` con su ruta,
// por ejemplo: src: "/fotos/terraza.jpg".
// Mientras `src` sea null se muestra un marco elegante con el texto
// "Fotografía oficial" — nunca una imagen ajena presentada como de Quincha.
// Recomendado: JPG/WebP vertical (3:4) de hasta 2000 px; Next.js las optimiza.
// ============================================================================

export type Photo = {
  src: string | null;
  alt: string;
  category: "Platos" | "Postres" | "Bebidas" | "Salón" | "Detalles" | "Ambiente" | "Experiencias" | "Terraza";
  /** Qué parte de la foto priorizar al recortarla, ej. "center 35%" */
  position?: string;
};

export const heroPhoto: Photo = {
  src: "/fotos/salon-noche-hero.jpg",
  alt: "Salón de Quincha de noche, con su gran lámpara de fibras y mesas de madera",
  category: "Salón",
  position: "center 30%",
};

export const experiencePhotos: [Photo, Photo] = [
  { src: "/fotos/plato-milanesa.jpg", alt: "Milanesa con huevo frito, jamón crudo y papas fritas", category: "Platos" },
  { src: "/fotos/plato-bowl.jpg", alt: "Bowl de quinoa con brotes, frutos secos y flores comestibles", category: "Platos" },
];

// Fotos disponibles sin usar por ahora: /fotos/salon-dia.jpg, /fotos/terraza.jpg, /fotos/salon-sillones.jpg
export const gallery: Photo[] = [
  { src: "/fotos/salon-noche.jpg", alt: "El salón de noche", category: "Salón", position: "center 40%" },
  { src: "/fotos/plato-milanesa.jpg", alt: "Milanesa de la casa", category: "Platos" },
  { src: "/fotos/barra.jpg", alt: "La barra", category: "Bebidas" },
  { src: "/fotos/tartar-salmon.jpg", alt: "Tartar de salmón", category: "Platos" },
  { src: "/fotos/plato-bowl.jpg", alt: "Bowl de quinoa y brotes", category: "Platos" },
  { src: "/fotos/entrada-crocantes.jpg", alt: "Bocados crocantes para empezar", category: "Platos" },
  { src: "/fotos/postre-flan.jpg", alt: "Flan casero con dulce de leche y crema", category: "Postres" },
];
