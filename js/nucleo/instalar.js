// Instalar la app en el celular (PWA). Explica, según el teléfono, cómo dejar
// "Dientes Chiquitos" en la pantalla de inicio:
//   · Android / Chrome: botón "Instalar ahora" (usa el aviso propio del navegador).
//   · iPhone / iPad: pasos con el botón Compartir → "Agregar a pantalla de inicio".
//   · Computador: muestra la dirección para abrirla en el celular.
// Este archivo se importa al arrancar (app.js) para no perder el aviso "beforeinstallprompt".

import { isabellaAvatar, darVida } from './sofi.js';
import { icono } from './iconos.js';
import { aviso, esc } from './util.js';

let pedido = null; // evento beforeinstallprompt guardado para usarlo cuando la persona toque "Instalar"

const avisarCambio = () => window.dispatchEvent(new CustomEvent('mgdc:instalar'));

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  pedido = e;
  avisarCambio();
});
window.addEventListener('appinstalled', () => {
  pedido = null;
  try { localStorage.setItem('mgdc:instalada', 'si'); } catch { /* sin almacenamiento */ }
  aviso('¡Listo! Ya tienes Dientes Chiquitos en tu pantalla de inicio.');
  cerrar();
  avisarCambio();
});

const ua = () => navigator.userAgent || '';

/** ¿Se está usando como app instalada (abierta desde el ícono)? */
export const instalada = () =>
  matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches || navigator.standalone === true;

export const esIOS = () => /iphone|ipad|ipod/i.test(ua()) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
export const esAndroid = () => /android/i.test(ua());
export const esMovil = () => esIOS() || esAndroid() || /mobile/i.test(ua());
// Navegadores dentro de otras apps (WhatsApp, Facebook, Instagram…) no permiten instalar.
const enOtraApp = () => /FBAN|FBAV|Instagram|Line\/|WhatsApp|TikTok|Snapchat|wv\)/i.test(ua());

/** 'instalada' | 'lista' (se puede instalar con un toque) | 'otra-app' | 'ios' | 'android' | 'pc' */
export function estado() {
  if (instalada()) return 'instalada';
  if (enOtraApp()) return 'otra-app';
  if (pedido) return 'lista';
  if (esIOS()) return 'ios';
  if (esAndroid()) return 'android';
  return 'pc';
}

/** ¿Tiene sentido ofrecer la instalación en este equipo? (no si ya es la app) */
export const puedeOfrecer = () => estado() !== 'instalada';

// Botón Compartir de iPhone dibujado (cuadro con flecha hacia arriba).
const COMPARTIR = '<svg class="inst-glifo" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12M7.5 7.5 12 3l4.5 4.5"/><path d="M8 10.5H6a1.5 1.5 0 0 0-1.5 1.5v7A1.5 1.5 0 0 0 6 20.5h12a1.5 1.5 0 0 0 1.5-1.5v-7A1.5 1.5 0 0 0 18 10.5h-2"/></svg>';
const TRES_PUNTOS = '<svg class="inst-glifo" viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><circle cx="12" cy="5" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="12" cy="19" r="2"/></svg>';

const pasos = (lista) => `<ol class="inst-pasos">${lista.map((p, i) => `<li><span class="inst-num">${i + 1}</span><span>${p}</span></li>`).join('')}</ol>`;

const VENTAJAS = `<ul class="inst-ventajas">
  <li>${icono('check', { tam: 18 })} Un ícono de Dientín en tu pantalla de inicio</li>
  <li>${icono('check', { tam: 18 })} Se abre como una app, a pantalla completa</li>
  <li>${icono('check', { tam: 18 })} Juegos y cuentos funcionan sin internet</li>
  <li>${icono('check', { tam: 18 })} Avisos de cepillado en el celular</li>
</ul>`;

