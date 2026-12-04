"use client";
import { useRef, useState } from "react";
import { formatPrice, menu, menuPdf } from "@/config/menu";
import { Reveal } from "./Reveal";

// Carta interactiva: se elige una categoría con los botones y se ven sus platos.
export function Menu() {
  const [tab, setTab] = useState(menu[0].id);
  const list = useRef<HTMLDivElement>(null);
  const current = menu.find((m) => m.id === tab) ?? menu[0];
  const base = process.env.NEXT_PUBLIC_ASSET_BASE ?? "";

  const choose = (id: string) => {
    setTab(id);
    list.current?.scrollTo({ top: 0 });
  };

  return (
    <section id="carta" data-panel aria-label="Carta" className="grain relative bg-carbon-2 text-hueso">
      <div className="relative z-10 mx-auto flex min-h-[100svh] max-w-[1400px] flex-col justify-center px-5 pb-32 pt-24 md:px-10 md:pb-24 lg:pr-28">
        <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
          <div>
            <Reveal>
              <p className="eyebrow flex items-center gap-4 text-brasa-soft">
                <span className="h-px w-10 bg-brasa-soft" />
                La carta
              </p>
            </Reveal>
            <Reveal delay={90}>
              <h2 className="display mt-5 text-[clamp(2.3rem,min(4.6vw,6.6vh),4.2rem)] font-light leading-[0.98] outline-none" tabIndex={-1} data-focus>
                Para cada <em className="display-italic text-brasa-soft">momento del día.</em>
              </h2>
            </Reveal>
          </div>
          <Reveal delay={160} className={process.env.NEXT_PUBLIC_HIDE_MENU_PDF ? "hidden" : ""}>
            <a href={`${base}${menuPdf}`} target="_blank" rel="noopener noreferrer" className="btn-ghost-light !px-5 !py-3.5">
              Ver carta en PDF
              <svg width="12" height="14" viewBox="0 0 12 14" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden>
                <path d="M6 0v10M1.5 6 6 10.5 10.5 6M0 13h12" />
              </svg>
            </a>
          </Reveal>
        </div>

        {/* Categorías */}
        <Reveal delay={220} className="-mx-5 mt-7 md:mx-0">
          <div role="tablist" aria-label="Categorías de la carta" className="no-scrollbar flex gap-2 overflow-x-auto px-5 md:flex-wrap md:px-0">
            {menu.map((m) => (
              <button
                key={m.id}
                role="tab"
                type="button"
                aria-selected={tab === m.id}
                aria-controls="carta-lista"
                onClick={() => choose(m.id)}
                className={`shrink-0 border px-4 py-2.5 font-sans text-[11px] font-semibold uppercase tracking-[0.14em] transition-all duration-300 ${
                  tab === m.id ? "border-brasa bg-brasa text-white" : "border-hueso/20 text-hueso/75 hover:border-hueso/60 hover:text-hueso"
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </Reveal>

        {/* Platos */}
        <Reveal delay={300} className="mt-6">
          <div
            id="carta-lista"
            role="tabpanel"
            ref={list}
            key={current.id}
            className="step-in max-h-[min(52vh,560px)] overflow-y-auto border-t border-hueso/10 pr-2 [scrollbar-color:rgba(242,236,226,.25)_transparent] [scrollbar-width:thin] max-md:max-h-none max-md:overflow-visible"
          >
            {current.intro && <p className="display-italic mt-5 max-w-2xl text-lg text-hueso/75">{current.intro}</p>}
            {current.groups.map((g, gi) => (
              <div key={gi} className="pt-6">
                {g.title && <h3 className="eyebrow mb-1 text-brasa-soft">{g.title}</h3>}
                <ul className="grid gap-x-12 md:grid-cols-2">
                  {g.items.map((it, i) => (
                    <li key={i} className="border-b border-hueso/[0.08] py-4">
                      <div className="flex items-baseline gap-3">
                        <span className="font-sans text-[15px] font-semibold tracking-wide">{it.name}</span>
                        <span className="mb-1 flex-1 border-b border-dotted border-hueso/20" aria-hidden />
                        {it.price !== null && <span className="font-sans text-[15px] tabular-nums text-tostado">{formatPrice(it.price)}</span>}
                      </div>
                      {it.desc && <p className="mt-1 font-sans text-[13.5px] leading-relaxed text-hueso/55">{it.desc}</p>}
                      {it.includes && (
                        <p className="mt-1.5 font-sans text-[12.5px] leading-relaxed text-hueso/45">
                          <span className="font-semibold text-hueso/60">Incluye: </span>
                          {it.includes.join(" · ")}
                        </p>
                      )}
                    </li>
                  ))}
                </ul>
                {g.note && <p className="mt-3 font-sans text-xs italic text-hueso/50">{g.note}</p>}
              </div>
            ))}
            <div className="flex flex-wrap items-center justify-between gap-4 py-8">
              <p className="font-sans text-xs text-hueso/40">Precios en pesos argentinos.</p>
              <a href="#reservas" className="btn-brasa !py-3.5">
                Reservar una mesa
              </a>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
