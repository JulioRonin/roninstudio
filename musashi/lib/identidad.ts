// Quién está usando Musashi. Sólo servidor: lo usan el middleware, el layout y las rutas.
import { sb } from "@/lib/db";
import { DUENO, esModulo, type Identidad } from "@/lib/permisos";
import { configurado, leerTokenUsuario, tokenValido } from "@/lib/sesion";

type Fila = { id: string; nombre: string; correo: string; rol: Identidad["rol"]; modulos: string[]; version: number; activo: boolean };
// Se recuerda unos segundos para no consultar la base en cada petición. Es lo que tarda en aplicarse una baja o un cambio de permisos.
const RECUERDA_MS = 15000;
const memoria = new Map<string, { hasta: number; fila: Fila | null }>();
export const olvidar = (id: string) => memoria.delete(id);

async function fila(id: string, version: number): Promise<Fila | null> {
  const m = memoria.get(id);
  // Si la versión no coincide se vuelve a leer: puede ser una sesión recién creada (acaba de cambiar su contraseña)
  // que esta instancia todavía no conoce.
  if (m && m.hasta > Date.now() && m.fila?.version === version) return m.fila;
  const f = (await sb<Fila[]>(`usuarios?select=id,nombre,correo,rol,modulos,version,activo&id=eq.${id}`))[0] ?? null;
  if (memoria.size > 200) memoria.clear();
  memoria.set(id, { hasta: Date.now() + RECUERDA_MS, fila: f });
  return f;
}

/** Devuelve la identidad de la cookie de sesión, o null si no hay sesión válida. Si la base no responde, un usuario no entra. */
export async function identidad(cookie?: string | null): Promise<Identidad | null> {
  if (await tokenValido(cookie)) return DUENO;
  const t = await leerTokenUsuario(cookie);
  if (t) {
    try {
      const f = await fila(t.id, t.version);
      if (!f || !f.activo || f.version !== t.version) return null;
      return { id: f.id, nombre: f.nombre, correo: f.correo, rol: f.rol, modulos: f.modulos.filter(esModulo) };
    } catch { return null; }
  }
  // En desarrollo local sin variables se deja pasar; en Vercel, sin variables, nadie entra.
  if (!configurado() && process.env.NODE_ENV === "development") return DUENO;
  return null;
}
