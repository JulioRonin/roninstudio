import { NextResponse } from "next/server";
import { claveDebil, huella } from "@/lib/claves";
import { sb } from "@/lib/db";
import { olvidar } from "@/lib/identidad";
import { esModulo, inicioDe, type Identidad } from "@/lib/permisos";
import { COOKIE, crearTokenUsuario, invitacionValida, opcionesCookie } from "@/lib/sesion";

export const dynamic = "force-dynamic";

const mal = (error: string, status = 400) => NextResponse.json({ error }, { status });
type Fila = { id: string; nombre: string; correo: string; rol: Identidad["rol"]; modulos: string[]; version: number; activo: boolean; clave_hash: string | null };

/** La persona invitada crea su contraseña. La liga vale una vez: al usarla cambia la versión del usuario. */
export async function POST(req: Request) {
  const b = await req.json().catch(() => null) as { u?: unknown; t?: unknown; clave?: unknown } | null;
  const id = typeof b?.u === "string" ? b.u : "", t = typeof b?.t === "string" ? b.t : "", clave = typeof b?.clave === "string" ? b.clave : "";
  if (!/^[0-9a-f-]{36}$/.test(id)) return mal("La liga no es válida.", 410);
  try {
    const u = (await sb<Fila[]>(`usuarios?select=id,nombre,correo,rol,modulos,version,activo,clave_hash&id=eq.${id}`))[0];
    if (!u || !u.activo || u.clave_hash || !(await invitacionValida(u.id, u.version, t))) return mal("La liga ya se usó o venció. Pide una nueva.", 410);
    const debil = claveDebil(clave, u.correo); if (debil) return mal(debil);
    // El filtro por versión hace que dos envíos al mismo tiempo no puedan ganar los dos.
    const n = await sb<Fila[]>(`usuarios?id=eq.${u.id}&version=eq.${u.version}&clave_hash=is.null&select=id,version`, { method: "PATCH", prefer: "return=representation", body: { clave_hash: await huella(clave), version: u.version + 1, fallos: 0, bloqueado_hasta: null, ultimo_acceso: new Date().toISOString() } });
    if (!n[0]) return mal("La liga ya se usó. Pide una nueva.", 410);
    olvidar(u.id);
    const res = NextResponse.json({ ok: true, next: inicioDe({ id: u.id, nombre: u.nombre, correo: u.correo, rol: u.rol, modulos: u.modulos.filter(esModulo) }) });
    res.cookies.set(COOKIE, await crearTokenUsuario(u.id, u.version + 1), opcionesCookie());
    return res;
  } catch (e) { console.error("[invitacion]", e instanceof Error ? e.message : e); return mal("No se pudo guardar. Intenta de nuevo.", 502); }
}
