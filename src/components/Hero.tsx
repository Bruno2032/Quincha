import Image from "next/image";
import { heroPhotoTall, heroPhotoWide } from "@/config/gallery";
import { content } from "@/config/content";
import { Brand, Mark } from "./Logo";
import { Reveal } from "./Reveal";

export function Hero() {
  return (
    <section
      id="inicio"
      data-panel
      aria-label="Inicio"
      className="is-active grain relative isolate flex min-h-[100svh] items-center justify-center overflow-hidden bg-carbon text-hueso"
    >
      {/* Fondo */}
      {heroPhotoWide.src && heroPhotoTall.src ? (
        <div className="absolute inset-0 -z-10 overflow-hidden">
          <Image
            src={heroPhotoWide.src}
            alt={heroPhotoWide.alt}
            fill
            priority
            quality={90}
            sizes="(min-width: 1600px) 100vw, 0vw"
            className="hidden object-cover min-[1600px]:block"
            style={{ objectPosition: heroPhotoWide.position ?? "center" }}
          />
          <Image
            src={heroPhotoTall.src}
            alt={heroPhotoTall.alt}
            fill
            priority
            quality={90}
            sizes="(max-width: 1599px) 100vw, 0vw"
            className="object-cover min-[1600px]:hidden"
            style={{ objectPosition: heroPhotoTall.position ?? "center" }}
          />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(23,19,16,.55)_0%,rgba(23,19,16,.72)_55%,rgba(23,19,16,.92)_100%)]" />
          <div className="absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-carbon/80 to-transparent" />
        </div>
      ) : (
        <div className="absolute inset-0 -z-10 overflow-hidden" aria-hidden>
          <div className="ember absolute -left-[15%] top-[-20%] h-[70vmax] w-[70vmax] rounded-full bg-[radial-gradient(circle,rgba(181,83,46,.55),transparent_62%)] blur-2xl" />
          <Mark className="absolute bottom-[-8vmax] right-[-10vmax] w-[78vmax] text-hueso/[0.025]" />
        </div>
      )}

      <div className="pointer-events-none absolute inset-x-4 bottom-4 top-[80px] border border-hueso/15 md:inset-x-8 md:bottom-8 md:top-[88px]" aria-hidden />

      <div className="relative z-10 mx-auto flex max-w-5xl flex-col items-center px-6 pb-20 pt-20 text-center">
        <Reveal>
          <Mark className="mb-6 w-[clamp(76px,7.5vw,108px)] text-brasa-soft" />
        </Reveal>
        <Reveal as="h1" delay={120} className="w-full">
          <span className="sr-only" tabIndex={-1} data-focus>
            Quincha
          </span>
          <Brand name="wordmark" className="mx-auto block w-[min(84vw,760px)] drop-shadow-[0_6px_30px_rgba(0,0,0,.35)]" />
        </Reveal>
        <Reveal delay={240}>
          <Brand name="tagline" title={content.hero.eyebrow} className="mt-7 w-[min(58vw,290px)] text-hueso/85" />
        </Reveal>
        <Reveal as="p" delay={360} className="display-italic mt-7 max-w-xl text-[clamp(1.2rem,2.4vw,1.8rem)] font-light leading-snug text-hueso/90">
          {content.hero.phrase}
        </Reveal>
        <Reveal delay={480} className="mt-10 flex flex-col items-center gap-4 sm:flex-row">
          <a href="#reservas" className="btn-brasa min-w-[250px] !py-5 text-[13px]">
            Reservar una mesa
            <svg width="18" height="10" viewBox="0 0 18 10" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
              <path d="M0 5h16M12 1l4 4-4 4" />
            </svg>
          </a>
          <a href="#experiencia" className="btn-ghost-light min-w-[250px] !py-5 backdrop-blur-sm">
            Conocer la experiencia
          </a>
        </Reveal>
      </div>
    </section>
  );
}
