import { NextResponse, type NextRequest } from "next/server";
import { identidad } from "@/lib/identidad";
import { inicioDe, puedeRuta } from "@/lib/permisos";
import { COOKIE } from "@/lib/sesion";

// Todo Musashi pide sesión, salvo el login y las rutas que usan los agentes de Hermes,
// que se autentican en el propio handler con Authorization: Bearer MUSASHI_API_KEY.
// La invitación también está abierta: vale por su firma, una sola vez y durante tres días.
const ABIERTAS = ["/login", "/api/login", "/api/logout", "/invitacion", "/api/invitacion"];
const AGENTES = ["/api/hermes/propuestas", "/api/hermes/contexto", "/api/hermes/corridas", "/api/cron/resumen"];
// Públicas: la liga privada de una cotización (firma en la URL) y lo que manda el sitio público.
const PUBLICAS = ["/c/", "/api/publico/"];

export async function middleware(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  const api = pathname.startsWith("/api/");
  if (AGENTES.some((p) => pathname === p)) return NextResponse.next();
  if (PUBLICAS.some((p) => pathname.startsWith(p))) return NextResponse.next();

  if (ABIERTAS.includes(pathname) && pathname !== "/login") return NextResponse.next();
  const quien = await identidad(req.cookies.get(COOKIE)?.value);
  if (pathname === "/login") return quien ? NextResponse.redirect(new URL(inicioDe(quien), req.url)) : NextResponse.next();
  if (quien) {
    if (puedeRuta(quien, pathname)) return NextResponse.next();
    // Sin permiso: las rutas de datos lo dicen; las pantallas llevan a la primera que sí puede ver.
    return api ? NextResponse.json({ error: "tu usuario no tiene permiso para esto" }, { status: 403 }) : NextResponse.redirect(new URL(inicioDe(quien), req.url));
  }

  if (api) return NextResponse.json({ error: "sesión requerida" }, { status: 401 });
  const url = new URL("/login", req.url);
  if (pathname !== "/") url.searchParams.set("next", pathname + search);
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon\\.ico|manifest\\.webmanifest|sw\\.js|offline\\.html|.*\\.(?:webp|png|jpg|jpeg|svg|ico|txt)$).*)"],
};
