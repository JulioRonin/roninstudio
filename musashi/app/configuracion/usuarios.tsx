"use client";
import React, { useCallback, useEffect, useState, type CSSProperties } from "react";
import { C, MONO } from "@/lib/tokens";
import { Input, PB, SB } from "@/components/ui";
import { useUI } from "@/components/shell";
import { MODULOS, PAQUETES, iniciales, nombreModulo, type Modulo, type Rol } from "@/lib/permisos";

/* Configuración → Usuarios y roles: alta de usuarios con permisos por módulo.
   Aquí nadie escribe la contraseña de otra persona: se crea una liga y cada quien pone la suya. */
type Usuario = { id: string; nombre: string; correo: string; rol: Rol; modulos: Modulo[]; activo: boolean; ultimo_acceso: string | null; creado_en: string; conClave: boolean };
type Liga = { nombre: string; url: string };

const mono: CSSProperties = { fontFamily: MONO, fontSize: 10, letterSpacing: "0.14em", color: C.tenue };
const caja: CSSProperties = { border: `1px solid ${C.borde}`, borderRadius: 18, padding: 18, display: "flex", flexDirection: "column", gap: 14 };
const txt: CSSProperties = { fontSize: 13.5, color: C.niebla, lineHeight: 1.55 };
const chip = (a: boolean): CSSProperties => ({ minHeight: 40, padding: "0 14px", borderRadius: 999, border: `1px solid ${a ? C.papel : "rgba(238,235,228,0.12)"}`, background: a ? C.papel : "transparent", color: a ? C.tinta : C.papel, fontSize: 12.5, fontWeight: a ? 600 : 400, cursor: "pointer" });
const cuando = (iso: string) => new Date(iso).toLocaleString("es-MX", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

async function api<T>(method: string, body?: object, qs = ""): Promise<T> {
  const r = await fetch(`/api/usuarios${qs}`, { method, cache: "no-store", headers: body ? { "Content-Type": "application/json" } : undefined, body: body ? JSON.stringify(body) : undefined });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(d.error ?? "No se pudo completar"), { falta: Boolean(d.falta) });
  return d as T;
}

/* ---------- Rol y módulos (alta y edición usan lo mismo) ---------- */
function Permisos({ rol, modulos, onChange }: { rol: Rol; modulos: Modulo[]; onChange: (p: { rol?: Rol; modulos?: Modulo[] }) => void }) {
  const igual = (xs: Modulo[]) => xs.length === modulos.length && xs.every((m) => modulos.includes(m));
  return (
    <>
      <fieldset style={{ border: "none", padding: 0, margin: 0, display: "flex", flexDirection: "column", gap: 8 }}>
        <legend style={{ ...mono, padding: 0, marginBottom: 8 }}>ROL</legend>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          {(["Colaborador", "Dirección"] as Rol[]).map((r) => <button key={r} type="button" aria-pressed={rol === r} onClick={() => onChange({ rol: r })} style={chip(rol === r)}>{r}</button>)}
        </div>
        <div style={{ fontSize: 12.5, color: C.tenue, lineHeight: 1.5 }}>{rol === "Dirección" ? "Ve y cambia todo: finanzas, facturación, configuración y usuarios." : "Entra sólo a los módulos marcados. No ve el dashboard ni la configuración."}</div>
      </fieldset>
      {rol === "Colaborador" && (
        <fieldset style={{ border: "none", padding: 0, margin: 0, display: "flex", flexDirection: "column", gap: 10 }}>
          <legend style={{ ...mono, padding: 0, marginBottom: 8 }}>MÓDULOS</legend>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            {PAQUETES.map((p) => <button key={p.nombre} type="button" aria-pressed={igual(p.modulos)} onClick={() => onChange({ modulos: p.modulos })} style={chip(igual(p.modulos))}>{p.nombre}</button>)}
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(230px,1fr))", gap: 8 }}>
            {MODULOS.map((m) => { const a = modulos.includes(m.clave); return (
              <label key={m.clave} style={{ display: "flex", gap: 10, alignItems: "flex-start", padding: "12px 14px", borderRadius: 14, border: `1px solid ${a ? C.borde2 : C.borde}`, background: a ? "rgba(238,235,228,0.05)" : "transparent", cursor: "pointer" }}>
                <input type="checkbox" checked={a} onChange={() => onChange({ modulos: a ? modulos.filter((x) => x !== m.clave) : [...modulos, m.clave] })} style={{ width: 18, height: 18, marginTop: 1, accentColor: C.oxido, flexShrink: 0 }} />
                <span><span style={{ display: "block", fontSize: 13.5 }}>{m.nombre}</span><span style={{ display: "block", fontSize: 12, color: C.tenue, lineHeight: 1.4, marginTop: 2 }}>{m.que}</span></span>
              </label>
            ); })}
          </div>
        </fieldset>
      )}
    </>
  );
}

