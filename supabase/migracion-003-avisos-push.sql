-- =====================================================================
-- Migración 003 — Avisos push de "¡Hora de cepillarse!"
-- Ejecutar UNA vez en Supabase > SQL Editor (es seguro repetirla).
--
-- · Guarda la suscripción push de cada dispositivo con sus dos horas
--   (mañana y noche) y su zona horaria.
-- · No requiere cuenta: el modo local también puede recibir avisos.
--   El "endpoint" de la suscripción es una URL secreta e imposible de
--   adivinar; quien la conoce es el dueño del dispositivo.
-- · Nadie lee la tabla desde el navegador: solo las funciones de abajo
--   y la Edge Function "enviar-recordatorios" (con la clave de servicio).
-- · Antes de programar el envío (parte final), crea en Vault el secreto
--   "avisos_cron_secreto" (ver README, sección "Avisos push").
-- =====================================================================

create table if not exists public.suscripciones_push (
  endpoint     text primary key check (endpoint like 'https://%' and length(endpoint) < 1000),
  p256dh       text not null check (length(p256dh) < 200),
  auth         text not null check (length(auth) < 100),
  manana       text not null default '07:00' check (manana ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  noche        text not null default '19:30' check (noche  ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  zona         text not null default 'America/Bogota' check (length(zona) < 60),
  usuario_id   uuid references auth.users on delete cascade,
  ultimo_envio timestamptz,
  creado       timestamptz not null default now()
);
alter table public.suscripciones_push enable row level security;
-- Sin políticas a propósito: el acceso es solo por las funciones security definer.

-- Guarda o actualiza la suscripción del dispositivo (anónimo o con cuenta).
create or replace function public.guardar_suscripcion_push(
  p_endpoint text, p_p256dh text, p_auth text, p_manana text, p_noche text, p_zona text)
returns void language plpgsql security definer set search_path = public as $$
declare v_zona text := p_zona;
begin
  -- Zona desconocida: se usa la de Colombia en lugar de fallar.
  if v_zona is null or not exists (select 1 from pg_timezone_names where name = v_zona) then
    v_zona := 'America/Bogota';
  end if;
  insert into public.suscripciones_push (endpoint, p256dh, auth, manana, noche, zona, usuario_id)
  values (p_endpoint, p_p256dh, p_auth, p_manana, p_noche, v_zona, auth.uid())
  on conflict (endpoint) do update
    set p256dh = excluded.p256dh, auth = excluded.auth, manana = excluded.manana,
        noche = excluded.noche, zona = excluded.zona,
        usuario_id = coalesce(excluded.usuario_id, suscripciones_push.usuario_id);
end $$;

-- Borra la suscripción del dispositivo (al apagar los avisos).
create or replace function public.borrar_suscripcion_push(p_endpoint text)
returns void language sql security definer set search_path = public as $$
  delete from public.suscripciones_push where endpoint = p_endpoint;
$$;

revoke all on function public.guardar_suscripcion_push(text, text, text, text, text, text) from public;
revoke all on function public.borrar_suscripcion_push(text) from public;
grant execute on function public.guardar_suscripcion_push(text, text, text, text, text, text) to anon, authenticated;
grant execute on function public.borrar_suscripcion_push(text) to anon, authenticated;

-- Suscripciones a las que les toca aviso en este minuto (hora local de cada una).
-- Las marca como enviadas para no repetir si el cron se ejecuta dos veces.
-- Solo la usa la Edge Function con la clave de servicio.
create or replace function public.avisos_pendientes()
returns table (endpoint text, p256dh text, auth text, momento text)
language plpgsql security definer set search_path = public as $$
#variable_conflict use_column
begin
  return query
  with enviados as (
    update public.suscripciones_push s
       set ultimo_envio = now()
     where to_char(now() at time zone s.zona, 'HH24:MI') in (s.manana, s.noche)
       and (s.ultimo_envio is null or s.ultimo_envio < now() - interval '2 minutes')
    returning s.endpoint, s.p256dh, s.auth,
              case when to_char(now() at time zone s.zona, 'HH24:MI') = s.manana then 'manana' else 'noche' end as momento)
  select e.endpoint, e.p256dh, e.auth, e.momento from enviados e;
end $$;
revoke all on function public.avisos_pendientes() from public, anon, authenticated;
grant execute on function public.avisos_pendientes() to service_role;

-- ---------------------------------------------------------------------
-- Envío automático cada minuto (pg_cron + pg_net llaman a la Edge Function).
-- Requiere: Edge Function "enviar-recordatorios" publicada y el secreto
-- "avisos_cron_secreto" creado en Vault con el mismo valor que el secreto
-- CRON_SECRETO de la Edge Function.
-- ---------------------------------------------------------------------
create extension if not exists pg_cron;
create extension if not exists pg_net;

select cron.unschedule('enviar-recordatorios')
 where exists (select 1 from cron.job where jobname = 'enviar-recordatorios');

select cron.schedule('enviar-recordatorios', '* * * * *', $cron$
  select net.http_post(
    url := 'https://fuwwyhlxhlnxjiemvqsr.supabase.co/functions/v1/enviar-recordatorios',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-cron-secreto', (select decrypted_secret from vault.decrypted_secrets where name = 'avisos_cron_secreto')),
    body := '{}'::jsonb,
    timeout_milliseconds := 20000);
$cron$);
