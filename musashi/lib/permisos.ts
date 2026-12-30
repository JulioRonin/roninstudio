// Permisos por módulo de Musashi. Lo usan el middleware, las rutas del servidor y las pantallas (sin dependencias).
// La Dirección entra a todo. Un Colaborador sólo a los módulos que se le marcaron, y eso se revisa en el servidor:
// esconder el menú es comodidad, no seguridad.

export type Modulo = "marketing" | "estudio" | "clientes" | "diagnosticos" | "cotizaciones" | "proyectos" | "tareas" | "finanzas" | "facturacion" | "agentes";
export type Rol = "Dirección" | "Colaborador";
export type Identidad = { id: string | null; nombre: string; correo: string | null; rol: Rol; modulos: Modulo[] };

export const MODULOS: { clave: Modulo; nombre: string; que: string; dinero?: boolean }[] = [
  { clave: "clientes", nombre: "Clientes", que: "Prospectos, contactos y etapa del embudo" },
  { clave: "diagnosticos", nombre: "Diagnósticos", que: "Lo que llega del sitio, visitas y mapas de flujo" },
  { clave: "cotizaciones", nombre: "Cotizaciones", que: "Crear, enviar y dar seguimiento; ve precios y tarifas" },
  { clave: "tareas", nombre: "Tareas", que: "Seguimientos del día" },
  { clave: "marketing", nombre: "Marketing", que: "Calendario de contenido" },
  { clave: "estudio", nombre: "Estudio", que: "Guiones y producción de piezas" },
  { clave: "proyectos", nombre: "Proyectos", que: "Hitos, horas, riesgos y presupuesto de cada proyecto" },
  { clave: "agentes", nombre: "Agentes", que: "Propuestas de IA y bandeja de aprobación" },
  { clave: "facturacion", nombre: "Facturación", que: "Facturas, cobros y mensualidades", dinero: true },
  { clave: "finanzas", nombre: "Finanzas", que: "Ingresos, gastos y utilidad del estudio", dinero: true },
];
const TODOS = MODULOS.map((m) => m.clave);
export const esModulo = (x: unknown): x is Modulo => typeof x === "string" && (TODOS as string[]).includes(x);
export const nombreModulo = (m: Modulo) => MODULOS.find((x) => x.clave === m)?.nombre ?? m;

export const PAQUETES: { nombre: string; modulos: Modulo[] }[] = [
  { nombre: "Comercial", modulos: ["clientes", "diagnosticos", "cotizaciones", "tareas", "marketing", "estudio"] },
  { nombre: "Operación", modulos: ["clientes", "diagnosticos", "proyectos", "tareas"] },
  { nombre: "Todo menos dinero", modulos: MODULOS.filter((m) => !m.dinero).map((m) => m.clave) },
];

export const DUENO: Identidad = { id: null, nombre: "Julio César Ibarra", correo: null, rol: "Dirección", modulos: TODOS };

export const puede = (q: Identidad, ...ms: Modulo[]) => q.rol === "Dirección" || ms.some((m) => q.modulos.includes(m));
export const iniciales = (n: string) => n.trim().split(/\s+/).slice(0, 2).map((x) => x[0]?.toUpperCase() ?? "").join("") || "?";

/* ---------- Pantallas y rutas ---------- */
type Regla = Modulo[] | "todos" | "direccion";
// Gana el prefijo más largo. Lo que no esté aquí es sólo de la Dirección.
const RUTAS: [string, Regla][] = [
  ["/cuenta", "todos"], ["/api/cuenta", "todos"],
  ["/marketing", ["marketing"]], ["/estudio", ["estudio"]], ["/clientes", ["clientes"]], ["/diagnosticos", ["diagnosticos"]], ["/flujos", ["diagnosticos"]],
  ["/cotizaciones", ["cotizaciones"]], ["/proyectos", ["proyectos"]], ["/tareas", ["tareas"]], ["/finanzas", ["finanzas"]], ["/facturacion", ["facturacion"]], ["/agentes", ["agentes"]],
  ["/documentos/abordaje", ["clientes", "diagnosticos"]], ["/documentos/cotizacion", ["cotizaciones"]], ["/documentos/contrato", ["cotizaciones"]], ["/documentos/terminos", ["cotizaciones"]],
  ["/api/datos", "todos"], // la tabla se revisa adentro, con PERMISOS_TABLA
  ["/api/cotizaciones", ["cotizaciones"]], ["/api/dispositivo", ["cotizaciones"]],
  ["/api/mensualidades", ["facturacion", "finanzas"]], ["/api/hermes/jobs", ["estudio", "marketing", "agentes"]],
];
const bajo = (ruta: string, prefijo: string) => ruta === prefijo || ruta.startsWith(prefijo + "/");
export function puedeRuta(q: Identidad, ruta: string) {
  if (q.rol === "Dirección") return true;
  const r = RUTAS.filter(([p]) => bajo(ruta, p)).sort((a, b) => b[0].length - a[0].length)[0]?.[1];
  if (!r || r === "direccion") return false;
  return r === "todos" || puede(q, ...r);
}
/** A dónde llega cada quien al entrar: el tablero suma dinero, así que es de la Dirección. */
export const inicioDe = (q: Identidad) => (q.rol === "Dirección" ? "/" : (["clientes", "diagnosticos", "tareas", "cotizaciones", "proyectos", "marketing", "estudio", "agentes", "facturacion", "finanzas"] as Modulo[]).filter((m) => q.modulos.includes(m)).map((m) => `/${m}`)[0] ?? "/cuenta");

