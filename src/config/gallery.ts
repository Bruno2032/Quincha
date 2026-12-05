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

// Inicio: en pantallas grandes (1600 px o más) se usa la foto horizontal;
// en celulares, tablets y notebooks, la vertical. Se ven completas, sin estirar.
export const heroPhotoWide: Photo = {
  src: "/fotos/nuevas/salon-dia-nuevo.jpg",
  alt: "Salón de Quincha con mesas de madera, lámparas de fibra y ventanales",
  category: "Salón",
  position: "center 50%",
};

export const heroPhotoTall: Photo = {
  src: "/fotos/nuevas/salon-noche-nuevo.jpg",
  alt: "Salón de Quincha de noche, con su gran lámpara de fibras y mesas de madera",
  category: "Salón",
  position: "center 35%",
};

// "Lo importante pasa alrededor de la mesa": platos que no se repiten en el resto del sitio.
export const experiencePhotos: [Photo, Photo] = [
  { src: "/fotos/nuevas/pasta-camarones.jpg", alt: "Pasta negra con camarones en salsa cremosa", category: "Platos" },
  { src: "/fotos/nuevas/empanadas.jpg", alt: "Dos empanadas fritas con salsa criolla", category: "Platos" },
];

// Galería: cada plato aparece una sola vez en todo el sitio.
export const gallery: Photo[] = [
  { src: "/fotos/nuevas/bife-limon.jpg", alt: "Bife a la parrilla con limón asado y romero", category: "Platos" },
  { src: "/fotos/nuevas/arroz-salteado.jpg", alt: "Arroz salteado con vegetales de estación", category: "Platos" },
  { src: "/fotos/nuevas/calamar-salsa.jpg", alt: "Calamares en salsa de tomate", category: "Platos" },
  { src: "/fotos/nuevas/galeria-empanadas-rebozadas.jpg", alt: "Dos empanadas fritas con salsa criolla", category: "Platos" },
  { src: "/fotos/nuevas/galeria-tartar-v2.jpg", alt: "Tartar de salmón con huevas y flores comestibles", category: "Platos" },
  { src: "/fotos/nuevas/galeria-sushi.jpg", alt: "Nigiri de salmón con crocante dorado y salsa de soja", category: "Platos" },
  { src: "/fotos/nuevas/galeria-milanesa.jpg", alt: "Milanesa con huevo frito, jamón crudo y papas fritas", category: "Platos" },
  { src: "/fotos/nuevas/galeria-bowl.jpg", alt: "Bowl de quinoa con brotes, frutos secos y flores comestibles", category: "Platos" },
  { src: "/fotos/nuevas/galeria-entrada.jpg", alt: "Bocados crocantes para empezar", category: "Platos" },
  { src: "/fotos/nuevas/galeria-flan-v2.jpg", alt: "Flan casero con dulce de leche y crema", category: "Postres" },
  { src: "/fotos/nuevas/galeria-barra-v2.jpg", alt: "La barra de Quincha, con banquetas y botellas a la vista", category: "Bebidas" },
  { src: "/fotos/nuevas/galeria-salon-noche.jpg", alt: "El salón de noche", category: "Salón", position: "center 40%" },
];
