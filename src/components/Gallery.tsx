"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { gallery } from "@/config/gallery";
import { content } from "@/config/content";
import { Photo } from "./Photo";
import { Reveal } from "./Reveal";

export function Gallery() {
  const [open, setOpen] = useState<number | null>(null);
  const [pos, setPos] = useState({ start: true, end: false, i: 0 });
  const track = useRef<HTMLDivElement>(null);
  const touch = useRef<number | null>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);
  const lastFocus = useRef<HTMLElement | null>(null);

  const go = useCallback((d: number) => setOpen((i) => (i === null ? i : (i + d + gallery.length) % gallery.length)), []);
  const close = useCallback(() => {
    setOpen(null);
    lastFocus.current?.focus();
  }, []);

  // Carrusel horizontal con botones
  const update = useCallback(() => {
    const el = track.current;
    if (!el) return;
    const card = el.querySelector<HTMLElement>("[data-card]");
    const w = card ? card.offsetWidth + 16 : 1;
    setPos({ start: el.scrollLeft < 8, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 8, i: Math.round(el.scrollLeft / w) });
  }, []);
  const slide = (dir: number) => {
    const el = track.current;
    const card = el?.querySelector<HTMLElement>("[data-card]");
    if (!el || !card) return;
    el.scrollBy({ left: dir * (card.offsetWidth + 16), behavior: "smooth" });
  };
  useEffect(() => {
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, [update]);

  useEffect(() => {
    if (open === null) return;
    closeBtn.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, go, close]);

  const Btn = ({ dir }: { dir: -1 | 1 }) => (
    <button
      type="button"
      onClick={() => slide(dir)}
      disabled={dir < 0 ? pos.start : pos.end}
      aria-label={dir < 0 ? "Fotos anteriores" : "Más fotos"}
      className="flex h-12 w-12 items-center justify-center border border-hueso/25 text-hueso transition hover:border-hueso hover:bg-hueso hover:text-carbon disabled:opacity-25 disabled:hover:bg-transparent disabled:hover:text-hueso"
    >
      <svg width="18" height="10" viewBox="0 0 18 10" fill="none" stroke="currentColor" strokeWidth="1.5" className={dir < 0 ? "rotate-180" : ""} aria-hidden>
        <path d="M0 5h16M12 1l4 4-4 4" />
      </svg>
    </button>
  );

  return (
    <section id="galeria" data-panel aria-label="Galería" className="grain relative bg-carbon text-hueso">
      <div className="relative z-10 mx-auto flex min-h-[100svh] max-w-[1400px] flex-col justify-center px-5 pb-32 pt-28 md:px-10 md:pb-28 lg:pr-28">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <Reveal>
              <p className="eyebrow flex items-center gap-4 text-brasa-soft">
                <span className="h-px w-10 bg-brasa-soft" />
                {content.gallery.eyebrow}
              </p>
            </Reveal>
            <Reveal delay={90}>
              <h2 className="display mt-6 max-w-2xl text-[clamp(2.4rem,min(5vw,7vh),4.6rem)] font-light leading-[0.98] outline-none" tabIndex={-1} data-focus>
                {content.gallery.title}
              </h2>
            </Reveal>
          </div>
          <Reveal delay={180} className="flex items-center gap-3">
            <span className="mr-2 font-sans text-xs tabular-nums tracking-[0.2em] text-hueso/50">
              {String(Math.min(pos.i + 1, gallery.length)).padStart(2, "0")} / {String(gallery.length).padStart(2, "0")}
            </span>
            <Btn dir={-1} />
            <Btn dir={1} />
          </Reveal>
        </div>

        <Reveal delay={260} className="-mx-5 mt-10 md:-mx-10 lg:mr-0">
          <div
            ref={track}
            onScroll={update}
            className="no-scrollbar flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth px-5 md:px-10"
          >
            {gallery.map((p, i) => (
              <button
                key={i}
                data-card
                type="button"
                onClick={(e) => {
                  lastFocus.current = e.currentTarget;
                  setOpen(i);
                }}
                className="group relative h-[min(56vh,540px)] min-h-[300px] shrink-0 snap-start overflow-hidden text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brasa"
                style={{ aspectRatio: "3 / 4" }}
                aria-label={`Ver ${p.alt} en pantalla completa`}
              >
                <div className="h-full w-full transition-transform duration-[1.4s] ease-suave group-hover:scale-[1.06]">
                  <Photo photo={p} zoom={false} className="h-full w-full" sizes="(max-width: 768px) 75vw, 30vw" />
                </div>
                <div className="absolute inset-0 bg-gradient-to-t from-carbon/85 via-carbon/0 to-transparent opacity-70 transition-opacity duration-700 group-hover:opacity-100" />
                <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-5">
                  <span className="display-italic text-lg leading-tight">{p.alt}</span>
                  <span className="eyebrow shrink-0 !text-[10px] text-hueso/70">{p.category}</span>
                </div>
              </button>
            ))}
            <a
              href="#reservas"
              data-card
              className="group relative flex h-[min(56vh,540px)] min-h-[300px] shrink-0 snap-start flex-col items-center justify-center gap-6 border border-hueso/15 p-8 text-center transition hover:border-brasa"
              style={{ aspectRatio: "3 / 4" }}
            >
              <span className="display text-3xl font-light">{content.cta.afterGallery.title}</span>
              <span className="font-sans text-sm text-hueso/60">{content.cta.afterGallery.text}</span>
              <span className="btn-brasa">Reservar una mesa</span>
            </a>
          </div>
        </Reveal>
      </div>

      {open !== null &&
        createPortal(
        <div
          role="dialog"
          aria-modal="true"
          aria-label={gallery[open].alt}
          className="fade-in fixed inset-0 z-[80] flex items-center justify-center bg-carbon/95 backdrop-blur-sm"
          onClick={close}
          onTouchStart={(e) => (touch.current = e.touches[0].clientX)}
          onTouchEnd={(e) => {
            if (touch.current === null) return;
            const dx = e.changedTouches[0].clientX - touch.current;
            if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
            touch.current = null;
          }}
        >
          <div className="relative h-[80vh] w-[92vw] max-w-6xl" onClick={(e) => e.stopPropagation()} key={open}>
            <Photo photo={gallery[open]} fit="contain" className="fade-in h-full w-full !bg-transparent" sizes="92vw" />
          </div>
          <div className="absolute inset-x-0 bottom-5 flex items-center justify-center gap-6 font-sans text-xs tracking-[0.2em] text-hueso/60">
            <span>
              {String(open + 1).padStart(2, "0")} / {String(gallery.length).padStart(2, "0")}
            </span>
            <span className="display-italic text-base normal-case tracking-normal text-hueso">{gallery[open].alt}</span>
          </div>
          <button
            ref={closeBtn}
            onClick={close}
            className="absolute right-4 top-4 flex h-12 w-12 items-center justify-center text-hueso/80 hover:text-hueso"
            aria-label="Cerrar"
          >
            <svg width="22" height="22" viewBox="0 0 22 22" stroke="currentColor" strokeWidth="1.5" aria-hidden>
              <path d="M2 2l18 18M20 2L2 20" />
            </svg>
          </button>
          {(["prev", "next"] as const).map((dir) => (
            <button
              key={dir}
              onClick={(e) => {
                e.stopPropagation();
                go(dir === "next" ? 1 : -1);
              }}
              className={`absolute top-1/2 hidden h-14 w-14 -translate-y-1/2 items-center justify-center border border-hueso/20 text-hueso/80 transition hover:border-hueso hover:text-hueso md:flex ${
                dir === "next" ? "right-6" : "left-6"
              }`}
              aria-label={dir === "next" ? "Imagen siguiente" : "Imagen anterior"}
            >
              <svg width="18" height="10" viewBox="0 0 18 10" fill="none" stroke="currentColor" strokeWidth="1.5" className={dir === "prev" ? "rotate-180" : ""} aria-hidden>
                <path d="M0 5h16M12 1l4 4-4 4" />
              </svg>
            </button>
          ))}
        </div>,
          document.body,
        )}
    </section>
  );
}
