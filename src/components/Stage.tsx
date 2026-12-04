"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { PANEL_EVENT, SECTIONS } from "@/config/sections";

// Navegación por secciones a pantalla completa: solo se ve una a la vez y se
// avanza con botones (menú, puntos, "Siguiente", flechas del teclado).
// Los enlaces "#reservas", "#galeria", etc. de toda la página abren su sección.

const ids = SECTIONS.map((s) => s.id) as string[];

function idFromHref(href: string | null) {
  if (!href) return null;
  const i = href.indexOf("#");
  if (i < 0) return null;
  const id = href.slice(i + 1);
  const path = href.slice(0, i);
  // Solo enlaces a esta misma página
  if (path && !/^(\.?\/?|\.?\/?index\.html|\/)$/.test(path)) return null;
  return ids.includes(id) ? id : null;
}

export function Stage() {
  const [index, setIndex] = useState(0);
  const current = useRef(0);
  const lock = useRef(0);

  const go = useCallback((target: number, push = true) => {
    const next = Math.max(0, Math.min(ids.length - 1, target));
    const prev = current.current;
    document.documentElement.style.setProperty("--enter", next >= prev ? "48px" : "-48px");
    current.current = next;
    setIndex(next);
    const panels = document.querySelectorAll<HTMLElement>("[data-panel]");
    panels.forEach((p) => {
      const on = p.id === ids[next];
      p.classList.toggle("is-active", on);
      p.toggleAttribute("inert", !on);
      p.setAttribute("aria-hidden", on ? "false" : "true");
      if (on) p.scrollTop = 0;
    });
    document.documentElement.dataset.activePanel = ids[next];
    document.documentElement.dataset.tone = SECTIONS[next].tone;
    window.dispatchEvent(new CustomEvent(PANEL_EVENT, { detail: { id: ids[next], index: next } }));
    if (push) {
      try {
        const url = next === 0 ? window.location.pathname + window.location.search : `#${ids[next]}`;
        if (window.location.hash !== `#${ids[next]}`) history.pushState(null, "", url);
      } catch {}
    }
    // Mueve el foco al título de la sección para lectores de pantalla.
    const heading = document.querySelector<HTMLElement>(`#${ids[next]} [data-focus]`);
    heading?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    document.documentElement.classList.add("staged");
    const fromHash = () => {
      const i = ids.indexOf(window.location.hash.slice(1));
      go(i < 0 ? 0 : i, false);
    };
    fromHash();
    window.addEventListener("hashchange", fromHash);
    window.addEventListener("popstate", fromHash);

    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
      const a = (e.target as Element)?.closest?.("a");
      const id = idFromHref(a?.getAttribute("href") ?? null);
      if (!id) return;
      e.preventDefault();
      go(ids.indexOf(id));
    };
    document.addEventListener("click", onClick);

    const onKey = (e: KeyboardEvent) => {
      if (document.querySelector('[role="dialog"]')) return;
      const t = e.target as HTMLElement;
      if (t?.closest?.("input, textarea, select, [contenteditable]")) return;
      const panel = document.querySelector<HTMLElement>("[data-panel].is-active");
      const atBottom = !panel || panel.scrollTop + panel.clientHeight >= panel.scrollHeight - 2;
      const atTop = !panel || panel.scrollTop <= 0;
      const now = Date.now();
      if (now - lock.current < 650) return;
      if (e.key === "PageDown" || (e.key === "ArrowDown" && atBottom)) {
        e.preventDefault();
        lock.current = now;
        go(current.current + 1);
      } else if (e.key === "PageUp" || (e.key === "ArrowUp" && atTop)) {
        e.preventDefault();
        lock.current = now;
        go(current.current - 1);
      } else if (e.key === "Home" && !t?.closest?.("button")) {
        go(0);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("hashchange", fromHash);
      window.removeEventListener("popstate", fromHash);
      document.removeEventListener("click", onClick);
      window.removeEventListener("keydown", onKey);
    };
  }, [go]);

  const tone = SECTIONS[index].tone;
  const dark = tone === "dark";
  const last = index === ids.length - 1;
  const nextLabel = last ? "Volver al inicio" : SECTIONS[index + 1].label;
  const inBooking = ids[index] === "reservas";

  return (
    <>
      {/* Puntos laterales (escritorio) */}
      <nav
        aria-label="Secciones"
        className="fixed right-6 top-1/2 z-40 hidden -translate-y-1/2 flex-col items-end gap-4 lg:flex xl:right-8"
      >
        {SECTIONS.map((s, i) => (
          <button
            key={s.id}
            type="button"
            onClick={() => go(i)}
            aria-label={s.label}
            aria-current={i === index ? "true" : undefined}
            className="group flex items-center gap-3"
          >
            <span
              className={`pointer-events-none whitespace-nowrap font-sans text-[10px] font-semibold uppercase tracking-[0.2em] translate-x-2 opacity-0 transition-all duration-500 group-hover:translate-x-0 group-hover:opacity-100 ${dark ? "text-hueso/80" : "text-carbon/70"}`}
            >
              {s.label}
            </span>
            <span
              className={`block h-[7px] rounded-full transition-all duration-500 ease-suave ${
                i === index ? "w-7 bg-brasa" : `w-[7px] ${dark ? "bg-hueso/35 group-hover:bg-hueso" : "bg-carbon/25 group-hover:bg-carbon"}`
              }`}
            />
          </button>
        ))}
      </nav>

      {/* Siguiente (escritorio) */}
      <div className={`fixed bottom-7 left-1/2 z-40 hidden -translate-x-1/2 items-center gap-3 transition-opacity duration-500 ${last ? "pointer-events-none !opacity-0" : "md:flex"}`}>
        {index > 0 && (
          <button
            type="button"
            onClick={() => go(index - 1)}
            aria-label={`Anterior: ${SECTIONS[index - 1].label}`}
            className={`flex h-12 w-12 items-center justify-center border backdrop-blur transition ${
              dark ? "border-hueso/25 bg-carbon/30 text-hueso hover:border-hueso" : "border-carbon/15 bg-hueso/60 text-carbon hover:border-carbon"
            }`}
          >
            <Arrow up />
          </button>
        )}
        <button
          type="button"
          onClick={() => go(last ? 0 : index + 1)}
          className={`group flex h-12 items-center gap-4 border px-5 font-sans text-[11px] font-bold uppercase tracking-[0.2em] backdrop-blur transition ${
            dark ? "border-hueso/25 bg-carbon/30 text-hueso hover:border-hueso hover:bg-hueso hover:text-carbon" : "border-carbon/15 bg-hueso/60 text-carbon hover:border-carbon hover:bg-carbon hover:text-hueso"
          }`}
          data-testid="siguiente"
        >
          <span className="font-semibold opacity-60">{last ? "" : "Siguiente"}</span>
          {nextLabel}
          <span className="transition-transform duration-500 group-hover:translate-y-0.5">
            <Arrow up={last} />
          </span>
        </button>
      </div>

      {/* Barra inferior (celulares) */}
      <div
        className={`fixed inset-x-0 bottom-0 z-40 flex items-stretch gap-2 border-t px-3 pt-3 transition-colors duration-500 md:hidden ${
          dark ? "border-hueso/10 bg-carbon/95" : "border-carbon/10 bg-hueso/95"
        } backdrop-blur-md`}
        style={{ paddingBottom: "max(12px, env(safe-area-inset-bottom))" }}
      >
        <button
          type="button"
          onClick={() => go(index - 1)}
          disabled={index === 0}
          aria-label="Sección anterior"
          className={`flex w-12 items-center justify-center border backdrop-blur transition disabled:opacity-30 ${
            dark ? "border-hueso/25 bg-carbon/50 text-hueso" : "border-carbon/15 bg-hueso/80 text-carbon"
          }`}
        >
          <Arrow up />
        </button>
        {inBooking ? (
          <div className={`flex flex-1 items-center justify-center gap-2 border backdrop-blur ${dark ? "border-hueso/25 bg-carbon/50" : "border-carbon/15 bg-hueso/80"}`}>
            {SECTIONS.map((s, i) => (
              <span key={s.id} className={`h-[6px] rounded-full transition-all ${i === index ? "w-6 bg-brasa" : "w-[6px] bg-carbon/25"}`} />
            ))}
          </div>
        ) : (
          <a href="#reservas" className="btn-brasa flex-1 !px-3 !py-4 shadow-[0_18px_40px_-12px_rgba(23,19,16,.55)]">
            Reservar ahora
          </a>
        )}
        <button
          type="button"
          onClick={() => go(last ? 0 : index + 1)}
          aria-label={`Siguiente: ${nextLabel}`}
          className={`flex w-12 items-center justify-center border backdrop-blur transition ${
            dark ? "border-hueso/25 bg-carbon/50 text-hueso" : "border-carbon/15 bg-hueso/80 text-carbon"
          }`}
        >
          <Arrow up={last} />
        </button>
      </div>
    </>
  );
}

function Arrow({ up = false }: { up?: boolean }) {
  return (
    <svg width="12" height="16" viewBox="0 0 12 16" fill="none" stroke="currentColor" strokeWidth="1.5" className={up ? "rotate-180" : ""} aria-hidden>
      <path d="M6 0v14M1 9l5 5 5-5" />
    </svg>
  );
}
