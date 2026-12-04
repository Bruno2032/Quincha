"use client";
import { useEffect, useRef, type ReactNode } from "react";

/** Profundidad sutil: la imagen se desplaza levemente siguiendo el cursor. */
export function Parallax({ children, speed = 0.08, className = "" }: { children: ReactNode; speed?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce), (pointer: coarse)").matches) return;
    let raf = 0;
    const on = (e: PointerEvent) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const x = (e.clientX / window.innerWidth - 0.5) * speed * 160;
        const y = (e.clientY / window.innerHeight - 0.5) * speed * 160;
        el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
      });
    };
    window.addEventListener("pointermove", on, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", on);
    };
  }, [speed]);
  return (
    <div ref={ref} className={`transition-transform duration-[1.2s] ease-suave will-change-transform ${className}`}>
      {children}
    </div>
  );
}
