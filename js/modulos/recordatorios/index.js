// Recordatorios: archivo de calendario (.ics), avisos push (con la nube y clave VAPID;
// llegan con la app cerrada), aviso local de respaldo y calendario imprimible.

import { crearICS } from '../../nucleo/ics.js';
import { descargar, aviso, esc } from '../../nucleo/util.js';
import { dientinDice } from '../../nucleo/character.js';
import { perfiles } from '../../nucleo/store.js';
import { ilusTitulo } from '../../nucleo/ilustraciones.js';
import { mostrarInstalar, puedeOfrecer, esIOS, instalada } from '../../nucleo/instalar.js';
import { CONFIG, nubeActiva } from '../../config.js';

const K = 'mgdc:recordatorio';
const K_PUSH = 'mgdc:push';

export function render(app) {
  const guardado = JSON.parse(localStorage.getItem(K) || 'null') || { manana: '07:00', noche: '19:30' };
  const p = perfiles.activo();
  const dias = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];

  app.innerHTML = `
  <div class="no-imprimir">${dientinDice('¡Nunca olvides cepillarte! Pon una alarma en el celular de tu familia.')}</div>

  <div class="rejilla-2 no-imprimir" style="margin-top:1.5rem">
    <section class="tarjeta pila">
      <h2>${ilusTitulo('calendario')}Alarmas en el calendario del celular</h2>
      <p>Descarga el archivo y ábrelo en el celular (Google Calendar, Calendario de iPhone u Outlook). El teléfono avisará <strong>todos los días</strong>, aunque esta página esté cerrada.</p>
      <form id="horas" class="rejilla-2">
        <div><label for="manana">☀️ Cepillado de la mañana</label><input type="time" id="manana" value="${guardado.manana}"></div>
        <div><label for="noche">🌙 Cepillado de la noche</label><input type="time" id="noche" value="${guardado.noche}"></div>
      </form>
      <button class="btn btn-menta" id="ics">⬇️ Descargar recordatorios (.ics)</button>
      <p class="ayuda">En Android: abre el archivo descargado y elige "Calendario". En iPhone: ábrelo desde Safari y toca "Agregar todo".</p>
    </section>

    <section class="tarjeta pila tarjeta-avisos">
      <h2>${ilusTitulo('campana')}Aviso en este dispositivo</h2>
      <p>${CONFIG.vapidPublicKey && nubeActiva()
        ? 'Activa los avisos y Dientín te avisará a la hora del cepillado en la barra del celular, aunque la app esté cerrada.'
        : 'Si dejas esta página abierta (o instalada como aplicación), Dientín te avisará a la hora del cepillado.'}</p>
      ${puedeOfrecer() ? `<div class="inst-recordatorio"><p><strong>📲 Mejor como app:</strong> instálala en el celular para que los avisos lleguen más fácil${esIOS() ? ' (en iPhone es obligatorio)' : ''}.</p><button type="button" class="btn btn-mini btn-sol" id="instalar-desde-avisos">Instalar la app</button></div>` : ''}
      <button class="btn" id="notif">🔔 Activar avisos</button>
      <p class="ayuda" id="estado-notif"></p>
      <div class="temp-caja" id="temp-caja">
        <div class="temp-anillo" aria-hidden="true">
          <svg viewBox="0 0 120 120"><circle class="temp-pista" cx="60" cy="60" r="52"/><circle class="temp-avance" id="temp-avance" cx="60" cy="60" r="52"/></svg>
          <span class="temp-diente">🦷</span>
        </div>
        <div class="temp-info">
          <h3>⏱️ Temporizador de 2 minutos</h3>
          <p class="temp-reloj"><strong id="reloj" aria-live="off">2:00</strong> <span id="temp-paso">30 segundos en cada zona</span></p>
          <ol class="temp-pasos" id="temp-pasos">
            <li>⬆️ Arriba</li><li>⬇️ Abajo</li><li>🦷 Muelas</li><li>👅 Lengua</li>
          </ol>
          <button class="btn btn-sol" id="temp">▶ Empezar a cepillarme</button>
        </div>
      </div>
    </section>
  </div>

  <section class="tarjeta" style="margin-top:1.5rem">
    <div class="fila entre no-imprimir"><h2>⭐ Calendario de estrellas</h2><button class="btn btn-mini" onclick="print()">🖨️ Imprimir</button></div>
    <h2 class="centro">Mi calendario de cepillado ${p ? `— ${esc(p.apodo)}` : ''}</h2>
    <p class="centro">Pinta una estrella ⭐ cada vez que te cepilles. ¡Pide a un adulto que revise!</p>
    <div class="tabla-env"><table class="calendario">
      <thead><tr><th>Semana</th>${dias.map((d) => `<th>${d}<br>☀️ 🌙</th>`).join('')}</tr></thead>
      <tbody>${[1, 2, 3, 4].map((s) => `<tr><th>${s}</th>${dias.map(() => '<td>☆ ☆</td>').join('')}</tr>`).join('')}</tbody>
    </table></div>
    <p class="centro chico">Firma de quien acompaña: ______________________ · Manos Grandes Dientes Chiquitos</p>
  </section>`;

  const leerHoras = () => {
    const h = { manana: app.querySelector('#manana').value || '07:00', noche: app.querySelector('#noche').value || '19:30' };
    localStorage.setItem(K, JSON.stringify(h));
    return h;
  };
  // Al cambiar una hora, el servidor de avisos también se entera.
  app.querySelector('#horas').addEventListener('change', () => {
    const h = leerHoras();
    if (localStorage.getItem(K_PUSH) === 'si') activarPush(h).catch(() => {});
  });

  app.querySelector('#ics').addEventListener('click', () => {
    const h = leerHoras();
    const desc = 'Dos minutos, crema con flúor (grano de arroz en menores de 3 años, arveja de 3 a 6 años) y un adulto que repase. ¡Dientín te espera!';
    descargar('recordatorios-cepillado.ics', crearICS([
      { titulo: '🦷 Cepillado de la mañana', descripcion: desc, hora: h.manana },
      { titulo: '🌙 Cepillado de la noche (¡el más importante!)', descripcion: desc, hora: h.noche },
    ]), 'text/calendar;charset=utf-8');
    aviso('Archivo descargado. Ábrelo para agregarlo al calendario.');
  });

  app.querySelector('#instalar-desde-avisos')?.addEventListener('click', mostrarInstalar);
  const estadoNotif = app.querySelector('#estado-notif');
  const pintarNotif = () => {
    if (!('Notification' in window)) estadoNotif.textContent = esIOS() && !instalada()
      ? 'En iPhone los avisos funcionan solo con la app instalada. Toca "Instalar la app" de arriba.'
      : 'Este navegador no permite avisos. Usa el archivo de calendario.';
    else if (Notification.permission === 'granted') estadoNotif.textContent = localStorage.getItem(K_PUSH) === 'si'
      ? '✅ Avisos activados: llegan a la barra del celular aunque la app esté cerrada.'
      : '✅ Avisos activados mientras la página esté abierta.';
    else if (Notification.permission === 'denied') estadoNotif.textContent = 'Los avisos están bloqueados en la configuración del navegador.';
  };
  pintarNotif();
  app.querySelector('#notif').addEventListener('click', async () => {
    if (!('Notification' in window)) return;
    const permiso = await Notification.requestPermission();
    localStorage.setItem('mgdc:avisos', permiso === 'granted' ? 'si' : 'no');
    if (permiso === 'granted') {
      await activarPush(leerHoras()).catch(() => false);
      avisar('🦷 ¡Avisos activados!', opcionesAviso('Así te avisará Dientín a la hora del cepillado.'));
      aviso('¡Listo! Dientín te avisará a la hora del cepillado.');
    }
    pintarNotif();
  });

  let intervalo;
  const caja = app.querySelector('#temp-caja');
  const pasos = [...app.querySelectorAll('#temp-pasos li')];
  const textoPaso = ['Dientes de arriba', 'Dientes de abajo', 'Muelas de atrás', 'La lengua'];
  app.querySelector('#temp').addEventListener('click', (e) => {
    clearInterval(intervalo);
    let s = 120;
    const reloj = app.querySelector('#reloj');
    const paso = app.querySelector('#temp-paso');
    e.currentTarget.textContent = '🔁 Reiniciar';
    caja.classList.remove('termina');
    caja.classList.add('corre');
    const pintar = () => {
      reloj.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
      caja.style.setProperty('--resta', String(s / 120));
      const actual = Math.min(3, Math.floor((120 - s) / 30));
      pasos.forEach((li, k) => { li.classList.toggle('hecho', s <= 0 || k < actual); li.classList.toggle('ahora', s > 0 && k === actual); });
      paso.textContent = s > 0 ? textoPaso[actual] : '¡Muy bien!';
    };
    pintar();
    intervalo = setInterval(() => {
      s--;
      pintar();
      if (s === 90) aviso('¡Ahora los dientes de abajo!');
      if (s === 60) aviso('¡Ahora las muelas de atrás!');
      if (s === 30) aviso('¡No olvides la lengua!');
      if (s <= 0) {
        clearInterval(intervalo);
        caja.classList.remove('corre');
        caja.classList.add('termina');
        aviso('🎉 ¡Dos minutos! Escupe la espuma. ¡Muy bien!');
      }
    }, 1000);
  });
  // Llegó desde el botón "Empezar los 2 minutos" del aviso: arranca el temporizador.
  if (location.hash.split('?')[1] === 'temporizador') {
    history.replaceState(history.state, '', '#/app/recordatorios');
    setTimeout(() => caja.scrollIntoView({ block: 'center', behavior: 'smooth' }), 100); // después del scroll al inicio del enrutador
    app.querySelector('#temp').click();
  }
  return () => clearInterval(intervalo);
}

