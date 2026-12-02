// Voz del navegador desactivada: la voz sintética sonaba robótica y podía asustar a los niños.
// Se conservan estas funciones vacías para que ningún módulo vuelva a hablar por accidente.

export const vozDisponible = () => false;

/** No lee nada; se resuelve de inmediato. */
export function leer() {
  return Promise.resolve();
}

/** Corta cualquier voz que el navegador tuviera en curso (por ejemplo, de una versión anterior en caché). */
export function detener() {
  window.speechSynthesis?.cancel();
}
