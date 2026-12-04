"use client";
import { useEffect, useState } from "react";
import { PANEL_EVENT, SECTIONS } from "@/config/sections";
import { Logo } from "./Logo";

const LINKS = SECTIONS.map((s) => ({ href: `#${s.id}`, label: s.label, id: s.id }));

export function Navbar() {
  const [active, setActive] = useState<string>("inicio");
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const on = (e: Event) => setActive((e as CustomEvent<{ id: string }>).detail.id);
    window.addEventListener(PANEL_EVENT, on);
    return () => window.removeEventListener(PANEL_EVENT, on);
  }, []);
  const scrolled = SECTIONS.find((x) => x.id === active)?.tone === "light";

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const solid = scrolled && !open;

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-all duration-700 ease-suave ${
        solid ? "border-b border-carbon/10 bg-hueso/80 backdrop-blur-xl" : "border-b border-transparent bg-gradient-to-b from-carbon/50 to-transparent"
      }`}
    >
      <nav className="mx-auto flex h-[72px] max-w-[1400px] items-center justify-between px-5 md:px-10" aria-label="Principal">
        <a href="#inicio" className="relative z-[60]" aria-label="Quincha, ir al inicio" onClick={() => setOpen(false)}>
          <Logo light={!solid} />
        </a>

        <ul className="hidden items-center gap-9 lg:flex">
          {LINKS.map((l) => (
            <li key={l.href}>
              <a
                href={l.href}
                aria-current={active === l.id ? "page" : undefined}
                className={`group relative font-sans text-[12px] font-semibold uppercase tracking-[0.18em] transition-colors ${
                  solid
                    ? active === l.id ? "text-carbon" : "text-carbon/65 hover:text-carbon"
                    : active === l.id ? "text-hueso" : "text-hueso/70 hover:text-hueso"
                }`}
              >
                {l.label}
                <span
                  className={`absolute -bottom-1.5 left-0 h-px w-full origin-left bg-brasa transition-transform duration-500 ease-suave group-hover:scale-x-100 ${
                    active === l.id ? "scale-x-100" : "scale-x-0"
                  }`}
                />
              </a>
            </li>
          ))}
        </ul>

        <div className="flex items-center gap-3">
          <a href="#reservas" className="btn-brasa hidden !px-5 !py-3 sm:inline-flex" onClick={() => setOpen(false)}>
            Reservar
          </a>
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className={`relative z-[60] flex h-11 w-11 items-center justify-center lg:hidden ${solid ? "text-carbon" : "text-hueso"}`}
            aria-expanded={open}
            aria-controls="menu-movil"
            aria-label={open ? "Cerrar menú" : "Abrir menú"}
          >
            <span className="relative block h-3 w-6">
              <span className={`absolute left-0 top-0 h-px w-6 bg-current transition-transform duration-500 ${open ? "translate-y-1.5 rotate-45" : ""}`} />
              <span className={`absolute bottom-0 left-0 h-px w-6 bg-current transition-transform duration-500 ${open ? "-translate-y-1.5 -rotate-45" : ""}`} />
            </span>
          </button>
        </div>
      </nav>

      <div
        id="menu-movil"
        className={`fixed inset-0 z-50 flex flex-col bg-carbon px-6 pb-10 pt-28 text-hueso transition-all duration-700 ease-suave lg:hidden ${
          open ? "visible opacity-100" : "invisible opacity-0"
        }`}
      >
        <ul className="flex flex-1 flex-col gap-2">
          {LINKS.map((l, i) => (
            <li
              key={l.href}
              className={`transition-all duration-700 ease-suave ${open ? "translate-y-0 opacity-100" : "translate-y-6 opacity-0"}`}
              style={{ transitionDelay: open ? `${120 + i * 60}ms` : "0ms" }}
            >
              <a href={l.href} onClick={() => setOpen(false)} className="display flex items-baseline gap-4 py-2 text-[2.4rem] leading-tight">
                <span className="font-sans text-[11px] tracking-[0.2em] text-brasa-soft">0{i + 1}</span>
                {l.label}
              </a>
            </li>
          ))}
        </ul>
        <a href="#reservas" onClick={() => setOpen(false)} className="btn-brasa w-full">
          Reservar una mesa
        </a>
      </div>
    </header>
  );
}
