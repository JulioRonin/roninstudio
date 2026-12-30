-- Musashi · usuarios del equipo con permisos por módulo.
-- Se corre una vez en el SQL Editor de Supabase, después de 0006.
-- La contraseña general (MUSASHI_PASSWORD) sigue siendo la llave de la dirección y no depende de esta tabla.
-- Aquí nunca se guarda una contraseña: sólo su huella (scrypt), que no se puede revertir.
begin;
create table usuarios (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  correo text not null unique check (correo = lower(correo)),
  rol text not null default 'Colaborador' check (rol in ('Dirección', 'Colaborador')),
  modulos text[] not null default '{}',                 -- sólo cuenta para Colaborador; Dirección entra a todo
  clave_hash text,                                      -- vacío hasta que la persona crea su contraseña con la liga
  version int not null default 1,                       -- sube al cambiar la contraseña, pedir otra liga o desactivar: cierra las sesiones abiertas
  activo boolean not null default true,
  fallos int not null default 0,
  bloqueado_hasta timestamptz,
  ultimo_acceso timestamptz,
  creado_en timestamptz not null default now()
);
alter table usuarios enable row level security;
revoke all on usuarios from anon, authenticated;
commit;
