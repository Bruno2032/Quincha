import { content } from "@/config/content";
import { experiencePhotos } from "@/config/gallery";
import { Photo } from "./Photo";
import { Reveal } from "./Reveal";
import { Parallax } from "./Parallax";

export function Experience() {
  const c = content.experience;
  return (
    <section id="experiencia" data-panel aria-label="Nuestra experiencia" className="relative bg-hueso">
      <div className="mx-auto grid min-h-[100svh] max-w-[1400px] items-center gap-12 px-5 pb-32 pt-28 md:px-10 md:pb-28 lg:grid-cols-12 lg:gap-10 lg:pr-28">
        <div className="lg:col-span-6 lg:pr-6">
          <Reveal>
            <p className="eyebrow flex items-center gap-4 text-brasa">
              <span className="h-px w-10 bg-brasa" />
              {c.eyebrow}
            </p>
          </Reveal>
          <h2 className="display mt-6 text-[clamp(2.4rem,min(5.2vw,7.4vh),4.8rem)] font-light leading-[0.98] outline-none" tabIndex={-1} data-focus>
            {c.title.map((line, i) => (
              <Reveal as="span" key={i} delay={90 + i * 90} className="block">
                {i === 1 ? <em className="display-italic text-brasa">{line}</em> : line}
              </Reveal>
            ))}
          </h2>
          <Reveal as="p" delay={380} className="mt-7 max-w-lg font-sans text-[16px] leading-[1.75] text-tinta md:text-[17px]">
            {c.body[0]}
          </Reveal>

          <div className="mt-9 grid gap-px border-y border-carbon/10 sm:grid-cols-3">
            {c.pillars.map((p, i) => (
              <Reveal key={p.n} delay={480 + i * 90} className="group py-5 sm:pr-5">
                <h3 className="display text-[1.4rem] transition-transform duration-500 ease-suave group-hover:translate-x-1">{p.title}</h3>
                <p className="mt-1.5 font-sans text-[13.5px] leading-relaxed text-tinta">{p.text}</p>
              </Reveal>
            ))}
          </div>

          <Reveal delay={760} className="mt-9 flex flex-wrap gap-3">
            <a href="#reservas" className="btn-brasa">
              {content.cta.afterExperience}
            </a>
            <a href="#carta" className="btn-ghost-dark">
              Ver la carta
            </a>
          </Reveal>
        </div>

        <div className="relative h-[460px] sm:h-[560px] lg:col-span-6 lg:h-[min(74vh,700px)]">
          <Parallax speed={-0.06} className="absolute right-0 top-0 h-[80%] w-[70%]">
            <Reveal delay={200} className="h-full w-full">
              <Photo
                photo={experiencePhotos[0]}
                sizes="(max-width: 1024px) 70vw, 34vw"
                className="h-full w-full shadow-[0_40px_80px_-30px_rgba(23,19,16,.55)]"
              />
            </Reveal>
          </Parallax>
          <Parallax speed={0.09} className="absolute bottom-0 left-0 h-[52%] w-[46%]">
            <Reveal delay={420} className="h-full w-full">
              <Photo
                photo={experiencePhotos[1]}
                tone="light"
                sizes="(max-width: 1024px) 46vw, 22vw"
                className="h-full w-full border-[8px] border-hueso shadow-[0_30px_60px_-25px_rgba(23,19,16,.5)]"
              />
            </Reveal>
          </Parallax>
        </div>
      </div>
    </section>
  );
}
