// Huella de contraseñas de los usuarios (scrypt de Node). Sólo route handlers.
import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";

const N = 32768, R = 8, P = 1, LARGO = 32;
const derivar = (clave: string, sal: Buffer, n = N, r = R, p = P) =>
  new Promise<Buffer>((ok, mal) => scrypt(clave.normalize("NFKC"), sal, LARGO, { N: n, r, p, maxmem: 128 * n * r * 2 }, (e, k) => (e ? mal(e) : ok(k))));

export async function huella(clave: string) {
  const sal = randomBytes(16);
  return `scrypt$${N}$${R}$${P}$${sal.toString("base64")}$${(await derivar(clave, sal)).toString("base64")}`;
}
/** Compara la contraseña con su huella. Si no hay huella hace el mismo trabajo, para no delatar qué correos existen. */
export async function coincide(clave: string, guardada?: string | null) {
  const [tipo, n, r, p, sal, h] = (guardada ?? "").split("$");
  if (tipo !== "scrypt" || !h) { await derivar(clave, Buffer.alloc(16)); return false; }
  const k = await derivar(clave, Buffer.from(sal, "base64"), Number(n), Number(r), Number(p)), g = Buffer.from(h, "base64");
  return k.length === g.length && timingSafeEqual(k, g);
}

export const MIN_CLAVE = 10;
export function claveDebil(c: string, correo: string) {
  if (c.length < MIN_CLAVE) return `Usa al menos ${MIN_CLAVE} caracteres.`;
  if (c.length > 200) return "Es demasiado larga.";
  if (/^(.)\1+$/.test(c) || /^(0?123456789|1234567890|contraseña|contrasena|password)/i.test(c)) return "Es muy fácil de adivinar. Prueba con cuatro palabras que no vayan juntas.";
  const usuario = correo.split("@")[0]?.toLowerCase();
  if (usuario && usuario.length > 3 && c.toLowerCase().includes(usuario)) return "No uses tu correo dentro de la contraseña.";
  return null;
}
