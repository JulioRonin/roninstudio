import { NextResponse, type NextRequest } from "next/server";
import { ErrorDB, hayDB, sb } from "@/lib/db";
import { identidad, olvidar } from "@/lib/identidad";
import { esModulo } from "@/lib/permisos";
import { COOKIE, invitar } from "@/lib/sesion";

export const dynamic = "force-dynamic";

// Usuarios del equipo (Configuración → Usuarios y roles). Sólo la Dirección; se revisa aquí además del middleware.
// La huella de la contraseña nunca sale de esta ruta.
type Fila = { id: string; nombre: string; correo: string; rol: string; modulos: string[]; activo: boolean; ultimo_acceso: string | null; creado_en: string; version: number; clave_hash: string | null };
const SEL = "select=id,nombre,correo,rol,modulos,activo,ultimo_acceso,creado_en,version,clave_hash";
const limpia = ({ clave_hash, version: _v, ...u }: Fila) => ({ ...u, conClave: Boolean(clave_hash) });
const mal = (error: string, status = 400) => NextResponse.json({ error }, { status });
const UUID = /^[0-9a-f-]{36}$/;

async function direccion(req: NextRequest) {
  const q = await identidad(req.cookies.get(COOKIE)?.value);
  if (!q) return { error: mal("sesión requerida", 401) };
  if (q.rol !== "Dirección") return { error: mal("sólo la dirección puede administrar usuarios", 403) };
  return { q };
}
const fallo = (e: unknown) => {
  if (e instanceof ErrorDB && e.status === 404) return NextResponse.json({ error: "Falta correr 0007_usuarios.sql en Supabase.", falta: true }, { status: 409 });
  if (e instanceof ErrorDB && e.status === 409) return mal("Ya hay un usuario con ese correo.", 409);
  console.error("[usuarios]", e instanceof Error ? e.message : e);
  return mal("No se pudo guardar. Intenta de nuevo.", 502);
};
const liga = async (req: NextRequest, u: Pick<Fila, "id" | "version">) => `${req.nextUrl.origin}/invitacion?u=${u.id}&t=${await invitar(u.id, u.version)}`;

function campos(b: Record<string, unknown>, nuevo: boolean) {
  const c: Record<string, unknown> = {};
  if (nuevo || b.nombre !== undefined) { const n = typeof b.nombre === "string" ? b.nombre.trim().slice(0, 80) : ""; if (n.length < 2) return "Escribe el nombre."; c.nombre = n; }
  if (nuevo) { const m = typeof b.correo === "string" ? b.correo.trim().toLowerCase().slice(0, 160) : ""; if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(m)) return "Revisa el correo."; c.correo = m; }
  if (nuevo || b.rol !== undefined) { if (b.rol !== "Dirección" && b.rol !== "Colaborador") return "Elige el rol."; c.rol = b.rol; }
  if (nuevo || b.modulos !== undefined) c.modulos = Array.isArray(b.modulos) ? [...new Set(b.modulos.filter(esModulo))] : [];
  if (c.rol === "Colaborador" && Array.isArray(c.modulos) && c.modulos.length === 0) return "Marca al menos un módulo.";
  if (!nuevo && typeof b.activo === "boolean") c.activo = b.activo;
  return c;
}

export async function GET(req: NextRequest) {
  const d = await direccion(req); if (d.error) return d.error;
  if (!hayDB()) return NextResponse.json({ db: false, usuarios: [] });
  try { return NextResponse.json({ db: true, usuarios: (await sb<Fila[]>(`usuarios?${SEL}&order=creado_en.asc`)).map(limpia) }); } catch (e) { return fallo(e); }
}

/** Crea al usuario y devuelve su liga para que ponga su propia contraseña. Con { id, liga: true } hace una liga nueva. */
export async function POST(req: NextRequest) {
  const d = await direccion(req); if (d.error) return d.error;
  if (!hayDB()) return mal("Musashi está en modo demo: conecta la base para crear usuarios.", 503);
  const b = await req.json().catch(() => null) as Record<string, unknown> | null; if (!b) return mal("JSON inválido");
  try {
    if (b.liga === true) {
      if (typeof b.id !== "string" || !UUID.test(b.id)) return mal("usuario desconocido", 404);
      const u = (await sb<Fila[]>(`usuarios?${SEL}&id=eq.${b.id}`))[0];
      if (!u) return mal("usuario desconocido", 404);
      if (!u.activo) return mal("Primero reactívalo.");
      // Subir la versión invalida la liga anterior y cierra las sesiones abiertas; la contraseña vieja deja de servir.
      const n = (await sb<Fila[]>(`usuarios?id=eq.${u.id}&${SEL}`, { method: "PATCH", prefer: "return=representation", body: { version: u.version + 1, clave_hash: null, fallos: 0, bloqueado_hasta: null } }))[0];
      olvidar(u.id);
      return NextResponse.json({ ok: true, usuario: limpia(n), liga: await liga(req, n) });
    }
    const c = campos(b, true); if (typeof c === "string") return mal(c);
    const u = (await sb<Fila[]>(`usuarios?${SEL}`, { method: "POST", prefer: "return=representation", body: c }))[0];
    return NextResponse.json({ ok: true, usuario: limpia(u), liga: await liga(req, u) }, { status: 201 });
  } catch (e) { return fallo(e); }
}

export async function PATCH(req: NextRequest) {
  const d = await direccion(req); if (d.error) return d.error;
  const b = await req.json().catch(() => null) as Record<string, unknown> | null;
  if (!b || typeof b.id !== "string" || !UUID.test(b.id)) return mal("usuario desconocido", 404);
  if (b.id === d.q.id && (b.activo === false || (b.rol !== undefined && b.rol !== "Dirección"))) return mal("No puedes quitarte tu propio acceso.");
  try {
    const u = (await sb<Fila[]>(`usuarios?${SEL}&id=eq.${b.id}`))[0]; if (!u) return mal("usuario desconocido", 404);
    const c = campos({ rol: u.rol, modulos: u.modulos, ...b }, false); if (typeof c === "string") return mal(c);
    if (c.activo === false && u.activo) c.version = u.version + 1;
    const n = (await sb<Fila[]>(`usuarios?id=eq.${u.id}&${SEL}`, { method: "PATCH", prefer: "return=representation", body: c }))[0];
    olvidar(u.id);
    return NextResponse.json({ ok: true, usuario: limpia(n) });
  } catch (e) { return fallo(e); }
}

/** Borra sólo a quien nunca entró (un correo mal escrito). A los demás se les desactiva. */
export async function DELETE(req: NextRequest) {
  const d = await direccion(req); if (d.error) return d.error;
  const id = req.nextUrl.searchParams.get("id") ?? ""; if (!UUID.test(id)) return mal("usuario desconocido", 404);
  try {
    const x = await sb<{ id: string }[]>(`usuarios?id=eq.${id}&ultimo_acceso=is.null&select=id`, { method: "DELETE", prefer: "return=representation" });
    olvidar(id);
    return x.length ? NextResponse.json({ ok: true }) : mal("Ya usó su acceso: desactívalo en lugar de borrarlo.", 409);
  } catch (e) { return fallo(e); }
}
