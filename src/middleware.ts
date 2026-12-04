import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, verifySession } from "@/lib/auth";

// Si SITE_MODE=panel, este despliegue es SOLO el panel de socios:
// todo lo que no sea /admin se redirige al panel, y las APIs públicas no responden.
// Sin esa variable (sitio público), el panel sigue protegido por login pero no está enlazado.
const PANEL_ONLY = process.env.SITE_MODE === "panel";
const LOGIN_PATHS = new Set(["/admin/login", "/api/admin/login", "/api/admin/logout"]);

function isAdminPath(pathname: string) {
  return pathname === "/admin" || pathname.startsWith("/admin/") || pathname.startsWith("/api/admin/");
}

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  if (!isAdminPath(pathname)) {
    if (!PANEL_ONLY) return NextResponse.next();
    if (pathname.startsWith("/api/")) return NextResponse.json({ error: "No disponible" }, { status: 404 });
    const url = req.nextUrl.clone();
    url.pathname = "/admin";
    url.search = "";
    return NextResponse.redirect(url);
  }

  if (LOGIN_PATHS.has(pathname)) return NextResponse.next();

  const session = await verifySession(req.cookies.get(SESSION_COOKIE)?.value).catch(() => null);
  if (session) return NextResponse.next();

  if (pathname.startsWith("/api/")) return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  const url = req.nextUrl.clone();
  url.pathname = "/admin/login";
  url.search = "";
  return NextResponse.redirect(url);
}

// Excluye archivos estáticos (imágenes, svg, pdf, etc.) y los recursos de Next.
export const config = { matcher: ["/((?!_next/static|_next/image|.*\\.[A-Za-z0-9]+$).*)"] };
