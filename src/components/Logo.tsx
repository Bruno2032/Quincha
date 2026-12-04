// Identidad oficial de Quincha: isotipo (casa + árbol), logotipo y eslogan.
// Los archivos vectoriales están en /public/brand/. Se dibujan como máscara,
// así toman el color del texto (`text-...`) y se ven nítidos en cualquier tamaño.

const BASE = process.env.NEXT_PUBLIC_ASSET_BASE ?? "";

const BRAND = {
  mark: { w: 188, h: 149 },
  wordmark: { w: 766, h: 136 },
  tagline: { w: 442, h: 39 },
} as const;

export function Brand({
  name,
  className = "",
  title,
  style,
}: {
  name: keyof typeof BRAND;
  className?: string;
  title?: string;
  style?: React.CSSProperties;
}) {
  const { w, h } = BRAND[name];
  const mask = `url(${BASE}/brand/quincha-${name}.svg) center / contain no-repeat`;
  return (
    <span
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      className={`inline-block shrink-0 bg-current ${className}`}
      style={{ aspectRatio: `${w} / ${h}`, WebkitMask: mask, mask, ...style }}
    />
  );
}

/** Isotipo (casa + árbol). El ancho se define con className, ej. "w-10". */
export function Mark({ className = "" }: { className?: string; animated?: boolean }) {
  return <Brand name="mark" className={className} />;
}

export function Logo({ light = false, compact = false }: { light?: boolean; compact?: boolean }) {
  return (
    <span className={`flex items-center gap-3 ${light ? "text-hueso" : "text-carbon"}`} aria-label="Quincha" role="img">
      <Brand name="mark" className="w-9" />
      <span className="flex flex-col items-start gap-[5px]">
        <Brand name="wordmark" className="w-[104px]" />
        {!compact && <Brand name="tagline" className={`w-[96px] ${light ? "opacity-70" : "opacity-80"}`} />}
      </span>
    </span>
  );
}
