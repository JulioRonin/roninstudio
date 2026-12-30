import { NextResponse } from "next/server";
import { coincide } from "@/lib/claves";
import { ErrorDB, sb } from "@/lib/db";
import { inicioDe, esModulo, type Identidad } from "@/lib/permisos";
import { COOKIE, configurado, crearToken, crearTokenUsuario, destinoSeguro, opcionesCookie, passwordCorrecta } from "@/lib/sesion";

export const dynamic = "force-dynamic";

const espera = (ms: number) => new Promise((r) => setTimeout(r, ms));
const no = (error: string, status = 401) => NextResponse.json({ error }, { status });
const INTENTOS = 8, BLOQUEO_MIN = 15;

type Fila = { id: string; nombre: string; correo: string; rol: Identidad["rol"]; modulos: string[]; clave_hash: string | null; version: number; activo: boolean; fallos: number; bloqueado_hasta: string | null };

export async function POST(req: Request) {
  if (!configurado()) return no("Falta configurar MUSASHI_PASSWORD y MUSASHI_SESSION_SECRET en Vercel.", 503);
  let body: { correo?: unknown; password?: unknown; next?: unknown };
  try { body = await req.json(); } catch { return no("JSON inválido", 400); }
  const clave = typeof body.password === "string" ? body.password.slice(0, 200) : "";
  const correo = typeof body.correo === "string" ? body.correo.trim().toLowerCase().slice(0, 160) : "";
  const next = destinoSeguro(typeof body.next === "string" ? body.next : null);

  // Sin correo: la contraseña general, que es la llave de la Dirección.
  if (!correo) {
    if (!(await passwordCorrecta(clave))) { await espera(900); return no("Contraseña incorrecta."); }
    const res = NextResponse.json({ ok: true, next });
    res.cookies.set(COOKIE, await crearToken(), opcionesCookie());
    return res;
  }

  try {
    const u = (await sb<Fila[]>(`usuarios?select=*&correo=eq.${encodeURIComponent(correo)}`))[0];
    if (u?.bloqueado_hasta && new Date(u.bloqueado_hasta).getTime() > Date.now()) return no(`Demasiados intentos. Espera ${BLOQUEO_MIN} minutos o pide una liga nueva.`, 429);
    const bien = await coincide(clave, u?.clave_hash);
    if (!u || !bien || !u.activo) {
      if (u && !bien) {
        const n = u.fallos + 1, tope = n >= INTENTOS;
        await sb(`usuarios?id=eq.${u.id}`, { method: "PATCH", prefer: "return=minimal", body: tope ? { fallos: 0, bloqueado_hasta: new Date(Date.now() + BLOQUEO_MIN * 60000).toISOString() } : { fallos: n } });
      }
      await espera(900);
      return no("Correo o contraseña incorrectos.");
    }
    await sb(`usuarios?id=eq.${u.id}`, { method: "PATCH", prefer: "return=minimal", body: { fallos: 0, bloqueado_hasta: null, ultimo_acceso: new Date().toISOString() } });
    const quien: Identidad = { id: u.id, nombre: u.nombre, correo: u.correo, rol: u.rol, modulos: u.modulos.filter(esModulo) };
    const res = NextResponse.json({ ok: true, next: next === "/" ? inicioDe(quien) : next });
    res.cookies.set(COOKIE, await crearTokenUsuario(u.id, u.version), opcionesCookie());
    return res;
  } catch (e) {
    console.error("[login]", e instanceof Error ? e.message : e);
    return no(e instanceof ErrorDB && e.status === 404 ? "Los accesos por correo todavía no están activados." : "No se pudo revisar el acceso. Intenta de nuevo.", 503);
  }
}