/* ---------- Tablas ---------- */
// lee: puede consultar · escribe: puede crear, cambiar y borrar (exige también lee) · crea: sólo puede agregar filas.
const P: Record<string, { lee: Modulo[]; escribe: Modulo[]; crea?: Modulo[] }> = {
  clientes: { lee: TODOS, escribe: ["clientes", "diagnosticos", "cotizaciones"] },
  contactos: { lee: ["clientes", "diagnosticos", "cotizaciones", "tareas", "agentes"], escribe: ["clientes", "diagnosticos"] },
  diagnosticos_expres: { lee: ["diagnosticos", "clientes"], escribe: ["diagnosticos"] },
  mapas_flujo: { lee: ["diagnosticos", "clientes", "proyectos"], escribe: ["diagnosticos"] },
  numeros_negocio: { lee: ["diagnosticos"], escribe: ["diagnosticos"] },
  cotizaciones: { lee: ["cotizaciones", "proyectos", "facturacion", "finanzas"], escribe: ["cotizaciones"] },
  cotizacion_lineas: { lee: ["cotizaciones", "proyectos", "facturacion", "finanzas"], escribe: ["cotizaciones"] },
  cotizacion_aperturas: { lee: ["cotizaciones"], escribe: ["cotizaciones"] },
  proyectos: { lee: ["proyectos", "cotizaciones", "tareas", "facturacion", "finanzas"], escribe: ["proyectos"], crea: ["cotizaciones"] },
  hitos: { lee: ["proyectos", "facturacion", "finanzas"], escribe: ["proyectos"], crea: ["cotizaciones"] },
  horas: { lee: ["proyectos", "finanzas"], escribe: ["proyectos"] },
  riesgos: { lee: ["proyectos"], escribe: ["proyectos"] },
  tareas: { lee: ["tareas", "clientes", "diagnosticos", "cotizaciones", "proyectos"], escribe: ["tareas", "clientes", "diagnosticos", "cotizaciones", "proyectos"] },
  piezas: { lee: ["marketing", "estudio"], escribe: ["marketing", "estudio"] },
  propuestas_ia: { lee: ["agentes"], escribe: ["agentes"] },
  corridas_agente: { lee: ["agentes"], escribe: [] },
  facturas: { lee: ["facturacion", "finanzas"], escribe: ["facturacion"] },
  movimientos: { lee: ["facturacion", "finanzas"], escribe: ["facturacion", "finanzas"] },
  mensualidades: { lee: ["facturacion", "finanzas"], escribe: ["facturacion"], crea: ["cotizaciones"] },
  configuracion: { lee: ["cotizaciones", "diagnosticos", "proyectos", "facturacion", "finanzas"], escribe: [] },
  balance_mensual: { lee: ["facturacion", "finanzas"], escribe: [] },
  saldos_cliente: { lee: ["facturacion", "finanzas"], escribe: [] },
};
export type Accion = "lee" | "crea" | "escribe";
export function puedeTabla(q: Identidad, tabla: string, a: Accion) {
  if (q.rol === "Dirección") return true;
  const p = P[tabla]; if (!p) return false;
  if (a === "lee") return puede(q, ...p.lee);
  if (a === "crea") return puede(q, ...p.escribe, ...(p.crea ?? []));
  return puede(q, ...p.escribe) && puede(q, ...p.lee);
}

/** Tablas que un ?select= de PostgREST trae anidadas: "*,cliente:clientes(nombre),hitos(*)" → ["clientes","hitos"].
 *  Sin esto, quien puede leer clientes podría pedir clientes?select=*,facturas(*) y ver el dinero.
 *  Devuelve null si el select no se puede interpretar completo. */
const AGREGADOS = new Set(["count", "sum", "avg", "min", "max"]);
export function anidadas(select: string): string[] | null {
  const s = select.replace(/"/g, "").replace(/\s+/g, "");
  const xs: string[] = [];
  const re = /([^,().:!]+)((?:![^,().:!]+)*)\(/g;
  for (const m of s.matchAll(re)) {
    const vacio = s[(m.index ?? 0) + m[0].length] === ")";
    if (!(AGREGADOS.has(m[1]) && vacio)) xs.push(m[1]);
    else xs.push("");
  }
  // Si queda algún paréntesis que no se entendió, no se adivina: se niega.
  return xs.length === (s.match(/\(/g) ?? []).length ? xs.filter(Boolean) : null;
}
