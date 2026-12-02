// Niveles de los juegos: cada juego tiene 5 niveles. El nivel 1 siempre está abierto;
// cada nivel siguiente se abre al ganar al menos 1 estrella en el anterior.
// Se guarda por perfil (o "invitado" si se juega sin perfil) en este dispositivo.

import { perfiles } from '../../../nucleo/store.js';

export const TOTAL_NIVELES = 5;

const clave = () => `mgdc:niveles:${perfiles.activo()?.id || 'invitado'}`;

function leer() {
  try { return JSON.parse(localStorage.getItem(clave())) || {}; } catch { return {}; }
}

/** Mejores estrellas por nivel: { 1: 3, 2: 1, ... } */
export function estrellasNiveles(juego) {
  return leer()[juego] || {};
}

/** Nivel más alto que se puede jugar (1 a 5). */
export function nivelAbierto(juego) {
  const est = estrellasNiveles(juego);
  let n = 1;
  while (n < TOTAL_NIVELES && (est[n] || 0) >= 1) n++;
  return n;
}

/** Guarda el resultado. Devuelve true si con esto se abrió un nivel nuevo. */
export function guardarNivel(juego, nivel, estrellas) {
  const antes = nivelAbierto(juego);
  const todo = leer();
  const est = todo[juego] || {};
  est[nivel] = Math.max(est[nivel] || 0, estrellas);
  todo[juego] = est;
  try { localStorage.setItem(clave(), JSON.stringify(todo)); } catch { /* sin espacio */ }
  return nivelAbierto(juego) > antes;
}
