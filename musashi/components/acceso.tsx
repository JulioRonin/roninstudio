"use client";
import React, { type ReactNode } from "react";
import { C, MONO } from "@/lib/tokens";
import { Glass, Input, RGlyph } from "@/components/ui";

/* Marco de las pantallas de acceso: entrar y crear contraseña. */
export function MarcoAcceso({ children }: { children: ReactNode }) {
  return (
    <main style={{ minHeight: "100vh", background: C.tinta, color: C.papel, display: "flex", alignItems: "center", justifyContent: "center", padding: 16, position: "relative", overflow: "hidden", isolation: "isolate" }}>
      <div style={{ position: "absolute", zIndex: -1, left: "calc(50% - 310px)", top: "calc(45% - 210px)", width: 620, height: 420, borderRadius: "50%", background: "radial-gradient(closest-side,rgba(176,81,57,.38),rgba(176,81,57,0))", filter: "blur(30px)", animation: "drift 14s ease-in-out infinite", pointerEvents: "none" }} />
      <Glass radius={28} pad={32} style={{ width: "100%", maxWidth: 420 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 20 }}>
          <RGlyph size={34} active={2} />
          <div>
            <div style={{ fontWeight: 900, fontSize: 26, letterSpacing: "-0.02em", textTransform: "uppercase", lineHeight: 1 }}>Musashi</div>
            <div style={{ fontFamily: MONO, fontSize: 10, letterSpacing: "0.14em", color: C.tenue, marginTop: 4 }}>RONIN STUDIO · PLATAFORMA INTERNA</div>
          </div>
        </div>
        {children}
      </Glass>
    </main>
  );
}

export function Campo({ etiqueta, nota, ...rest }: { etiqueta: string; nota?: string } & React.ComponentProps<typeof Input>) {
  return (
    <label style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      <span style={{ fontFamily: MONO, fontSize: 10, letterSpacing: "0.14em", color: C.niebla }}>{etiqueta}</span>
      <Input {...rest} style={{ width: "100%" }} />
      {nota && <span style={{ fontSize: 12, color: C.tenue, lineHeight: 1.45 }}>{nota}</span>}
    </label>
  );
}
export const Alerta = ({ children }: { children: ReactNode }) => <div role="alert" style={{ fontSize: 13, color: "#E07A5F", lineHeight: 1.45 }}>{children}</div>;
