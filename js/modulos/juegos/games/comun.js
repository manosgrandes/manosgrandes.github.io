// Pantallas compartidas por los juegos: inicio, resultado final, niveles y festejos.

import { dientin } from '../../../nucleo/character.js';
import { perfiles, progreso } from '../../../nucleo/store.js';
import { estrellas, sonido, confeti, esc } from '../../../nucleo/util.js';
import { partida } from '../../../nucleo/salida.js';
import { TOTAL_NIVELES, estrellasNiveles, nivelAbierto, guardarNivel } from './niveles.js';
import { efecto } from './audio.js';

const decoracion = () => `
  <span class="deco-flota" aria-hidden="true" style="left:6%;top:12%">✨</span>
  <span class="deco-flota" aria-hidden="true" style="right:8%;top:18%;animation-delay:.8s">⭐</span>
  <span class="deco-flota" aria-hidden="true" style="left:10%;bottom:14%;animation-delay:1.4s">🎈</span>
  <span class="deco-flota" aria-hidden="true" style="right:12%;bottom:10%;animation-delay:.4s"><img src="img/dientin-nuevo.webp" alt="" style="width:2.2rem"></span>`;

const mini = (n) => `<span class="nivel-est" aria-hidden="true">${[1, 2, 3].map((k) => `<i class="${k <= n ? 'si' : ''}">★</i>`).join('')}</span>`;

function mapaNiveles(juego, niveles, elegido) {
  const est = estrellasNiveles(juego);
  const abierto = nivelAbierto(juego);
  return `
  <div class="niveles" role="radiogroup" aria-label="Elige el nivel">
    ${niveles.map((nv, k) => {
      const n = k + 1;
      const bloq = n > abierto;
      return `<button type="button" class="nivel-btn${bloq ? ' bloqueado' : ''}${n === elegido ? ' activo' : ''}" data-n="${n}" role="radio"
        aria-checked="${n === elegido}" ${bloq ? 'disabled' : ''} aria-label="Nivel ${n}: ${esc(nv.nombre)}${bloq ? ' (bloqueado)' : ''}">
        <span class="nivel-num">${bloq ? '🔒' : n}</span>${bloq ? '' : mini(est[n] || 0)}
      </button>`;
    }).join('')}
  </div>`;
}

export function pantallaInicio(zona, { titulo, instrucciones, alEmpezar, icono = '🎮', juego, niveles, nivel }) {
  partida.terminar();
  let elegido = niveles ? Math.min(nivel || nivelAbierto(juego), nivelAbierto(juego)) : 0;
  const descNivel = () => {
    const nv = niveles[elegido - 1];
    return `<b>Nivel ${elegido} · ${esc(nv.nombre)}</b><br>${esc(nv.desc)}`;
  };
  zona.innerHTML = `
  <div class="final pila pantalla-juego">
    ${decoracion()}
    <div class="burbuja-icono">${icono}</div>
    ${dientin({ tam: 110, clase: 'rebote', animo: 'guino' })}
    <h2 class="titulo-juego">${titulo}</h2>
    <p class="globo-instruccion">${instrucciones}</p>
    ${niveles ? `<div id="mapa">${mapaNiveles(juego, niveles, elegido)}</div><p class="nivel-desc" id="desc" aria-live="polite">${descNivel()}</p>` : ''}
    <div class="fila" style="justify-content:center">
      <button class="btn btn-grande btn-jugar" id="empezar">▶ ¡Empezar${niveles ? ` nivel <span id="num">${elegido}</span>` : ''}!</button>
    </div>
  </div>`;
  if (niveles) {
    zona.querySelector('#mapa').addEventListener('click', (e) => {
      const b = e.target.closest('.nivel-btn');
      if (!b || b.disabled) return;
      elegido = Number(b.dataset.n);
      sonido('clic');
      zona.querySelectorAll('.nivel-btn').forEach((x) => {
        const si = x === b;
        x.classList.toggle('activo', si);
        x.setAttribute('aria-checked', String(si));
      });
      zona.querySelector('#desc').innerHTML = descNivel();
      zona.querySelector('#num').textContent = elegido;
    });
  }
  // Desde aquí hasta la pantalla final, salir del juego pide confirmación.
  zona.querySelector('#empezar').addEventListener('click', () => { sonido('clic'); partida.empezar(); alEmpezar(elegido); });
}