/* ---------- Liga para que la persona cree su contraseña ---------- */
function LigaLista({ liga, onClose }: { liga: Liga; onClose: () => void }) {
  const { flash } = useUI();
  const mensaje = `Hola, ${liga.nombre.split(" ")[0]}. Este es tu acceso a Musashi. Abre la liga y crea tu contraseña; vence en 3 días y sirve una sola vez: ${liga.url}`;
  return (
    <div role="status" style={{ ...caja, borderColor: C.oxido, boxShadow: "0 0 28px rgba(176,81,57,0.22)" }}>
      <div style={mono}>LIGA DE {liga.nombre.toUpperCase()}</div>
      <div style={txt}>Mándasela sólo a esa persona. Con ella crea su propia contraseña. Vence en 3 días y sirve una sola vez.</div>
      <div style={{ fontFamily: MONO, fontSize: 11, color: C.papel, wordBreak: "break-all", background: C.p2, borderRadius: 12, padding: "10px 12px", userSelect: "all" }}>{liga.url}</div>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <PB small type="button" onClick={() => window.open(`https://wa.me/?text=${encodeURIComponent(mensaje)}`, "_blank", "noopener")}>Mandar por WhatsApp</PB>
        <SB small type="button" onClick={() => void navigator.clipboard.writeText(liga.url).then(() => flash("Liga copiada")).catch(() => flash("Selecciona la liga y cópiala"))}>Copiar liga</SB>
        <SB small type="button" onClick={onClose}>Listo</SB>
      </div>
    </div>
  );
}

const VACIO = { nombre: "", correo: "", rol: "Colaborador" as Rol, modulos: PAQUETES[0].modulos };

