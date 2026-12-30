import { NextResponse, type NextRequest } from "next/server";
import { claveDebil, coincide, huella } from "@/lib/claves";
import { sb } from "@/lib/db";
import { identidad, olvidar } from "@/lib/identidad";
import { COOKIE, crearTokenUsuario, opcionesCookie } from "@/lib/sesion";

export const dynamic = "force-dynamic";
const mal = (error: string, status = 400) => NextResponse.json({ error }, { status });

/** Cambia tu propia contraseña. Cierra tus otras sesiones y deja abierta ésta. */
export async function POST(req: NextRequest) {
  const q = await identidad(req.cookies.get(COOKIE)?.value);
  if (!q) return mal("sesión requerida", 401);
  if (!q.id || !q.correo) return mal("La contraseña general se cambia en Vercel (MUSASHI_PASSWORD).");
  const b = await req.json().catch(() => null) as { actual?: unknown; nueva?: unknown } | null;
  const actual = typeof b?.actual === "string" ? b.actual.slice(0, 200) : "", nueva = typeof b?.nueva === "string" ? b.nueva : "";
  try {
    const u = (await sb<{ clave_hash: string | null; version: number }[]>(`usuarios?select=clave_hash,version&id=eq.${q.id}`))[0];
    if (!u || !(await coincide(actual, u.clave_hash))) { await new Promise((r) => setTimeout(r, 900)); return mal("La contraseña actual no es ésa.", 403); }
    const debil = claveDebil(nueva, q.correo); if (debil) return mal(debil);
    const n = await sb<{ id: string }[]>(`usuarios?id=eq.${q.id}&version=eq.${u.version}&select=id`, { method: "PATCH", prefer: "return=representation", body: { clave_hash: await huella(nueva), version: u.version + 1 } });
    if (!n[0]) return mal("Tu acceso cambió mientras tanto. Vuelve a entrar.", 409);
    olvidar(q.id);
    const res = NextResponse.json({ ok: true });
    res.cookies.set(COOKIE, await crearTokenUsuario(q.id, u.version + 1), opcionesCookie());
    return res;
  } catch (e) { console.error("[cuenta]", e instanceof Error ? e.message : e); return mal("No se pudo guardar. Intenta de nuevo.", 502); }
}