/** Muestra el resultado, guarda el progreso y anuncia medallas nuevas. */
export async function pantallaFinal(zona, { actividad, puntaje, estrellasGanadas, mensaje, alReintentar, nivel, juego, alNivel, alMenu }) {
  partida.terminar(); // la partida acabó: ya se puede salir sin aviso
  const p = perfiles.activo();
  const nuevas = p ? await progreso.registrar(actividad, puntaje, estrellasGanadas) : [];
  const abrio = nivel ? guardarNivel(juego, nivel, estrellasGanadas) : false;
  const siguiente = nivel && nivel < TOTAL_NIVELES && nivelAbierto(juego) > nivel ? nivel + 1 : 0;
  if (abrio) efecto('nivel'); else sonido(estrellasGanadas >= 2 ? 'fin' : 'bien');
  if (estrellasGanadas >= 2 || abrio) confeti();
  const animo = estrellasGanadas >= 2 ? 'feliz' : estrellasGanadas === 1 ? 'guino' : 'sorpresa';
  zona.innerHTML = `
  <div class="final pila pantalla-juego">
    ${decoracion()}
    ${nivel ? `<span class="nivel-chip">Nivel ${nivel} de ${TOTAL_NIVELES}</span>` : ''}
    ${dientin({ tam: 140, animo, clase: 'rebote' })}
    <div class="estrellas-grandes">${estrellas(estrellasGanadas)}</div>
    <h2 class="titulo-juego">${estrellasGanadas === 3 ? '¡Increíble!' : estrellasGanadas === 2 ? '¡Muy bien!' : estrellasGanadas === 1 ? '¡Buen intento!' : '¡Sigue practicando!'}</h2>
    <p class="globo-instruccion">${mensaje}</p>
    <p class="puntos-final">🏆 ${puntaje} puntos</p>
    ${abrio ? `<p class="nota nivel-nuevo">🔓 ¡Desbloqueaste el <strong>nivel ${nivel + 1}</strong>!</p>` : ''}
    ${nivel === TOTAL_NIVELES && estrellasGanadas >= 1 ? '<p class="nota nivel-nuevo">👑 ¡Superaste el último nivel! Eres un campeón de la sonrisa.</p>' : ''}
    ${nivel && !siguiente && nivel < TOTAL_NIVELES ? '<p class="nota nota-info">Gana al menos 1 estrella para abrir el siguiente nivel.</p>' : ''}
    ${nuevas.map((m) => `<p class="nota">🏅 ¡Ganaste la medalla <strong>${m.icono} ${esc(m.nombre)}</strong>!</p>`).join('')}
    ${p ? '' : '<p class="nota nota-info">Crea tu perfil para guardar tus estrellas. <a href="#/entrar">Entrar con un perfil</a></p>'}
    <div class="fila" style="justify-content:center">
      ${siguiente ? `<button class="btn btn-grande btn-jugar" id="sig">▶ Nivel ${siguiente}</button>` : ''}
      <button class="btn ${siguiente ? 'btn-claro' : 'btn-grande btn-jugar'}" id="otra">🔁 ${nivel ? 'Repetir nivel' : 'Jugar otra vez'}</button>
      ${alMenu ? '<button class="btn btn-claro" id="menu">🗺️ Niveles</button>' : ''}
      <a class="btn btn-claro" href="#/app/juegos">🎮 Más juegos</a>
    </div>
  </div>`;
  zona.querySelector('#otra').addEventListener('click', () => { partida.empezar(); alReintentar(); });
  zona.querySelector('#sig')?.addEventListener('click', () => { sonido('clic'); partida.empezar(); alNivel(siguiente); });
  zona.querySelector('#menu')?.addEventListener('click', () => { sonido('clic'); alMenu(); });
}

/**
 * Arma un juego con 5 niveles. `jugar(nivel, cfg, fin)` empieza la partida del nivel;
 * cuando termina llama a fin({ puntaje, estrellas, mensaje }).
 * `cfg` es niveles[nivel - 1] (cada juego pone ahí su dificultad).
 */
export function juegoConNiveles(zona, { id, titulo, icono, instrucciones, niveles, jugar }) {
  let actual = 1;
  const menu = (nivel) => pantallaInicio(zona, { titulo, icono, instrucciones, juego: id, niveles, nivel, alEmpezar: correr });
  function correr(nivel) {
    actual = nivel;
    jugar(nivel, niveles[nivel - 1], ({ puntaje, estrellas: est, mensaje }) => pantallaFinal(zona, {
      actividad: `juego:${id}`,
      // Los niveles altos dan más puntos.
      puntaje: Math.round(puntaje * (1 + (actual - 1) * 0.25)),
      estrellasGanadas: est,
      mensaje,
      nivel: actual,
      juego: id,
      alReintentar: () => correr(actual),
      alNivel: correr,
      alMenu: () => menu(actual),
    }));
  }
  menu();
}

/**
 * Barra de tiempo que se vacía. Devuelve una función para cancelarla.
 * Suena un tic en los últimos 3 segundos.
 */
export function cuentaAtras(barra, segundos, alAcabar) {
  const relleno = barra.querySelector('i');
  relleno.style.transition = 'none';
  relleno.style.width = '100%';
  void relleno.offsetWidth;
  relleno.style.transition = `width ${segundos}s linear`;
  relleno.style.width = '0%';
  const tics = [];
  for (let s = 3; s >= 1; s--) if (segundos > s) tics.push(setTimeout(() => { efecto('tic'); barra.classList.add('urge'); }, (segundos - s) * 1000));
  const fin = setTimeout(alAcabar, segundos * 1000);
  return () => {
    clearTimeout(fin);
    tics.forEach(clearTimeout);
    relleno.style.transition = 'none';
    barra.classList.remove('urge');
  };
}

/** Texto que salta y se desvanece sobre un elemento (por ejemplo "+10" o "¡Bien!"). */
export function festejo(sobre, texto, bien = true) {
  const r = sobre.getBoundingClientRect();
  const s = document.createElement('span');
  s.className = `festejo ${bien ? 'bien' : 'mal'}`;
  s.textContent = texto;
  s.style.left = `${r.left + r.width / 2}px`;
  s.style.top = `${r.top}px`;
  document.body.append(s);
  setTimeout(() => s.remove(), 900);
}

/** Sacude un elemento cuando la respuesta no es correcta. */
export function sacudir(el) {
  el.classList.remove('sacude');
  void el.offsetWidth;
  el.classList.add('sacude');
}
