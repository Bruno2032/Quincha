import type { Metadata } from "next";
import { Suspense } from "react";
import { Logo } from "@/components/Logo";
import { Manage } from "./Manage";

export const metadata: Metadata = {
  title: "Gestionar mi reserva",
  description: "Consultá, modificá o cancelá tu reserva en Quincha.",
  robots: { index: false },
};

export default function Page() {
  return (
    <main className="min-h-screen bg-hueso-2">
      <header className="border-b border-carbon/10 bg-hueso">
        <div className="mx-auto flex h-[72px] max-w-5xl items-center justify-between px-5">
          <a href="/" aria-label="Volver al inicio">
            <Logo />
          </a>
          <a href="/#reservas" className="font-sans text-xs font-semibold uppercase tracking-[0.18em] text-tinta hover:text-brasa">
            Nueva reserva
          </a>
        </div>
      </header>
      <div className="mx-auto max-w-3xl px-5 py-16 md:py-24">
        <p className="eyebrow text-brasa">Mi reserva</p>
        <h1 className="display mt-4 text-[clamp(2.4rem,6vw,4rem)] font-light leading-none">Consultá, modificá o cancelá.</h1>
        <Suspense>
          <Manage />
        </Suspense>
      </div>
    </main>
  );
}
