// Sesión de Musashi. Dos formas de entrar y una sola cookie, firmada con MUSASHI_SESSION_SECRET:
//   · la contraseña general (MUSASHI_PASSWORD), que es la llave de la Dirección → "<exp>.<firma>"
//   · correo y contraseña de un usuario de la tabla usuarios → "u.<id>.<version>.<exp>.<firma>"
// Usa Web Crypto para funcionar igual en el middleware y en los route handlers.

export const COOKIE = "musashi_sesion";
export const DURACION_S = 60 * 60 * 24 * 30; // 30 días

const enc = new TextEncoder();
const hex = (b: ArrayBuffer) => Array.from(new Uint8Array(b), (x) => x.toString(16).padStart(2, "0")).join("");

export const configurado = () => Boolean(process.env.MUSASHI_PASSWORD && process.env.MUSASHI_SESSION_SECRET);

async function hmac(secret: string, msg: string) {
  const k = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return hex(await crypto.subtle.sign("HMAC", k, enc.encode(msg)));
}

/** Comparación en tiempo constante de dos cadenas de igual longitud. */
function igual(a: string, b: string) {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

/** Compara la contraseña escrita con MUSASHI_PASSWORD sin filtrar su longitud. */
export async function passwordCorrecta(intento: string) {
  const real = process.env.MUSASHI_PASSWORD ?? "";
  if (!real || !intento) return false;
  const h = async (s: string) => hex(await crypto.subtle.digest("SHA-256", enc.encode(s)));
  return igual(await h(intento), await h(real));
}

export async function crearToken() {
  const exp = Math.floor(Date.now() / 1000) + DURACION_S;
  return `${exp}.${await hmac(process.env.MUSASHI_SESSION_SECRET ?? "", `musashi:${exp}`)}`;
}

export async function tokenValido(t?: string | null) {
  const secret = process.env.MUSASHI_SESSION_SECRET ?? "";
  if (!t || !secret) return false;
  const [exp, sig] = t.split(".");
  if (!exp || !sig || !/^\d+$/.test(exp) || Number(exp) < Date.now() / 1000) return false;
  return igual(sig, await hmac(secret, `musashi:${exp}`));
}

/* ---------- Sesión de un usuario del equipo ---------- */
// La cookie dice quién es, no qué puede: los permisos se leen de la base (lib/identidad.ts), así un cambio
// o una baja se aplica sin esperar a que venza la sesión.
export async function crearTokenUsuario(id: string, version: number) {
  const exp = Math.floor(Date.now() / 1000) + DURACION_S;
  return `u.${id}.${version}.${exp}.${await hmac(process.env.MUSASHI_SESSION_SECRET ?? "", `usuario:${id}:${version}:${exp}`)}`;
}
export async function leerTokenUsuario(t?: string | null): Promise<{ id: string; version: number } | null> {
  const secret = process.env.MUSASHI_SESSION_SECRET ?? "";
  if (!t || !secret || !t.startsWith("u.")) return null;
  const [, id, version, exp, sig] = t.split(".");
  if (!id || !sig || !/^[0-9a-f-]{36}$/.test(id) || !/^\d+$/.test(version ?? "") || !/^\d+$/.test(exp ?? "") || Number(exp) < Date.now() / 1000) return null;
  return igual(sig, await hmac(secret, `usuario:${id}:${version}:${exp}`)) ? { id, version: Number(version) } : null;
}

/* ---------- Liga para crear la contraseña ---------- */
export const DURACION_INVITACION_S = 60 * 60 * 72; // 3 días
export const invitar = (id: string, version: number) => firmar(`invitacion:${id}:${version}`, DURACION_INVITACION_S);
export const invitacionValida = (id: string, version: number, t?: string | null) => firmaValida(`invitacion:${id}:${version}`, t);

/** Opciones de la cookie de sesión. */
export const opcionesCookie = (maxAge = DURACION_S) => ({ httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax" as const, path: "/", maxAge });

/* ---------- Firmas con propósito (pase para marcar un dispositivo y la marca misma) ---------- */
// La cookie de "dispositivo propio" vive en el dominio de la liga pública (www.roninstudio.com.mx),
// no en el de Musashi: así, cuando abres una liga desde ese navegador, Musashi sabe que eres tú.
export const COOKIE_PROPIO = "musashi_propio";
export const DURACION_PROPIO_S = 60 * 60 * 24 * 400; // el máximo que aceptan los navegadores
export const DURACION_PASE_S = 60 * 30;

export async function firmar(proposito: string, segundos: number) {
  const exp = Math.floor(Date.now() / 1000) + segundos;
  return `${exp}.${await hmac(process.env.MUSASHI_SESSION_SECRET ?? "", `${proposito}:${exp}`)}`;
}

export async function firmaValida(proposito: string, t?: string | null) {
  const secret = process.env.MUSASHI_SESSION_SECRET ?? "";
  if (!t || !secret) return false;
  const [exp, sig] = t.split(".");
  if (!exp || !sig || !/^\d+$/.test(exp) || Number(exp) < Date.now() / 1000) return false;
  return igual(sig, await hmac(secret, `${proposito}:${exp}`));
}

/** Sólo rutas internas: evita redirecciones abiertas a otros dominios. */
export const destinoSeguro = (n?: string | null) => (n && n.startsWith("/") && !n.startsWith("//") && !n.startsWith("/api/") ? n : "/");
