// Enrutador por capas (funciona en cualquier hosting estático, usa #/ruta):
//
//   Capa 1 · Landing   #/            Presentación pública con Isabella.
//   Capa 2 · Login     #/entrar      Elegir quién entra (niño, docente/familia, invitado).
//   Capa 3 · Sistema   #/app/...     Módulos. Protegido: sin sesión redirige al login.
//   Público            #/privacidad  Política de privacidad.

import { CONFIG, nubeActiva } from './config.js';
import { sincronizarPendientes } from './nucleo/store.js';
import { sesion } from './nucleo/sesion.js';
import { detener } from './nucleo/speech.js';
import { esc, aviso } from './nucleo/util.js';
import { recuperacion } from './nucleo/recuperacion.js';
import { partida, confirmarSalida } from './nucleo/salida.js';
// Se carga al arrancar para no perder el aviso de instalación del navegador (beforeinstallprompt).
import './nucleo/instalar.js';

const raiz = document.getElementById('raiz');
let limpiar = null;
let capaActual = null;

const ruta = () => decodeURIComponent(location.hash.replace(/^#/, '').split('?')[0]) || '/';

async function navegar() {
  const r = ruta();
  detener();
  if (typeof limpiar === 'function') { try { limpiar(); } catch { /* vista ya desmontada */ } }
  limpiar = null;

  try {
    if (r === '/' || r === '') return await capaSimple('landing', () => import('./capas/landing/landing.js'));
    if (r === '/entrar') return await capaSimple('login', () => import('./capas/login/login.js'));
    if (r === '/nueva-clave') return await capaSimple('login', () => import('./capas/login/nueva-clave.js'));
    if (r === '/privacidad') return await capaSimple('publico', () => import('./capas/publico/privacidad.js'));
    if (r === '/app' || r.startsWith('/app/')) return await capaSistema(r.slice(4));
    location.replace('#/');
  } catch (e) {
    quitarArranque();
    console.error(e);
    const destino = raiz.querySelector('#vista') || raiz;
    destino.innerHTML = `<section class="tarjeta" style="margin:1rem"><h1>¡Ups!</h1><p>No pudimos cargar esta sección. ${navigator.onLine ? '' : 'Parece que no hay internet.'}</p><p class="suave chico">${esc(e.message)}</p><p><a class="btn" href="#/app">Volver</a></p></section>`;
  }
}

/** Landing, login y páginas públicas: ocupan toda la pantalla. */
async function capaSimple(nombre, cargar) {
  const vista = await cargar();
  capaActual = nombre;
  document.body.dataset.capa = nombre;
  delete document.body.dataset.tipo;
  document.title = 'Manos Grandes Dientes Chiquitos';
  raiz.innerHTML = '';
  limpiar = await vista.render(raiz, new URLSearchParams(location.hash.split('?')[1] || ''));
  raiz.scrollTo({ top: 0, behavior: 'instant' });
  quitarArranque();
}

/** Desvanece la pantalla de arranque de index.html cuando la primera vista ya pintó (dos cuadros después). */
function quitarArranque() {
  const a = document.getElementById('arranque');
  if (!a || a.dataset.saliendo) return;
  a.dataset.saliendo = '1';
  requestAnimationFrame(() => requestAnimationFrame(() => {
    a.style.opacity = '0';
    setTimeout(() => a.remove(), 400);
  }));
}

/** Sistema: verifica la sesión, monta el armazón una vez y pinta el módulo pedido. */
async function capaSistema(resto) {
  const s = sesion.actual();
  if (!s) {
    location.replace(`#/entrar?volver=${encodeURIComponent('/app' + resto)}`);
    return;
  }
  const [shell, { resolver }] = await Promise.all([import('./capas/sistema/shell.js'), import('./capas/sistema/modulos.js')]);
  const destino = resolver(resto, s.tipo === 'adulto' ? s.rol : undefined);
  // Cada ruta puede restringir más que su módulo (p. ej. cargar cuentos: solo adultos).
  if (!destino || !destino.modulo.roles.includes(s.tipo) || (destino.opciones.roles && !destino.opciones.roles.includes(s.tipo))) {
    location.replace('#/app');
    return;
  }
  if (capaActual !== 'sistema' || !shell.montado(raiz)) shell.montar(raiz);
  capaActual = 'sistema';
  document.body.dataset.capa = 'sistema';
  document.body.dataset.tipo = s.tipo;

  const { contenido, vista } = shell.prepararVista(destino.modulo, destino.opciones);
  const modulo = await destino.cargar();
  limpiar = await modulo.render(vista, destino.params);
  quitarArranque();
  contenido.focus({ preventScroll: true });
  raiz.scrollTo({ top: 0, behavior: 'instant' });
  // Primera vez de este niño, familia o docente: guía paso a paso con Isabella.
  import('./capas/sistema/guia.js').then((g) => g.mostrarSiPrimeraVez()).catch(() => {});
}

// Juego a medias: antes de cambiar de vista se pide confirmación.
// Los enlaces se detienen antes de tocar la dirección (el historial queda limpio).
document.addEventListener('click', async (e) => {
  if (!partida.activa() || e.defaultPrevented || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
  const a = e.target.closest('a[href^="#"]');
  if (!a || a.target === '_blank') return;
  const destino = a.getAttribute('href');
  if (destino === location.hash) return;
  e.preventDefault();
  if (await confirmarSalida()) location.hash = destino;
}, true);

// Botón "Atrás" del navegador o cambios hechos por código: se vuelve a la dirección
// del juego mientras se pregunta; si acepta salir, se navega al destino.
window.addEventListener('hashchange', async (e) => {
  if (!partida.activa()) { navegar(); return; }
  const destino = location.hash;
  history.replaceState(history.state, '', e.oldURL);
  if (await confirmarSalida()) location.hash = destino;
});

// Estadísticas de visitas sin cookies (opcional)
if (CONFIG.cloudflareAnalyticsToken) {
  const s = document.createElement('script');
  s.defer = true;
  s.src = 'https://static.cloudflareinsights.com/beacon.min.js';
  s.dataset.cfBeacon = JSON.stringify({ token: CONFIG.cloudflareAnalyticsToken });
  document.head.append(s);
}

// Funciona sin internet (PWA)
// Sin zoom con dos dedos: el iPhone ignora user-scalable=no del viewport, así que se bloquea el gesto.
document.addEventListener('gesturestart', (e) => e.preventDefault());

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  // Cuando se publica una versión nueva, recarga una vez para mostrarla de inmediato.
  const habiaVersion = Boolean(navigator.serviceWorker.controller);
  let recargado = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (habiaVersion && !recargado) { recargado = true; location.reload(); }
  });
  navigator.serviceWorker.register('sw.js').catch(() => {});
}