function contenido() {
  const direccion = location.origin + location.pathname;
  switch (estado()) {
    case 'instalada':
      return { titulo: '¡Ya tienes la app!', html: '<p>Estás usando Dientes Chiquitos como app instalada. Ábrela siempre desde el ícono de Dientín en tu pantalla de inicio.</p>', boton: null };
    case 'lista':
      return {
        titulo: esMovil() ? 'Instala la app en tu celular' : 'Instala la app en este computador',
        html: `<p>Es gratis, no ocupa casi espacio y no pide datos personales.</p>${VENTAJAS}`,
        boton: { texto: 'Instalar ahora', accion: 'instalar' },
      };
    case 'otra-app':
      return {
        titulo: 'Ábrela en tu navegador',
        html: `<p>Abriste el enlace dentro de otra aplicación (por ejemplo WhatsApp), y desde ahí no se puede instalar.</p>
          ${pasos([`Toca ${TRES_PUNTOS} o ${COMPARTIR} arriba o abajo de la pantalla.`, `Elige <b>"Abrir en el navegador"</b> (Chrome o Safari).`, 'Vuelve a tocar <b>"Instalar la app"</b>.'])}`,
        boton: null,
      };
    case 'ios':
      return {
        titulo: 'Instala la app en tu iPhone',
        html: `<p>En iPhone se hace en 3 pasos, desde <b>Safari</b>:</p>
          ${pasos([`Toca el botón <b>Compartir</b> ${COMPARTIR}. Si no lo ves, toca primero <b>···</b> (abajo a la derecha).`, 'Desliza hacia abajo y toca <b>"Agregar a pantalla de inicio"</b>.', 'Toca <b>"Agregar"</b> arriba a la derecha. ¡Listo!'])}
          <p class="inst-nota">En iPhone, los avisos de cepillado solo funcionan con la app instalada.</p>`,
        boton: null,
      };
    case 'android':
      return {
        titulo: 'Instala la app en tu celular',
        html: `${VENTAJAS}
          ${pasos([`Toca el menú ${TRES_PUNTOS} arriba a la derecha de Chrome.`, 'Toca <b>"Instalar aplicación"</b> o <b>"Agregar a pantalla principal"</b>.', 'Confirma con <b>"Instalar"</b>. ¡Listo!'])}`,
        boton: null,
      };
    default:
      return {
        titulo: 'Llévala a tu celular',
        html: `<p>La app se instala en el celular. Abre esta dirección en el navegador de tu teléfono y toca <b>"Instalar la app"</b> en el menú de tu nombre:</p>
          <div class="inst-direccion"><code>${esc(direccion)}</code><button type="button" class="btn btn-mini" data-accion="copiar">Copiar</button></div>
          <p class="inst-nota">Consejo: envíate el enlace por WhatsApp o correo y ábrelo desde el celular.</p>`,
        boton: null,
      };
  }
}

let abierta = null;
let enfocadoAntes = null;

function cerrar() {
  if (!abierta) return;
  document.removeEventListener('keydown', teclas, true);
  abierta.remove();
  abierta = null;
  enfocadoAntes?.focus?.({ preventScroll: true });
}

function teclas(e) {
  if (e.key === 'Escape') { e.preventDefault(); cerrar(); }
}

/** Abre la ventana "Instalar la app" con los pasos para este equipo. */
export function mostrarInstalar() {
  if (abierta) return;
  enfocadoAntes = document.activeElement;
  const c = contenido();
  const capa = document.createElement('div');
  capa.className = 'inst';
  capa.innerHTML = `
    <div class="inst-velo" data-accion="cerrar"></div>
    <section class="inst-tarjeta" role="dialog" aria-modal="true" aria-labelledby="inst-titulo">
      <button type="button" class="inst-x" data-accion="cerrar" aria-label="Cerrar">✕</button>
      <div class="inst-cabeza">${isabellaAvatar({ tam: 76 })}<span class="inst-app" aria-hidden="true"><img src="icons/icon-192.png" alt=""></span></div>
      <h2 id="inst-titulo">${c.titulo}</h2>
      <div class="inst-cuerpo">${c.html}</div>
      <div class="inst-botones">
        ${c.boton ? `<button type="button" class="btn btn-grande" data-accion="${c.boton.accion}">📲 ${c.boton.texto}</button>` : ''}
        <button type="button" class="btn btn-claro" data-accion="cerrar">${c.boton ? 'Ahora no' : 'Entendido'}</button>
      </div>
    </section>`;
  document.body.append(capa);
  darVida(capa);
  abierta = capa;

  capa.addEventListener('click', async (e) => {
    const a = e.target.closest('[data-accion]')?.dataset.accion;
    if (a === 'cerrar') cerrar();
    else if (a === 'copiar') {
      try { await navigator.clipboard.writeText(location.origin + location.pathname); aviso('Enlace copiado. Ábrelo en tu celular.'); } catch { aviso('No se pudo copiar. Escribe la dirección en tu celular.', 'mal'); }
    } else if (a === 'instalar') instalarAhora();
  });
  document.addEventListener('keydown', teclas, true);
  capa.querySelector('.inst-botones .btn').focus({ preventScroll: true });
}

/** Muestra el aviso de instalación del navegador (Android / Chrome / Edge). */
export async function instalarAhora() {
  if (!pedido) { cerrar(); mostrarInstalar(); return; }
  const e = pedido;
  pedido = null; // el aviso solo se puede usar una vez
  e.prompt();
  const { outcome } = await e.userChoice.catch(() => ({ outcome: 'dismissed' }));
  if (outcome !== 'accepted') aviso('Cuando quieras, la encuentras en el menú de tu nombre: "Instalar la app".');
  cerrar();
  avisarCambio();
}
