import { content } from "@/config/content";
import { directionsUrl, instagramUrl, mapEmbedUrl, phoneUrl, restaurant, whatsappUrl } from "@/config/restaurant";
import { DAY_NAMES } from "@/lib/time";
import type { OpeningHour } from "@/lib/reservations";
import { Booking } from "./booking/Booking";
import { Brand, Mark } from "./Logo";
import { Reveal } from "./Reveal";

const Arrow = () => (
  <svg width="18" height="10" viewBox="0 0 18 10" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
    <path d="M0 5h16M12 1l4 4-4 4" />
  </svg>
);

// ============================================================================
// Reservas
// ============================================================================
export function BookingSection() {
  const c = content.booking;
  return (
    <section id="reservas" data-panel aria-label="Reservas" className="relative bg-hueso-2">
      <div className="mx-auto grid min-h-[100svh] max-w-[1400px] items-center gap-10 px-5 pb-32 pt-24 md:px-10 md:pb-24 lg:grid-cols-12 lg:pr-28">
        <div className="lg:col-span-4">
          <Reveal>
            <p className="eyebrow flex items-center gap-4 text-brasa">
              <span className="h-px w-10 bg-brasa" />
              {c.eyebrow}
            </p>
          </Reveal>
          <Reveal delay={90}>
            <h2 className="display mt-6 text-[clamp(2.6rem,min(5.4vw,8vh),5rem)] font-light leading-[0.95] outline-none" tabIndex={-1} data-focus>
              {c.title[0]} <em className="display-italic text-brasa">{c.title[1]}</em>
            </h2>
          </Reveal>
          <Reveal delay={180}>
            <p className="mt-6 max-w-sm font-sans leading-relaxed text-tinta">{c.text}</p>
          </Reveal>
          <Reveal delay={260}>
            <ul className="mt-7 hidden space-y-3 font-sans text-sm text-carbon/80 lg:block">
              {["Disponibilidad en tiempo real", "Confirmación con número de reserva", "Modificá o cancelá online"].map((t) => (
                <li key={t} className="flex items-center gap-3">
                  <span className="h-1.5 w-1.5 rotate-45 bg-brasa" />
                  {t}
                </li>
              ))}
            </ul>
            <a href="/reserva/gestionar" className="mt-7 inline-block font-sans text-sm text-tinta underline decoration-carbon/20 underline-offset-[6px] transition hover:text-brasa hover:decoration-brasa">
              ¿Ya tenés una reserva? Gestionala acá
            </a>
          </Reveal>
        </div>
        <div className="lg:col-span-8">
          <Reveal delay={150}>
            <Booking />
          </Reveal>
        </div>
      </div>
    </section>
  );
}

// ============================================================================
// Ubicación, contacto y pie
// ============================================================================
function fmtRange(h: OpeningHour) {
  const r = h.startTime === h.lastSeating ? `${h.startTime} h` : `${h.startTime} – ${h.lastSeating}`;
  return h.label ? `${h.label} ${r}` : r;
}

// Agrupa los días con los mismos horarios (ej. "Todos los días").
function groupHours(hours: OpeningHour[]) {
  const order = [1, 2, 3, 4, 5, 6, 0];
  const rows = order.map((wd) => ({
    wd,
    text: hours.filter((h) => h.weekday === wd).map(fmtRange).join(" · "),
  }));
  if (rows.every((r) => r.text && r.text === rows[0].text)) return [{ day: "Todos los días", text: rows[0].text }];
  return rows.map((r) => ({ day: DAY_NAMES[r.wd], text: r.text }));
}

