"use client";
import React, { useState } from "react";
import { C } from "@/lib/tokens";
import { PB } from "@/components/ui";
import { Alerta, Campo, MarcoAcceso } from "@/components/acceso";

export function CrearClave({ id, firma, quien }: { id: string; firma: string; quien: { nombre: string; correo: string } | null }) {
  const [clave, setClave] = useState(""), [otra, setOtra] = useState("");
  const [error, setError] = useState<string | null>(null), [enviando, setEnviando] = useState(false);
  if (!quien) return (
    <MarcoAcceso>
      <div style={{ fontWeight: 900, fontSize: 20, letterSpacing: "-0.01em" }}>Esta liga ya no sirve</div>
      <p style={{ fontSize: 14, color: C.niebla, lineHeight: 1.55, margin: "10px 0 18px" }}>Venció o ya se usó. Pide una nueva a quien te invitó. Si ya creaste tu contraseña, entra con tu correo.</p>
      <a href="/login?con=correo" style={{ fontSize: 14, color: C.papel, textDecoration: "underline", textUnderlineOffset: 4 }}>Ir a la entrada</a>
    </MarcoAcceso>
  );
  const enviar = async (e: React.FormEvent) => {
    e.preventDefault(); if (enviando) return;
    if (clave !== otra) { setError("Las dos contraseñas no son iguales."); return; }
    setEnviando(true); setError(null);
    try {
      const r = await fetch("/api/invitacion", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ u: id, t: firma, clave }) });
      const d = await r.json().catch(() => ({}));
      if (r.ok && d.ok) { try { localStorage.setItem("musashi-entrar", "correo"); } catch {} window.location.replace(d.next ?? "/"); return; }
      setError(d.error ?? "No se pudo guardar.");
    } catch { setError("Sin conexión. Intenta de nuevo."); }
    setEnviando(false);
  };
  return (
    <MarcoAcceso>
      <form onSubmit={enviar} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        <div>
          <div style={{ fontWeight: 900, fontSize: 20, letterSpacing: "-0.01em" }}>Hola, {quien.nombre.split(" ")[0]}</div>
          <p style={{ fontSize: 14, color: C.niebla, lineHeight: 1.55, margin: "8px 0 0" }}>Crea tu contraseña. Vas a entrar con <strong style={{ color: C.papel, overflowWrap: "anywhere" }}>{quien.correo}</strong>.</p>
        </div>
        <input type="email" autoComplete="username" value={quien.correo} readOnly hidden />
        <Campo etiqueta="CONTRASEÑA NUEVA" nota="Mínimo 10 caracteres. Cuatro palabras que no vayan juntas funcionan bien." type="password" autoComplete="new-password" required minLength={10} autoFocus value={clave} onChange={(e) => setClave(e.target.value)} />
        <Campo etiqueta="ESCRÍBELA OTRA VEZ" type="password" autoComplete="new-password" required value={otra} onChange={(e) => setOtra(e.target.value)} />
        {error && <Alerta>{error}</Alerta>}
        <PB type="submit" disabled={enviando || !clave || !otra} style={{ width: "100%", opacity: enviando || !clave || !otra ? 0.6 : 1 }}>{enviando ? "Guardando…" : "Crear contraseña y entrar"}</PB>
      </form>
    </MarcoAcceso>
  );
}
