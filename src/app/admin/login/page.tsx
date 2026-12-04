"use client";
import { useState } from "react";
import { Logo } from "@/components/Logo";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) return setError(j.error ?? "No se pudo iniciar sesión");
      window.location.href = "/admin";
    } catch {
      setError("Sin conexión");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="grain relative flex min-h-screen items-center justify-center overflow-hidden bg-carbon px-5">
      <form onSubmit={submit} className="relative z-10 w-full max-w-sm bg-hueso p-8 md:p-10">
        <Logo />
        <h1 className="display mt-10 text-3xl">Panel de reservas</h1>
        <p className="mt-2 font-sans text-sm text-tinta">Acceso exclusivo para el equipo de Quincha.</p>
        <label className="mt-8 block">
          <span className="field-label">Correo</span>
          <input className="field" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </label>
        <label className="mt-6 block">
          <span className="field-label">Contraseña</span>
          <input
            className="field"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </label>
        {error && (
          <p role="alert" className="mt-5 font-sans text-sm text-brasa">
            {error}
          </p>
        )}
        <button className="btn-brasa mt-8 w-full" disabled={loading}>
          {loading && <span className="spinner" />} Ingresar
        </button>
      </form>
    </main>
  );
}