/**
 * Opciones del aviso: icono grande, icono chico de la barra (badge), imagen, vibración y botón.
 * sw.js usa las mismas para los avisos push; si cambias algo aquí, cámbialo allá también.
 */
function opcionesAviso(cuerpo) {
  return {
    body: cuerpo,
    icon: 'icons/icon-192.png',
    badge: 'icons/badge-96.png',
    image: 'img/dientin-nuevo.webp',
    vibrate: [200, 100, 200, 100, 300],
    tag: 'cepillado',
    renotify: true,
    lang: 'es',
    data: { url: './#/app/recordatorios' },
    actions: [{ action: 'temporizador', title: '⏱️ Empezar los 2 minutos' }],
  };
}

/** Convierte la clave VAPID (base64url) al formato que pide pushManager.subscribe. */
function claveVapid(b64) {
  const base = (b64 + '='.repeat((4 - (b64.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/');
  return Uint8Array.from(atob(base), (c) => c.charCodeAt(0));
}

/**
 * Suscribe el dispositivo a los avisos push del servidor (llegan con la app cerrada).
 * Devuelve false si no se puede (sin nube, sin clave VAPID o navegador sin push).
 */
async function activarPush(horas) {
  if (!CONFIG.vapidPublicKey || !nubeActiva() || !('PushManager' in window) || !navigator.serviceWorker) return false;
  const reg = await navigator.serviceWorker.ready;
  const sub = await reg.pushManager.getSubscription()
    || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: claveVapid(CONFIG.vapidPublicKey) });
  const { endpoint, keys } = sub.toJSON();
  const { nube } = await import('../../nucleo/cloud.js');
  await nube.guardarPush({
    endpoint, p256dh: keys.p256dh, auth: keys.auth, manana: horas.manana, noche: horas.noche,
    zona: Intl.DateTimeFormat().resolvedOptions().timeZone || 'America/Bogota',
  });
  localStorage.setItem(K_PUSH, 'si');
  return true;
}

/**
 * Muestra el aviso. En Android (Chrome) `new Notification()` lanza un error: ahí solo
 * funciona a través del service worker, así que se intenta primero por ese camino.
 */
async function avisar(titulo, opciones) {
  try {
    const reg = await navigator.serviceWorker?.getRegistration();
    if (reg) return await reg.showNotification(titulo, opciones);
  } catch { /* se intenta el aviso directo */ }
  try { new Notification(titulo, opciones); } catch { /* el navegador no permite avisos */ }
}

/**
 * Al abrir el sitio renueva la suscripción push (también pasa a push a quien ya tenía
 * avisos activados). Si no hay push, revisa cada 30 s si es hora de un recordatorio
 * (eso solo funciona con la página abierta).
 */
export function vigilarRecordatorios() {
  const permitido = () => localStorage.getItem('mgdc:avisos') === 'si' && window.Notification?.permission === 'granted';
  if (permitido()) {
    const h = JSON.parse(localStorage.getItem(K) || 'null') || { manana: '07:00', noche: '19:30' };
    activarPush(h).catch(() => {});
  } else if (window.Notification?.permission === 'denied') {
    localStorage.removeItem(K_PUSH);
  }
  setInterval(() => {
    if (!permitido() || localStorage.getItem(K_PUSH) === 'si') return;
    const h = JSON.parse(localStorage.getItem(K) || 'null') || { manana: '07:00', noche: '19:30' };
    const ahora = new Date();
    const hhmm = `${String(ahora.getHours()).padStart(2, '0')}:${String(ahora.getMinutes()).padStart(2, '0')}`;
    const clave = `${ahora.toDateString()} ${hhmm}`;
    if ((hhmm === h.manana || hhmm === h.noche) && localStorage.getItem('mgdc:ultimoAviso') !== clave) {
      localStorage.setItem('mgdc:ultimoAviso', clave);
      avisar('🦷 ¡Hora de cepillarse!', opcionesAviso('Dientín te espera: dos minutos y con un adulto que repase.'));
    }
  }, 30000);
}