export function Usuarios() {
  const { flash, quien } = useUI();
  const [xs, setXs] = useState<Usuario[] | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [nuevo, setNuevo] = useState<typeof VACIO | null>(null);
  const [editando, setEditando] = useState<{ id: string; rol: Rol; modulos: Modulo[] } | null>(null);
  const [liga, setLiga] = useState<Liga | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);

  const cargar = useCallback(async () => {
    try { const d = await api<{ db: boolean; usuarios: Usuario[] }>("GET"); setXs(d.usuarios); setAviso(d.db ? null : "demo"); }
    catch (e) { setXs([]); setAviso((e as { falta?: boolean }).falta ? "falta" : (e as Error).message); }
  }, []);
  useEffect(() => { void cargar(); }, [cargar]);

  const hacer = async (f: () => Promise<string | void>) => {
    if (ocupado) return; setOcupado(true); setError(null);
    try { const m = await f(); if (m) flash(m); await cargar(); } catch (e) { setError((e as Error).message); } finally { setOcupado(false); }
  };
  const crear = (e: React.FormEvent) => { e.preventDefault(); if (!nuevo) return; void hacer(async () => { const d = await api<{ usuario: Usuario; liga: string }>("POST", nuevo); setLiga({ nombre: d.usuario.nombre, url: d.liga }); setNuevo(null); return "Usuario creado"; }); };
  const otraLiga = (u: Usuario) => { if (u.conClave && !window.confirm(`La contraseña actual de ${u.nombre} dejará de servir y se cerrarán sus sesiones. ¿Crear una liga nueva?`)) return; void hacer(async () => { const d = await api<{ usuario: Usuario; liga: string }>("POST", { id: u.id, liga: true }); setLiga({ nombre: u.nombre, url: d.liga }); }); };
  const activar = (u: Usuario) => { if (u.activo && !window.confirm(`${u.nombre} ya no podrá entrar y se cerrarán sus sesiones. Sus registros se quedan. ¿Desactivar?`)) return; void hacer(async () => { await api("PATCH", { id: u.id, activo: !u.activo }); return u.activo ? "Acceso desactivado" : "Acceso reactivado"; }); };
  const borrar = (u: Usuario) => { if (!window.confirm(`¿Borrar el alta de ${u.nombre}? Nunca ha entrado.`)) return; void hacer(async () => { await api("DELETE", undefined, `?id=${u.id}`); return "Alta borrada"; }); };
  const guardar = () => { if (editando) void hacer(async () => { await api("PATCH", editando); setEditando(null); return "Permisos guardados"; }); };

  const listo = aviso === null;
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      {aviso === "falta" && <div style={{ ...caja, borderColor: C.ambar }}><div style={mono}>FALTA UN PASO</div><div style={txt}>Abre el SQL Editor de Supabase y corre una sola vez el archivo <span style={{ fontFamily: MONO, fontSize: 12, color: C.papel }}>musashi/supabase/migrations/0007_usuarios.sql</span>. Después vuelve aquí para crear usuarios. Tu contraseña general sigue funcionando igual.</div></div>}
      {aviso === "demo" && <div style={caja}><div style={txt}>Musashi está en modo demo. Conecta la base de datos para crear usuarios.</div></div>}
      {aviso && aviso !== "falta" && aviso !== "demo" && <div role="alert" style={{ ...txt, color: "#E07A5F" }}>{aviso}</div>}

      {liga && <LigaLista liga={liga} onClose={() => setLiga(null)} />}
      {error && <div role="alert" style={{ fontSize: 13.5, color: "#E07A5F" }}>{error}</div>}

      {listo && !nuevo && <div><PB type="button" onClick={() => { setNuevo(VACIO); setEditando(null); setLiga(null); setError(null); }}>Nuevo usuario</PB></div>}
      {nuevo && (
        <form onSubmit={crear} style={caja}>
          <div style={{ fontWeight: 900, fontSize: 18, letterSpacing: "-0.01em" }}>Nuevo usuario</div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))", gap: 12 }}>
            <label style={{ display: "flex", flexDirection: "column", gap: 6 }}><span style={mono}>NOMBRE</span><Input required minLength={2} autoFocus autoComplete="off" value={nuevo.nombre} onChange={(e) => setNuevo({ ...nuevo, nombre: e.target.value })} style={{ width: "100%" }} /></label>
            <label style={{ display: "flex", flexDirection: "column", gap: 6 }}><span style={mono}>CORREO · CON ÉL VA A ENTRAR</span><Input required type="email" autoComplete="off" value={nuevo.correo} onChange={(e) => setNuevo({ ...nuevo, correo: e.target.value })} style={{ width: "100%" }} /></label>
          </div>
          <Permisos rol={nuevo.rol} modulos={nuevo.modulos} onChange={(p) => setNuevo({ ...nuevo, ...p })} />
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <PB type="submit" disabled={ocupado}>{ocupado ? "Creando…" : "Crear y obtener su liga"}</PB>
            <SB type="button" onClick={() => { setNuevo(null); setError(null); }}>Cancelar</SB>
          </div>
        </form>
      )}

      {/* La dirección entra con la contraseña general; no vive en la tabla. */}
      <div>
        <Fila ini={quien.id ? "RS" : iniciales(quien.nombre)} nombre={quien.id ? "Contraseña general" : quien.nombre} rol="DIRECCIÓN" que="Todos los módulos · entra con la contraseña general" estado="ACTIVO" claro />
        {xs === null && <div style={{ ...mono, padding: "16px 0" }}>CARGANDO…</div>}
        {(xs ?? []).map((u) => (
          <div key={u.id} style={{ borderBottom: "1px solid rgba(238,235,228,0.06)", opacity: u.activo ? 1 : 0.62 }}>
            <Fila sinLinea ini={iniciales(u.nombre)} nombre={u.nombre} rol={u.rol.toUpperCase()} que={<>{u.correo}<br />{u.rol === "Dirección" ? "Todos los módulos" : u.modulos.map(nombreModulo).join(", ") || "Sin módulos"}</>}
              estado={!u.activo ? "DESACTIVADO" : !u.conClave ? "FALTA QUE CREE SU CONTRASEÑA" : "ACTIVO"} color={!u.activo ? C.tenue : !u.conClave ? C.ambar : C.olivo} pie={u.ultimo_acceso ? `Último acceso: ${cuando(u.ultimo_acceso)}` : "Todavía no entra"} />
            {editando?.id === u.id ? (
              <div style={{ ...caja, margin: "0 0 14px" }}>
                <Permisos rol={editando.rol} modulos={editando.modulos} onChange={(p) => setEditando({ ...editando, ...p })} />
                <div style={{ display: "flex", gap: 8 }}><PB small type="button" disabled={ocupado} onClick={guardar}>Guardar permisos</PB><SB small type="button" onClick={() => setEditando(null)}>Cancelar</SB></div>
              </div>
            ) : (
              <div className="m-acciones" style={{ display: "flex", gap: 6, flexWrap: "wrap", padding: "0 0 14px 58px" }}>
                <SB small type="button" onClick={() => { setEditando({ id: u.id, rol: u.rol, modulos: u.modulos }); setNuevo(null); setError(null); }}>Cambiar permisos</SB>
                {u.activo && <SB small type="button" onClick={() => otraLiga(u)}>{u.conClave ? "Restablecer contraseña" : "Liga nueva"}</SB>}
                {u.id !== quien.id && <SB small type="button" onClick={() => activar(u)}>{u.activo ? "Desactivar" : "Reactivar"}</SB>}
                {!u.ultimo_acceso && <SB small type="button" onClick={() => borrar(u)}>Borrar</SB>}
              </div>
            )}
          </div>
        ))}
      </div>
      <div style={{ fontSize: 12.5, color: C.tenue, lineHeight: 1.5 }}>Los permisos se revisan en el servidor en cada consulta. Un cambio o una baja se aplica en menos de un minuto. Los avisos al celular siguen siendo sólo de la dirección.</div>
    </div>
  );
}