// Enlaces de los correos (supabase/plantillas-correo): ?token_hash=...&type=recovery|email|email_change.
// Se verifican antes de mostrar cualquier pantalla, para no pasar por el landing.
const paramsCorreo = new URLSearchParams(location.search);
const enlaceCorreo = nubeActiva() && paramsCorreo.get('token_hash') && paramsCorreo.get('type')
  ? { tokenHash: paramsCorreo.get('token_hash'), tipo: paramsCorreo.get('type') } : null;
if (enlaceCorreo) {
  import('./nucleo/cloud.js').then(async ({ nube }) => {
    const esRecuperar = enlaceCorreo.tipo === 'recovery';
    let destino = '#/app';
    try {
      await nube.verificarEnlace(enlaceCorreo.tokenHash, enlaceCorreo.tipo);
      if (esRecuperar) {
        // Sesión temporal solo para elegir la clave nueva: no entra al sistema.
        recuperacion.iniciar();
        destino = '#/nueva-clave';
      } else {
        const u = await nube.usuario().catch(() => null);
        if (u) sesion.iniciar('adulto', { nombre: u.nombre, rol: u.rol, nube: true });
        aviso(enlaceCorreo.tipo === 'email_change' ? '¡Listo! Tu correo quedó actualizado.' : '¡Listo! Tu cuenta quedó confirmada.');
      }
    } catch {
      // #/nueva-clave muestra "Enlace no válido" con el botón para pedir otro.
      destino = esRecuperar ? '#/nueva-clave' : '#/entrar?como=adulto';
      if (!esRecuperar) aviso('Este enlace venció o ya se usó. Pide uno nuevo.', 'mal');
    }
    history.replaceState(null, '', location.pathname + destino);
    navegar();
  }).catch(() => { history.replaceState(null, '', location.pathname); navegar(); });
}

// Enlaces antiguos de Supabase (confirmar cuenta / recuperar clave) llegan con ?code=...
if (nubeActiva() && !enlaceCorreo) {
  import('./nucleo/cloud.js').then(({ nube }) => nube.alCambiarSesion(async (ev) => {
    const venia = new URLSearchParams(location.search).has('code');
    if (!venia && ev !== 'PASSWORD_RECOVERY') return;
    if (ev === 'PASSWORD_RECOVERY') {
      recuperacion.iniciar();
      history.replaceState(null, '', location.pathname + '#/nueva-clave');
      navegar();
      return;
    }
    const u = await nube.usuario().catch(() => null);
    if (u) sesion.iniciar('adulto', { nombre: u.nombre, rol: u.rol, nube: true });
    history.replaceState(null, '', location.pathname + '#/app');
    navegar();
  })).catch(() => {});
}

// Si se cerró o recargó el sitio a mitad de una recuperación, la sesión temporal no debe seguir abierta.
if (!enlaceCorreo && recuperacion.activa() && ruta() !== '/nueva-clave') recuperacion.cancelar();

import('./modulos/recordatorios/index.js').then((m) => m.vigilarRecordatorios());
sincronizarPendientes();
if (!enlaceCorreo) navegar();
