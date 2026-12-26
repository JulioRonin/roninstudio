import { defineConfig } from 'vite';
import { resolve } from 'node:path';

const p = (r: string) => resolve(import.meta.dirname, 'sitio', r);

export default defineConfig({
  root: 'sitio',
  envDir: '..',            // el .env.local va junto a este archivo
  base: './',              // rutas relativas: funciona en cualquier subcarpeta
  build: {
    outDir: '../dist',
    emptyOutDir: true,
    rollupOptions: {
      input: [p('index.html'), p('cuenta/index.html'), p('ar/index.html'), p('terminos/index.html'), p('privacidad/index.html')],
    },
  },
});