function Fila({ ini, nombre, rol, que, estado, color = C.olivo, pie, claro, sinLinea }: { ini: string; nombre: string; rol: string; que: React.ReactNode; estado: string; color?: string; pie?: string; claro?: boolean; sinLinea?: boolean }) {
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 14, alignItems: "center", padding: "14px 0", borderBottom: sinLinea ? "none" : "1px solid rgba(238,235,228,0.06)" }}>
      <span style={{ width: 44, height: 44, borderRadius: "50%", background: claro ? C.papel : C.p3, color: claro ? C.tinta : C.papel, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 900, fontSize: 13, flexShrink: 0 }}>{ini}</span>
      <div style={{ flex: "1 1 170px", minWidth: 0 }}><div style={{ fontSize: 14.5 }}>{nombre}</div><div style={{ ...mono, marginTop: 4 }}>{rol}</div></div>
      <div style={{ flex: "2 1 220px", minWidth: 0, fontSize: 13, color: C.niebla, lineHeight: 1.5, overflowWrap: "anywhere" }}>{que}</div>
      <div className="m-estado" style={{ flex: "0 1 auto", textAlign: "right" }}><div style={{ ...mono, color }}>{estado}</div>{pie && <div style={{ fontSize: 12, color: C.tenue, marginTop: 4 }}>{pie}</div>}</div>
    </div>
  );
}
