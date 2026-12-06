-- =====================================================================
-- Migración 005 — Los mensajes de Contacto también llegan por correo
-- Ejecutar UNA vez en Supabase > SQL Editor (es seguro repetirla).
--
-- · Cada mensaje nuevo de la tabla "contacto" llama a la Edge Function
--   "avisar-contacto", que lo reenvía por correo con Brevo.
-- · El mensaje se guarda igual que antes (sigue en Administración). Si el
--   correo falla, el envío del formulario NO falla.
-- · Freno contra abuso: si llegan más de 30 mensajes en una hora, los
--   siguientes se guardan pero no se reenvían por correo (Brevo gratis
--   permite 300 correos al día).
-- · Requiere: la Edge Function "avisar-contacto" publicada y el secreto
--   "avisos_cron_secreto" en Vault (ya existe si se activaron los avisos
--   push; ver README, sección "Mensajes de contacto por correo").
-- =====================================================================

create extension if not exists pg_net;

create or replace function public.avisar_contacto() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from public.contacto where creado > now() - interval '1 hour') > 30 then
    return new;
  end if;
  perform net.http_post(
    url := 'https://fuwwyhlxhlnxjiemvqsr.supabase.co/functions/v1/avisar-contacto',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-cron-secreto', (select decrypted_secret from vault.decrypted_secrets where name = 'avisos_cron_secreto')),
    body := jsonb_build_object(
      'id', new.id, 'nombre', new.nombre, 'correo', new.correo, 'perfil', new.perfil,
      'mensaje', new.mensaje, 'boletin', new.boletin, 'creado', new.creado),
    timeout_milliseconds := 10000);
  return new;
exception when others then
  -- Nunca bloquear el formulario por un problema con el correo.
  raise warning 'avisar_contacto: %', sqlerrm;
  return new;
end $$;

revoke all on function public.avisar_contacto() from public, anon, authenticated;

drop trigger if exists contacto_por_correo on public.contacto;
create trigger contacto_por_correo
  after insert on public.contacto
  for each row execute function public.avisar_contacto();
