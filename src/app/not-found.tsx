import { Mark } from "@/components/Logo";

export default function NotFound() {
  return (
    <main className="grain relative flex min-h-screen flex-col items-center justify-center bg-carbon px-6 text-center text-hueso">
      <Mark className="w-20 text-brasa-soft" />
      <h1 className="display mt-8 text-5xl font-light">Esta mesa no existe.</h1>
      <p className="mt-4 font-sans text-hueso/60">La página que buscás no está disponible.</p>
      <a href="/" className="btn-brasa mt-10">Volver al inicio</a>
    </main>
  );
}
