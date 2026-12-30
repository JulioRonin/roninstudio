import { sb } from "@/lib/db";
import { invitacionValida } from "@/lib/sesion";
import { CrearClave } from "./crear";

export const dynamic = "force-dynamic";

/** La liga que recibe un usuario nuevo: se revisa su firma y, si vale, crea su contraseña. */
export default async function Page({ searchParams }: { searchParams: Promise<{ u?: string; t?: string }> }) {
  const { u: id = "", t = "" } = await searchParams;
  let quien: { nombre: string; correo: string } | null = null;
  if (/^[0-9a-f-]{36}$/.test(id)) {
    try {
      const u = (await sb<{ nombre: string; correo: string; version: number; activo: boolean; clave_hash: string | null }[]>(`usuarios?select=nombre,correo,version,activo,clave_hash&id=eq.${id}`))[0];
      if (u && u.activo && !u.clave_hash && (await invitacionValida(id, u.version, t))) quien = { nombre: u.nombre, correo: u.correo };
    } catch (e) { console.error("[invitacion]", e instanceof Error ? e.message : e); }
  }
  return <CrearClave id={id} firma={t} quien={quien} />;
}
