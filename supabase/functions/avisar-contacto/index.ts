// Edge Function "avisar-contacto": la llama la base de datos cada vez que
// alguien envía el formulario de Contacto (ver supabase/migracion-005-contacto-por-correo.sql)
// y reenvía el mensaje por correo con Brevo al buzón del proyecto.
//
// Secretos (Supabase > Edge Functions > Secrets):
//   BREVO_API_KEY       clave de API de Brevo (SMTP & API > API Keys). No es la SMTP key.
//   CONTACTO_DESTINO    correo que recibe los mensajes (p. ej. el de la autora).
//   CONTACTO_REMITENTE  remitente verificado en Brevo (el mismo de los correos de cuentas).
//   CRON_SECRETO        ya existe para los avisos push; se reutiliza aquí.
//
// Publicar SIN verificación JWT: la protege el encabezado x-cron-secreto.
// Al responder el correo, la respuesta va directo a quien escribió (replyTo).

type Mensaje = { id: number; nombre: string; correo: string; perfil: string; mensaje: string; boletin: boolean; creado: string };

const esc = (t: unknown) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const correoValido = (c: string) => /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(c);

function html(m: Mensaje) {
  const fecha = new Date(m.creado).toLocaleString('es-CO', { timeZone: 'America/Bogota', dateStyle: 'long', timeStyle: 'short' });
  return `<!doctype html><html lang="es"><body style="margin:0;background:#F6F2FC;font-family:Arial,Helvetica,sans-serif;color:#26304F">
  <div style="max-width:560px;margin:24px auto;background:#fff;border-radius:16px;padding:28px">
    <h1 style="margin:0 0 4px;font-size:20px">Nuevo mensaje de contacto</h1>
    <p style="margin:0 0 20px;color:#6A6589;font-size:14px">Manos Grandes, Dientes Chiquitos · ${esc(fecha)}</p>
    <table style="width:100%;border-collapse:collapse;font-size:15px">
      <tr><td style="padding:6px 0;color:#6A6589;width:110px">Nombre</td><td style="padding:6px 0"><strong>${esc(m.nombre)}</strong></td></tr>
      <tr><td style="padding:6px 0;color:#6A6589">Correo</td><td style="padding:6px 0">${esc(m.correo)}</td></tr>
      <tr><td style="padding:6px 0;color:#6A6589">Es</td><td style="padding:6px 0">${esc(m.perfil)}</td></tr>
      <tr><td style="padding:6px 0;color:#6A6589">Boletín</td><td style="padding:6px 0">${m.boletin ? 'Sí quiere recibir novedades' : 'No'}</td></tr>
    </table>
    <div style="margin-top:18px;padding:16px;background:#F6F2FC;border-radius:12px;font-size:15px;line-height:1.5;white-space:pre-wrap">${esc(m.mensaje)}</div>
    <p style="margin:20px 0 0;color:#6A6589;font-size:13px">Responde este correo para contestarle directamente. El mensaje también queda en Administración.</p>
  </div></body></html>`;
}

Deno.serve(async (req) => {
  const secreto = Deno.env.get('CRON_SECRETO');
  if (!secreto || req.headers.get('x-cron-secreto') !== secreto) {
    return new Response('No autorizado', { status: 401 });
  }
  const clave = Deno.env.get('BREVO_API_KEY');
  const destino = Deno.env.get('CONTACTO_DESTINO');
  const remitente = Deno.env.get('CONTACTO_REMITENTE');
  if (!clave || !destino || !remitente) return new Response('Faltan secretos de correo', { status: 500 });

  let m: Mensaje;
  try { m = await req.json(); } catch { return new Response('Cuerpo inválido', { status: 400 }); }

  const correo = {
    sender: { name: 'Manos Grandes, Dientes Chiquitos', email: remitente },
    to: [{ email: destino }],
    ...(correoValido(m.correo) ? { replyTo: { email: m.correo, name: m.nombre.slice(0, 80) } } : {}),
    subject: `Contacto: ${m.nombre.slice(0, 60)} (${m.perfil || 'Otro'})`,
    htmlContent: html(m),
    textContent: `Nuevo mensaje de contacto\n\nNombre: ${m.nombre}\nCorreo: ${m.correo}\nEs: ${m.perfil}\nBoletín: ${m.boletin ? 'Sí' : 'No'}\n\n${m.mensaje}`,
    tags: ['contacto'],
  };

  const r = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: { 'api-key': clave, 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(correo),
  });
  if (!r.ok) {
    const detalle = await r.text();
    console.error('Brevo rechazó el correo', r.status, detalle);
    return new Response(`Brevo ${r.status}: ${detalle}`, { status: 502 });
  }
  return Response.json({ enviado: true, id: m.id });
});
