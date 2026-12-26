# Mono Atelier: paquete para el sitio de Ronin Studio

Es el sitio de Mono Atelier completo, para montarlo como sección de la página
de Ronin Studio (por ejemplo `roninstudio.com.mx/mono-atelier/`).

| Carpeta | Qué es |
|---|---|
| `listo/` | El sitio ya compilado. Se copia tal cual y funciona en cualquier subcarpeta. |
| `codigo/` | El código fuente, un proyecto de Vite independiente. |
| `logo-mono-atelier.svg` | El logotipo en vectores, por si se usa en el menú o en una tarjeta. |

Es HTML, CSS y TypeScript, sin React ni Tailwind. Todas las rutas son relativas.

## Cómo montarlo

1. Copia **el contenido de** `listo/` a la carpeta pública del sitio de Ronin
   Studio, en `mono-atelier/` (en Next.js o Vite: `public/mono-atelier/`).
2. La dirección debe terminar en diagonal: `/mono-atelier/`. Sin ella, las
   rutas relativas se rompen. Redirige `/mono-atelier` a `/mono-atelier/`.
3. Next.js no sirve el `index.html` de una subcarpeta de `public` por sí solo:
   hay que reescribir `/mono-atelier/` a `/mono-atelier/index.html`, y lo mismo
   con `cuenta/`, `ar/`, `terminos/` y `privacidad/`. Con `trailingSlash: true`
   se evita que Next quite la diagonal.
4. Enlaza la sección desde el menú de Ronin Studio.

**Va como página propia, no pegado dentro de otra.** Tiene su propio menú fijo,
su pie y estilos globales (`body`, `h2`, `.nav`), que chocarían con los de
Ronin Studio. La portada usa `position: sticky` y no funciona dentro de un
contenedor con `overflow: hidden`.

## Para que lleguen las solicitudes y funcionen las cuentas

`listo/` está compilado **sin** conexión a la base de datos. Así, el formulario
manda la solicitud por WhatsApp, no se enseña el precio estimado y "Mi cuenta"
dice que aún no está activo. Para conectarlo hay que compilar:

```
cd codigo
cp .env.example .env.local     # y llena las dos variables
npm install
npm run build                  # deja el sitio en codigo/dist
```

Son `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY`, las mismas del proyecto
`monoatelier_os` en Vercel. Son públicas; **nunca** pongas aquí la
`service_role`. Después usa `codigo/dist` en lugar de `listo/`.

Además, en el Supabase de Mono Atelier:

- Authentication → URL Configuration → Redirect URLs: agrega la dirección nueva
  terminada en `/mono-atelier/cuenta/`.
- Deben estar corridas las migraciones `20261217_solicitudes_web.sql`,
  `20261218_estimador_web.sql` y `20261219_cuentas_cliente.sql` (están en el
  repo `monoatelier-os`).

Las solicitudes siguen llegando a la plataforma, en *Solicitudes*.

## Realidad aumentada

- El servidor tiene que entregar `.usdz` como `model/vnd.usdz+zip` (si no, el
  iPhone no lo abre) y `.glb` como `model/gltf-binary`. En Vercel:

```json
{
  "headers": [
    { "source": "/mono-atelier/assets/(.*)\\.usdz", "headers": [{ "key": "Content-Type", "value": "model/vnd.usdz+zip" }] },
    { "source": "/mono-atelier/assets/(.*)\\.glb", "headers": [
      { "key": "Content-Type", "value": "model/gltf-binary" },
      { "key": "Access-Control-Allow-Origin", "value": "*" }] }
  ]
}
```

- En Android el archivo lo descargan los servidores de Google: funciona sólo en
  un sitio público con https, no en vistas previas protegidas.
- El código QR se arma solo con la dirección donde esté montado.

## Enlaces fijos

"Acceso del equipo" y el visor 3D de los proyectos de cada cliente apuntan a
`https://monoatelieros.vercel.app`. Si la plataforma cambia de dominio, búscalo
y cámbialo en `codigo/sitio`.

## Pendiente antes de anunciarlo

- Términos y aviso de privacidad están marcados como borrador (recuadro rojo).
- Probar la realidad aumentada en un iPhone y en un Android reales.
- Las medidas del bar en 3D están estimadas sobre la foto.
- Si el sitio también queda publicado en `monoatelieros.vercel.app/sitio/`,
  conviene elegir una sola dirección oficial para que Google no vea dos copias.
- Las fotos son proyectos reales de Mono Atelier. No se incluyen las que
  enseñan nombres o logotipos de clientes.
