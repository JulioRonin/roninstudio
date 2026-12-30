import type { Metadata, Viewport } from "next";
import "./globals.css";
import { cookies } from "next/headers";
import { Shell } from "@/components/shell";
import { identidad } from "@/lib/identidad";
import { COOKIE } from "@/lib/sesion";

export const metadata: Metadata = {
  title: "Musashi · Ronin Studio",
  description: "Plataforma interna de Ronin Studio: clientes, diagnósticos, proyectos, finanzas, agentes y marketing.",
  robots: { index: false, follow: false },
  applicationName: "Musashi",
  appleWebApp: { capable: true, title: "Musashi", statusBarStyle: "black-translucent" },
  icons: { icon: [{ url: "/icon.svg", type: "image/svg+xml" }, { url: "/icon-192.png", sizes: "192x192" }], apple: "/apple-touch-icon.png" },
  formatDetection: { telephone: false },
};
export const viewport: Viewport = { themeColor: "#0C0F14", width: "device-width", initialScale: 1, viewportFit: "cover" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // Quién entró: el menú muestra sólo lo suyo. El permiso de verdad se revisa en el middleware y en cada ruta.
  const quien = await identidad((await cookies()).get(COOKIE)?.value);
  return (
    <html lang="es">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@100..125,300..900&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet" />
      </head>
      <body>
        <Shell quien={quien ?? undefined}>{children}</Shell>
      </body>
    </html>
  );
}
