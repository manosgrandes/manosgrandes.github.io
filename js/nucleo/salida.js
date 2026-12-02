// Protege la partida en curso: si el niño intenta salir de un juego a medias
// (otro módulo, el botón "Atrás", cerrar sesión o recargar), primero pregunta.
//
// Los juegos marcan la partida con partida.empezar() / partida.terminar()
// (lo hace comun.js en la pantalla de inicio y en la final). El enrutador y el
// armazón llaman a confirmarSalida() antes de cambiar de vista.

import { dientin } from './character.js';
import { sonido } from './util.js';

let enCurso = false;
let abierta = null;

export const partida = {
  empezar() { enCurso = true; },
  terminar() { enCurso = false; },
  activa: () => enCurso,
};

// Recargar o cerrar la pestaña: el navegador muestra su propio aviso.
window.addEventListener('beforeunload', (e) => {
  if (!enCurso) return;
  e.preventDefault();
  e.returnValue = '';
});

/**
 * Pregunta si de verdad quiere abandonar el juego.
 * Resuelve true si acepta salir (y da la partida por terminada), false si sigue jugando.
 * Sin partida en curso resuelve true de inmediato.
 */
export function confirmarSalida() {
  if (!enCurso) return Promise.resolve(true);
  if (abierta) return abierta.promesa;

  const enfocadoAntes = document.activeElement;
  const capa = document.createElement('div');
  capa.className = 'inst salida-juego';
  capa.innerHTML = `
    <div class="inst-velo" data-accion="seguir"></div>
    <section class="inst-tarjeta" role="alertdialog" aria-modal="true" aria-labelledby="salida-titulo" aria-describedby="salida-texto">
      <div class="salida-cara">${dientin({ tam: 110, animo: 'sorpresa', clase: 'rebote' })}</div>
      <h2 id="salida-titulo">¿Seguro que quieres salir del juego?</h2>
      <p id="salida-texto" class="salida-texto">Si sales ahora, <b>tu partida se perderá</b> y no se guardarán los puntos ni las estrellas de este juego.</p>
      <div class="inst-botones">
        <button type="button" class="btn btn-grande" data-accion="seguir">🎮 Seguir jugando</button>
        <button type="button" class="btn btn-claro" data-accion="salir">🚪 Sí, salir del juego</button>
      </div>
    </section>`;

  let resolver;
  const promesa = new Promise((r) => { resolver = r; });

  const cerrar = (salir) => {
    document.removeEventListener('keydown', teclas, true);
    capa.remove();
    abierta = null;
    if (salir) enCurso = false;
    else if (enfocadoAntes?.isConnected) enfocadoAntes.focus({ preventScroll: true });
    resolver(salir);
  };
  function teclas(e) {
    if (e.key === 'Escape') { e.preventDefault(); cerrar(false); }
    // Mantiene el foco dentro de la ventana.
    if (e.key === 'Tab') {
      const bs = [...capa.querySelectorAll('button')];
      const i = bs.indexOf(document.activeElement);
      e.preventDefault();
      bs[(i + (e.shiftKey ? bs.length - 1 : 1)) % bs.length].focus();
    }
  }
  capa.addEventListener('click', (e) => {
    const a = e.target.closest('[data-accion]')?.dataset.accion;
    if (!a) return;
    sonido('clic');
    cerrar(a === 'salir');
  });

  document.body.append(capa);
  document.addEventListener('keydown', teclas, true);
  capa.querySelector('[data-accion="seguir"].btn').focus({ preventScroll: true });
  abierta = { promesa };
  return promesa;
}
