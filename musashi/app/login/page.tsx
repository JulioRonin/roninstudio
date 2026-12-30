"use client";
import React, { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { C } from "@/lib/tokens";
import { Eyebrow, PB } from "@/components/ui";
import { Alerta, Campo, MarcoAcceso } from "@/components/acceso";

/* Dos entradas: la contraseña general de la dirección (como siempre) o el correo de cada usuario.
   El navegador recuerda cuál se usó la última vez. */
function Acceso() {
  const sp = useSearchParams();
  const [conCorreo, setConCorreo] = useState(false);
  const [correo, setCorreo] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  useEffect(() => { try { if (sp.get("con") === "correo" || localStorage.getItem("musashi-entrar") === "correo") setConCorreo(true); } catch {} }, [sp]);
  const listo = Boolean(password && (!conCorreo || correo));

  const entrar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!listo || enviando) return;
    setEnviando(true); setError(null);
    try {
      const r = await fetch("/api/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ correo: conCorreo ? correo : "", password, next: sp.get("next") }) });
      const d = await r.json().catch(() => ({}));
      if (r.ok && d.ok) { try { localStorage.setItem("musashi-entrar", conCorreo ? "correo" : "general"); } catch {} window.location.href = d.next ?? "/"; return; }
      setError(d.error ?? "No se pudo entrar.");
      setPassword("");
    } catch { setError("Sin conexión. Intenta de nuevo."); }
    setEnviando(false);
  };

  return (
    <MarcoAcceso>
      <form onSubmit={entrar} style={{ display: "flex", flexDirection: "column", gap: 18 }}>
        <Eyebrow>{conCorreo ? "ACCESO DEL EQUIPO" : "ACCESO"}</Eyebrow>
        {conCorreo && <Campo etiqueta="CORREO" type="email" autoComplete="username" autoFocus value={correo} onChange={(e) => setCorreo(e.target.value)} />}
        <Campo key={conCorreo ? "c" : "g"} etiqueta={conCorreo ? "CONTRASEÑA" : "CONTRASEÑA GENERAL"} type="password" autoComplete="current-password" autoFocus={!conCorreo} value={password} onChange={(e) => setPassword(e.target.value)} aria-invalid={!!error} />
        {error && <Alerta>{error}</Alerta>}
        <PB type="submit" disabled={!listo || enviando} style={{ width: "100%", opacity: !listo || enviando ? 0.6 : 1 }}>{enviando ? "Entrando…" : "Entrar"}</PB>
        <button type="button" onClick={() => { setConCorreo(!conCorreo); setError(null); setPassword(""); }} style={{ minHeight: 44, background: "none", border: "none", padding: 0, color: C.papel, fontSize: 13.5, textDecoration: "underline", textUnderlineOffset: 4, cursor: "pointer", textAlign: "left" }}>{conCorreo ? "Entrar con la contraseña general" : "Entrar con mi correo"}</button>
        <div style={{ fontSize: 12, color: C.tenue, lineHeight: 1.5 }}>La sesión dura 30 días en este navegador.{conCorreo ? " Si olvidaste tu contraseña, pide una liga nueva a la dirección." : ""}</div>
      </form>
    </MarcoAcceso>
  );
}

export default function Page() {
  return <Suspense fallback={null}><Acceso /></Suspense>;
}
