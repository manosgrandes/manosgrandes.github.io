// Recuperación de contraseña: la sesión temporal que abre el enlace del correo.
// Solo sirve para elegir una clave nueva en #/nueva-clave. Si la persona sale de
// esa pantalla sin cambiarla, se cierra, para que el enlace no sea una puerta
// de entrada al sistema.

import { sesion } from './sesion.js';

const K = 'mgdc:recuperando';
const K_CORREO = 'mgdc:correo-login';

const guardar = (almacen, clave, valor) => { try { valor == null ? almacen.removeItem(clave) : almacen.setItem(clave, valor); } catch { /* sin almacenamiento */ } };
const leer = (almacen, clave) => { try { return almacen.getItem(clave); } catch { return null; } };
let cancelando = null;

export const recuperacion = {
  /** El enlace del correo se verificó: hay una sesión temporal de recuperación. */
  iniciar() { guardar(localStorage, K, '1'); },

  activa() { return leer(localStorage, K) === '1'; },

  /** Salió sin cambiar la clave: cierra la sesión temporal (solo en este navegador).
   *  Devuelve la misma promesa si ya se está cerrando, para que el login pueda esperarla. */
  cancelar() {
    if (cancelando) return cancelando;
    if (!this.activa()) return Promise.resolve();
    cancelando = (async () => {
      try { await (await import('./cloud.js')).nube.salir(); } catch { /* sin conexión */ }
      guardar(localStorage, K, null);
      cancelando = null;
    })();
    return cancelando;
  },

  /** Clave cambiada: cierra la sesión en todos los dispositivos y deja el correo listo para el login. */
  async terminar(correo) {
    guardar(localStorage, K, null);
    guardar(sessionStorage, K_CORREO, correo);
    try { await (await import('./cloud.js')).nube.salirDeTodo(); } catch { /* sin conexión */ }
    if (sesion.actual()?.nube) await sesion.cerrar();
  },

  /** Correo para prellenar el login después de cambiar la clave (se usa una sola vez). */
  correoParaLogin() {
    const c = leer(sessionStorage, K_CORREO);
    guardar(sessionStorage, K_CORREO, null);
    return c;
  },
};
