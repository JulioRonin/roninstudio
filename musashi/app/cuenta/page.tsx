"use client";
import React, { useState } from "react";
import Link from "next/link";
import { C } from "@/lib/tokens";
import { Glass, H2, Label, PB } from "@/components/ui";
import { PageHead, useUI } from "@/components/shell";
import { Alerta, Campo } from "@/components/acceso";
import { nombreModulo } from "@/lib/permisos";

export default function Cuenta() {
  const { quien, flash } = useUI();
  const [actual, setActual] = useState(""), [nueva, setNueva] = useState(""), [otra, setOtra] = useState("");
  const [error, setError] = useState<string | null>(null), [enviando, setEnviando] = useState(false);
  const guardar = async (e: React.FormEvent) => {
    e.preventDefault(); if (enviando) return;
    if (nueva !== otra) { setError("Las dos contraseñas nuevas no son iguales."); return; }
    setEnviando(true); setError(null);
    try {
      const r = await fetch("/api/cuenta", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ actual, nueva }) });
      const d = await r.json().catch(() => ({}));
      if (r.ok) { setActual(""); setNueva(""); setOtra(""); flash("Contraseña cambiada · se cerraron tus otras sesiones"); } else setError(d.error ?? "No se pudo guardar.");
    } catch { setError("Sin conexión. Intenta de nuevo."); }
    setEnviando(false);
  };
  return (
    <>
      <PageHead stage={3} eyebrow="MI CUENTA" title={quien.nombre} sub={quien.correo ?? "Entras con la contraseña general"} />
      <section style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,320px),1fr))", gap: 20, padding: "26px 32px 56px", alignItems: "start" }}>
        <Glass style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <H2 size={20}>Qué puedes usar</H2>
          <div><Label>ROL</Label><div style={{ fontSize: 15, marginTop: 6 }}>{quien.rol}</div></div>
          <div><Label>MÓDULOS</Label><div style={{ fontSize: 15, marginTop: 6, lineHeight: 1.6 }}>{quien.rol === "Dirección" ? "Todos" : quien.modulos.map(nombreModulo).join(", ") || "Ninguno todavía. Pide a la dirección que te marque alguno."}</div></div>
          {/* Recarga completa a propósito: la ruta borra la cookie. */}
          <div style={{ display: "flex", gap: 16, flexWrap: "wrap", fontSize: 14 }}>{quien.rol === "Dirección" && <Link href="/configuracion?sec=usuarios" style={{ color: C.papel, textDecoration: "underline", textUnderlineOffset: 4 }}>Usuarios y roles</Link>}<a href="/api/logout" style={{ color: C.papel, textDecoration: "underline", textUnderlineOffset: 4 }}>Cerrar sesión</a></div>
        </Glass>
        {quien.id && (
          <Glass delay="0.05s">
            <form onSubmit={guardar} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <H2 size={20}>Cambiar contraseña</H2>
              <Campo etiqueta="CONTRASEÑA ACTUAL" type="password" autoComplete="current-password" required value={actual} onChange={(e) => setActual(e.target.value)} />
              <Campo etiqueta="CONTRASEÑA NUEVA" nota="Mínimo 10 caracteres." type="password" autoComplete="new-password" required minLength={10} value={nueva} onChange={(e) => setNueva(e.target.value)} />
              <Campo etiqueta="ESCRÍBELA OTRA VEZ" type="password" autoComplete="new-password" required value={otra} onChange={(e) => setOtra(e.target.value)} />
              {error && <Alerta>{error}</Alerta>}
              <PB type="submit" disabled={enviando}>{enviando ? "Guardando…" : "Guardar contraseña"}</PB>
            </form>
          </Glass>
        )}
      </section>
    </>
  );
}
