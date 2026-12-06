// Service worker: permite usar el sitio sin internet (juegos, cuentos, guías).
// Al cambiar archivos del sitio, sube el número de VERSION para que se actualicen.

const VERSION = 'mgdc-v98'
const ARCHIVOS = [
  './', 'index.html', 'manifest.webmanifest', 'css/base.css', 'css/landing.css', 'css/login.css', 'css/modulos.css',
  'css/sistema.css', 'css/movil.css', 'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png', 'icons/badge-96.png',
  'icons/cepillo.svg', 'img/sofi.webp', 'img/sofi-cuerpo.webp', 'img/sofi-brazo.webp', 'img/sofi-cara.webp', 'img/sofi-busto.webp', 'img/sofi-busto-cuerpo.webp', 'img/sofi-busto-mano.webp', 'img/sofi-busto-ojos.webp', 'img/dientin.webp', 'img/dientin-cuerpo.webp', 'img/dientin-mano.webp', 'img/sofi-ojos.webp', 'img/dientin-ojos.webp', 'img/enfermera-espalda.webp', 'img/enfermera-perfil.webp', 'img/enfermera-perfil-ojos.webp', 'video/ninos-diente.webp', 'js/app.js', 'js/capas/landing/landing.js', 'js/capas/landing/motor.js', 'js/capas/landing/ciudad.js',
  'js/capas/landing/tunel.js', 'js/capas/landing/recorrido.js', 'js/capas/landing/resto.js', 'js/capas/landing/dibujos.js', 'js/capas/landing/edades.js',
  'js/capas/login/fondo.js', 'js/capas/login/login.js', 'js/capas/login/nueva-clave.js', 'js/capas/publico/privacidad.js', 'js/capas/sistema/inicio.js', 'js/capas/sistema/modulos.js',
  'js/capas/sistema/shell.js', 'js/capas/sistema/guia.js', 'js/config.js', 'js/modulos/admin/index.js', 'js/modulos/contacto/index.js',
  'js/modulos/cuenta/index.js', 'js/modulos/cuentos/datos.js', 'js/modulos/cuentos/editor.js', 'js/modulos/cuentos/importer.js',
  'js/modulos/cuentos/index.js', 'js/modulos/cuentos/lector.js', 'js/modulos/docentes/index.js', 'js/modulos/foro/index.js',
  'js/modulos/guias/articulo.js', 'js/modulos/guias/datos.js', 'js/modulos/guias/index.js', 'js/modulos/juegos/games/alimentos.js', 'js/modulos/juegos/games/atrapa.js', 'js/modulos/juegos/games/pasos.js', 'js/modulos/juegos/games/sombras.js', 'js/modulos/juegos/games/musica.js', 'js/modulos/juegos/games/contar.js',
  'js/modulos/juegos/games/bacterias.js', 'js/modulos/juegos/games/cepillado.js', 'js/modulos/juegos/games/comun.js', 'js/modulos/juegos/games/niveles.js', 'js/modulos/juegos/games/audio.js',
  'js/modulos/juegos/games/memoria.js', 'js/modulos/juegos/games/quiz.js', 'js/modulos/juegos/index.js',
  'js/modulos/juegos/juego.js', 'js/modulos/perfil/index.js', 'js/modulos/recordatorios/index.js', 'js/nucleo/character.js',
  'js/nucleo/cloud.js', 'js/nucleo/consejos.js', 'js/nucleo/iconos.js', 'js/nucleo/ics.js', 'js/nucleo/idb.js', 'js/nucleo/recuperacion.js', 'js/nucleo/sesion.js', 'js/nucleo/sofi.js',
  'js/nucleo/speech.js', 'js/nucleo/store.js', 'js/nucleo/tema.js', 'js/nucleo/util.js', 'js/nucleo/ilustraciones.js', 'js/nucleo/instalar.js', 'js/nucleo/salida.js', 'js/nucleo/personajes.js', 'img/dientin-nuevo.webp', 'img/isabella-medio-cuerpo.webp', 'img/isabella-medio-ojos.webp', 'img/isabella-avatar.webp', 'img/isabella-avatar-ojos.webp',
];
const CDN = ['cdn.jsdelivr.net', 'esm.sh'];

self.addEventListener('install', (e) => {
  // cache: 'reload' evita copiar versiones viejas guardadas por el navegador.
  e.waitUntil(caches.open(VERSION)
    .then((c) => c.addAll(ARCHIVOS.map((u) => new Request(u, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((claves) => Promise.all(claves.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // Videos: directo a la red (necesitan peticiones por rangos que la caché no maneja bien).
  if (url.pathname.endsWith('.mp4')) return;

  // Archivos del propio sitio: responde rápido desde caché y actualiza en segundo plano.
  if (url.origin === location.origin) {
    e.respondWith(caches.open(VERSION).then(async (cache) => {
      const guardada = await cache.match(req, { ignoreSearch: true });
      const red = fetch(req.url, { cache: 'no-cache' }).then((r) => { if (r.ok) cache.put(req, r.clone()); return r; }).catch(() => guardada);
      return guardada || red;
    }));
    return;
  }

  // Librerías de CDN (versiones fijas) e imágenes públicas de cuentos: caché primero.
  const esImagenCuento = url.pathname.includes('/storage/v1/object/public/cuentos/');
  if (CDN.includes(url.hostname) || esImagenCuento) {
    e.respondWith(caches.open(`${VERSION}-ext`).then(async (cache) => {
      const guardada = await cache.match(req);
      if (guardada) return guardada;
      const r = await fetch(req);
      if (r.ok || r.type === 'opaque') cache.put(req, r.clone());
      return r;
    }));
  }
  // Todo lo demás (API de Supabase, analítica, YouTube) va directo a la red.
});

// Aviso push del servidor (Edge Function "enviar-recordatorios"): llega aunque la app esté cerrada.
// Mismas opciones que opcionesAviso() en js/modulos/recordatorios/index.js.
self.addEventListener('push', (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch { d = { cuerpo: e.data?.text() }; }
  const titulo = d.titulo || '🦷 ¡Hora de cepillarse!';
  e.waitUntil(self.registration.showNotification(titulo, {
    body: d.cuerpo || 'Dientín te espera: dos minutos y con un adulto que repase.',
    icon: 'icons/icon-192.png',
    badge: 'icons/badge-96.png',
    image: 'img/dientin-nuevo.webp',
    vibrate: [200, 100, 200, 100, 300],
    tag: 'cepillado',
    renotify: true,
    lang: 'es',
    data: { url: d.url || './#/app/recordatorios' },
    actions: [{ action: 'temporizador', title: '⏱️ Empezar los 2 minutos' }],
  }));
});

// Al tocar el aviso (o su botón): vuelve a la app abierta en los recordatorios, o la abre.
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  let destino = new URL(e.notification.data?.url || './#/app/recordatorios', self.registration.scope).href;
  // Botón "Empezar los 2 minutos": la página de recordatorios arranca el temporizador sola.
  if (e.action === 'temporizador') destino = destino.split('?')[0] + '?temporizador';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((lista) => {
    const abierta = lista.find((c) => 'focus' in c);
    if (!abierta) return self.clients.openWindow(destino);
    return abierta.focus().then((c) => ('navigate' in c ? c.navigate(destino) : c)).catch(() => abierta.focus());
  }));
});