-- Migración 004: nombre de la persona en los correos de la cuenta.
--
-- Las plantillas de supabase/plantillas-correo saludan con {{ .Data.nombre }},
-- que Supabase toma de auth.users.raw_user_meta_data. Este script:
--   1. Copia el nombre de public.perfiles a esos datos en las cuentas que ya existen.
--   2. Lo mantiene igual cuando la persona cambia su nombre en el perfil.
-- Se puede ejecutar varias veces sin problema.

update auth.users u
set raw_user_meta_data = coalesce(u.raw_user_meta_data, '{}'::jsonb) || jsonb_build_object('nombre', p.nombre)
from public.perfiles p
where p.id = u.id
  and coalesce(p.nombre, '') <> ''
  and (u.raw_user_meta_data->>'nombre') is distinct from p.nombre;

create or replace function public.sincronizar_nombre_correo()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  update auth.users
  set raw_user_meta_data = coalesce(raw_user_meta_data, '{}'::jsonb) || jsonb_build_object('nombre', new.nombre)
  where id = new.id;
  return new;
end $$;

revoke execute on function public.sincronizar_nombre_correo() from public, anon, authenticated;

drop trigger if exists perfiles_nombre_correo on public.perfiles;
create trigger perfiles_nombre_correo
  after update of nombre on public.perfiles
  for each row when (new.nombre is distinct from old.nombre)
  execute function public.sincronizar_nombre_correo();
