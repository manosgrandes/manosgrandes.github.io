// Edge Function "enviar-recordatorios": la llama pg_cron cada minuto
// (ver supabase/migracion-003-avisos-push.sql) y envía el aviso push
// "¡Hora de cepillarse!" a los dispositivos cuya hora coincide.
//
// Secretos (Supabase > Edge Functions > Secrets):
//   VAPID_PUBLICA   clave pública VAPID (la misma de js/config.js)
//   VAPID_PRIVADA   clave privada VAPID (nunca va en el sitio)
//   VAPID_CONTACTO  mailto:correo@ejemplo.com (lo exige el estándar)
//   CRON_SECRETO    el mismo valor guardado en Vault como avisos_cron_secreto
// SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY los pone Supabase solo.
//
// Publicar SIN verificación JWT: la protege el encabezado x-cron-secreto.

import webpush from 'npm:web-push@3.6.7';
import { createClient } from 'npm:@supabase/supabase-js@2.119.2';

const MENSAJES = {
  manana: [
    { titulo: '☀️ ¡Buenos días! Hora de cepillarse', cuerpo: 'Dientín te espera: dos minutos, crema con flúor y un adulto que repase.' },
    { titulo: '🦷 ¡A cepillar antes de salir!', cuerpo: 'Arriba, abajo, muelas y lengua. ¡Tus dientes te lo agradecen!' },
    { titulo: '🪥 ¡Cepillín cepillán!', cuerpo: 'Dos minutitos y listos para un gran día. ¿Empezamos?' },
  ],
  noche: [
    { titulo: '🌙 ¡El cepillado más importante!', cuerpo: 'Antes de dormir, adiós a las bacterias. Dos minutos con un adulto que repase.' },
    { titulo: '🦷 Dientín dice: ¡a cepillarse!', cuerpo: 'Después de cepillarte, nada de comer ni beber (solo agua). ¡Dulces sueños!' },
    { titulo: '⭐ ¡Gana tu estrella de la noche!', cuerpo: 'Cepíllate dos minutos y pinta tu estrella en el calendario.' },
  ],
} as const;

const elegir = <T,>(lista: readonly T[]) => lista[Math.floor(Math.random() * lista.length)];

Deno.serve(async (req) => {
  const secreto = Deno.env.get('CRON_SECRETO');
  if (!secreto || req.headers.get('x-cron-secreto') !== secreto) {
    return new Response('No autorizado', { status: 401 });
  }

  webpush.setVapidDetails(
    Deno.env.get('VAPID_CONTACTO') ?? 'mailto:avisos@example.com',
    Deno.env.get('VAPID_PUBLICA')!,
    Deno.env.get('VAPID_PRIVADA')!,
  );

  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
    auth: { persistSession: false },
  });

  const { data: pendientes, error } = await db.rpc('avisos_pendientes');
  if (error) return new Response(error.message, { status: 500 });

  const vencidas: string[] = [];
  let enviados = 0;
  await Promise.all((pendientes ?? []).map(async (s: { endpoint: string; p256dh: string; auth: string; momento: 'manana' | 'noche' }) => {
    const m = elegir(MENSAJES[s.momento]);
    const carga = JSON.stringify({ titulo: m.titulo, cuerpo: m.cuerpo, momento: s.momento, url: './#/app/recordatorios' });
    try {
      await webpush.sendNotification(
        { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
        carga,
        { TTL: 60 * 30, urgency: 'high', topic: 'cepillado' },
      );
      enviados++;
    } catch (e) {
      // 404/410: el usuario desinstaló la app o quitó el permiso. Se borra.
      const code = (e as { statusCode?: number }).statusCode;
      if (code === 404 || code === 410) vencidas.push(s.endpoint);
      else console.error('Fallo al enviar', code, (e as Error).message);
    }
  }));

  if (vencidas.length) await db.from('suscripciones_push').delete().in('endpoint', vencidas);

  return Response.json({ enviados, borrados: vencidas.length });
});
