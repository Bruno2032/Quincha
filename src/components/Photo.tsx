import Image from "next/image";
import type { Photo as PhotoT } from "@/config/gallery";
import { Mark } from "./Logo";

// Muestra la foto oficial si está cargada; si no, un marco de reserva elegante
// (nunca una imagen genérica presentada como real).
export function Photo({
  photo,
  className = "",
  sizes = "(max-width: 768px) 100vw, 50vw",
  priority = false,
  tone = "dark",
  fit = "cover",
  zoom = true,
}: {
  photo: PhotoT;
  className?: string;
  sizes?: string;
  priority?: boolean;
  tone?: "dark" | "light";
  fit?: "cover" | "contain";
  zoom?: boolean;
}) {
  if (photo.src) {
    return (
      <div className={`photo-in group relative overflow-hidden ${className}`}>
        <Image
          src={photo.src}
          alt={photo.alt}
          fill
          sizes={sizes}
          priority={priority}
          quality={85}
          className={`${fit === "cover" ? "object-cover" : "object-contain"} ${
            zoom ? "transition-transform duration-[1.4s] ease-suave group-hover:scale-[1.06]" : ""
          }`}
          style={{ objectPosition: photo.position ?? "center" }}
        />
        {zoom && (
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-white/0 via-white/15 to-white/0 opacity-0 transition-opacity duration-700 group-hover:opacity-100" />
        )}
      </div>
    );
  }
  const dark = tone === "dark";
  return (
    <div
      role="img"
      aria-label={`${photo.alt} (fotografía oficial pendiente)`}
      className={`relative overflow-hidden ${dark ? "bg-carbon-2 text-hueso/25" : "bg-hueso-2 text-carbon/20"} ${className}`}
    >
      <div
        className="absolute inset-0"
        style={{
          background: dark
            ? "radial-gradient(120% 80% at 20% 0%, rgba(181,83,46,.22), transparent 55%), radial-gradient(90% 70% at 100% 100%, rgba(201,162,122,.14), transparent 60%)"
            : "radial-gradient(120% 80% at 20% 0%, rgba(181,83,46,.10), transparent 55%), radial-gradient(90% 70% at 100% 100%, rgba(142,148,121,.16), transparent 60%)",
        }}
      />
      <div className="absolute inset-3 border border-current opacity-60" />
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center">
        <Mark className="w-12" />
        <span className={`eyebrow ${dark ? "text-hueso/45" : "text-tinta/70"}`}>{photo.category}</span>
        <span className={`font-sans text-[10px] uppercase tracking-[0.24em] ${dark ? "text-hueso/30" : "text-tinta/50"}`}>
          Fotografía oficial
        </span>
      </div>
    </div>
  );
}