export function Location({ hours }: { hours: OpeningHour[] | null }) {
  const map = mapEmbedUrl();
  const dir = directionsUrl();
  const wa = whatsappUrl();
  const tel = phoneUrl();
  const ig = instagramUrl();
  const grouped = hours && hours.length ? groupHours(hours) : null;

  return (
    <section id="ubicacion" data-panel aria-label="Ubicación y contacto" className="relative flex flex-col bg-hueso">
      <div className="mx-auto grid w-full max-w-[1400px] flex-1 items-center gap-10 px-5 pb-8 pt-24 md:px-10 lg:grid-cols-12 lg:pr-28">
        <div className="lg:col-span-5">
          <Reveal>
            <p className="eyebrow flex items-center gap-4 text-brasa">
              <span className="h-px w-10 bg-brasa" />
              Ubicación y contacto
            </p>
          </Reveal>
          <Reveal delay={90}>
            <h2 className="display mt-6 text-[clamp(2.3rem,min(4.4vw,6.6vh),4rem)] font-light leading-[0.98] outline-none" tabIndex={-1} data-focus>
              Te esperamos <em className="display-italic text-brasa">en Quincha.</em>
            </h2>
          </Reveal>

          <Reveal delay={180} className="mt-8 space-y-6 font-sans">
            <Info label="Dirección">{restaurant.address ?? <Pending>Dirección a confirmar</Pending>}</Info>
            <Info label="Teléfono">
              {restaurant.phone && tel ? (
                <a href={tel} className="transition hover:text-brasa">
                  {restaurant.phone}
                </a>
              ) : (
                <Pending>Teléfono a confirmar</Pending>
              )}
            </Info>
            <Info label="Instagram">
              {ig ? (
                <a href={ig} target="_blank" rel="noopener noreferrer" className="transition hover:text-brasa">
                  @{restaurant.instagram}
                </a>
              ) : (
                <Pending>A confirmar</Pending>
              )}
            </Info>
            <Info label="Horarios">
              {grouped ? (
                <ul className="w-full max-w-sm divide-y divide-carbon/10">
                  {grouped.map((g) => (
                    <li key={g.day} className="flex flex-wrap justify-between gap-x-6 gap-y-0.5 py-1 text-[15px]">
                      <span className="text-tinta first-letter:uppercase">{g.day}</span>
                      <span className={g.text ? "tabular-nums" : "text-tinta/60"}>{g.text || "Cerrado"}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <Pending>Horarios a confirmar</Pending>
              )}
            </Info>
          </Reveal>

          <Reveal delay={270} className="mt-8 flex flex-wrap gap-3">
            <a href="#reservas" className="btn-brasa">
              Reservar
            </a>
            {wa && (
              <a href={wa} target="_blank" rel="noopener noreferrer" className="btn-ghost-dark">
                <WhatsIcon /> WhatsApp
              </a>
            )}
            {dir && (
              <a href={dir} target="_blank" rel="noopener noreferrer" className="btn-ghost-dark">
                Cómo llegar <Arrow />
              </a>
            )}
          </Reveal>
        </div>

        <Reveal delay={150} className="lg:col-span-7">
          <div className="relative h-[340px] overflow-hidden bg-carbon-2 lg:h-[min(62vh,600px)]">
            {map && !process.env.NEXT_PUBLIC_DISABLE_MAP_EMBED ? (
              <iframe
                src={map}
                title="Mapa de ubicación de Quincha"
                className="absolute inset-0 h-full w-full grayscale-[35%] contrast-[1.05]"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                allowFullScreen
              />
            ) : (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 text-center text-hueso/40">
                <div
                  className="absolute inset-0 opacity-[0.07]"
                  style={{
                    backgroundImage:
                      "linear-gradient(rgba(242,236,226,1) 1px, transparent 1px), linear-gradient(90deg, rgba(242,236,226,1) 1px, transparent 1px)",
                    backgroundSize: "48px 48px",
                  }}
                />
                <Mark className="relative w-16 text-brasa-soft" />
                <p className="eyebrow relative">Mapa interactivo</p>
                {dir ? (
                  <>
                    <p className="relative max-w-xs font-sans text-sm text-hueso/60">{restaurant.address}</p>
                    <a href={dir} target="_blank" rel="noopener noreferrer" className="btn-ghost-light relative !py-3">
                      Abrir en Google Maps
                    </a>
                  </>
                ) : (
                  <p className="relative max-w-xs font-sans text-xs text-hueso/35">Se activa automáticamente al cargar la dirección del restaurante.</p>
                )}
              </div>
            )}
          </div>
        </Reveal>
      </div>

      {/* Pie de página */}
      <footer className="bg-carbon pb-28 pt-8 text-hueso md:pb-8">
        <div className="mx-auto flex max-w-[1400px] flex-col gap-6 px-5 font-sans text-sm md:flex-row md:items-center md:justify-between md:px-10 lg:pr-28">
          <div className="flex items-center gap-4">
            <Mark className="w-9 text-brasa-soft" />
            <div className="flex flex-col gap-1.5">
              <Brand name="wordmark" className="w-[104px]" />
              <Brand name="tagline" className="w-[96px] text-hueso/60" />
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-hueso/60">
            <a href="/reserva/gestionar" className="transition hover:text-hueso">
              Gestionar mi reserva
            </a>
            {ig && (
              <a href={ig} target="_blank" rel="noopener noreferrer" className="transition hover:text-hueso">
                Instagram
              </a>
            )}
            {wa && (
              <a href={wa} target="_blank" rel="noopener noreferrer" className="transition hover:text-hueso">
                WhatsApp
              </a>
            )}
            <span className="text-hueso/35">© {new Date().getFullYear()} Quincha</span>
          </div>
          <div className="flex items-center gap-3">
            <a href="#inicio" className="btn-ghost-light !px-4 !py-3.5" aria-label="Volver al inicio">
              ↑ Inicio
            </a>
            <a href="#reservas" className="btn-brasa !py-3.5">
              Reservar una mesa <Arrow />
            </a>
          </div>
        </div>
      </footer>
    </section>
  );
}

function Info({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-1.5 sm:grid-cols-[110px_1fr] sm:gap-6">
      <span className="pt-0.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-tinta">{label}</span>
      <div className="text-[16px] text-carbon">{children}</div>
    </div>
  );
}

function Pending({ children }: { children: React.ReactNode }) {
  return <span className="text-tinta/60">{children}</span>;
}

function WhatsIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M12 2a10 10 0 0 0-8.66 15l-1.3 4.76 4.88-1.28A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.18-1.14l-.3-.18-2.9.76.78-2.83-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.14c-.25-.12-1.46-.72-1.69-.8-.23-.09-.39-.13-.56.12-.16.25-.64.8-.78.96-.15.17-.29.19-.54.06a6.7 6.7 0 0 1-1.97-1.22 7.4 7.4 0 0 1-1.37-1.7c-.14-.25 0-.38.11-.5.11-.11.25-.29.37-.43.13-.15.17-.25.25-.42.08-.16.04-.31-.02-.43-.06-.13-.56-1.35-.77-1.85-.2-.48-.4-.42-.56-.42h-.47a.9.9 0 0 0-.66.31 2.77 2.77 0 0 0-.86 2.06c0 1.21.88 2.39 1 2.55.13.17 1.74 2.66 4.22 3.73.59.25 1.05.4 1.4.52.6.19 1.13.16 1.56.1.48-.07 1.46-.6 1.67-1.18.2-.58.2-1.07.15-1.18-.06-.1-.23-.17-.48-.29Z" />
    </svg>
  );
}
