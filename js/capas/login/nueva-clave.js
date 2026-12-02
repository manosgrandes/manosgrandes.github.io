// Nueva contraseña (#/nueva-clave): se llega desde el botón del correo "Cambia tu contraseña".
// Va fuera del sistema y con el diseño del login: quien recupera su clave no ve el menú.
//   · El enlace del correo abre una sesión temporal de recuperación (ver js/app.js).
//   · Al actualizar: guarda la clave, cierra la sesión en todos los dispositivos y lleva al login.
//   · Si la persona sale sin cambiarla, la sesión temporal se cierra (ver recuperacion.js).

import { nubeActiva } from '../../config.js';
import { aviso, $, esc } from '../../nucleo/util.js';
import { icono } from '../../nucleo/iconos.js';
import { iniciarFondo } from './fondo.js';
import { temaGuardado, botonTema, conectarTema } from '../../nucleo/tema.js';
import { recuperacion } from '../../nucleo/recuperacion.js';

const MINIMO = 8;

export async function render(raiz) {
  const oscuro = temaGuardado();
  raiz.innerHTML = `
  <div class="lg" data-tema="${oscuro ? 'oscuro' : 'claro'}">
    <section class="lg-arte">
      <div class="lg-vivo" aria-hidden="true">
        <span class="lg-mancha m1"></span><span class="lg-mancha m2"></span><span class="lg-mancha m3"></span><span class="lg-mancha m4"></span>
        <canvas class="lg-red" id="lg-red"></canvas>
      </div>
      <div class="lg-centro">
        <div class="lg-logo"><img class="lg-video" src="video/dientin-hola.webp" alt="Dientín"></div>
        <h2 class="lg-titulo">Manos Grandes,<br><span>Dientes Chiquitos</span></h2>
        <p class="lg-lema">Tu cuenta está segura. Elige una contraseña nueva y vuelve a entrar.</p>
      </div>
    </section>
    <section class="lg-panel">
      <div class="lg-arriba">
        <a class="lg-volver" href="#/entrar?como=adulto">${icono('atras', { tam: 18 })} Entrar</a>
        ${botonTema(oscuro, 'lg-tema')}
      </div>
      <div class="lg-tarjeta" id="nc-tarjeta"><p class="lg-sub">Revisando el enlace…</p></div>
    </section>
  </div>`;
  conectarTema(raiz.querySelector('.lg'));
  const lg = raiz.querySelector('.lg');
  const detenerFondo = iniciarFondo($('#lg-red', raiz), { oscuro: () => lg.dataset.tema === 'oscuro' });
  const tarjeta = $('#nc-tarjeta', raiz);

  let actualizada = false;
  const limpiar = () => {
    detenerFondo();
    // Salió sin cambiar la clave: la sesión temporal del enlace no debe quedar abierta.
    if (!actualizada) recuperacion.cancelar();
  };

  let cuenta = null;
  if (nubeActiva()) {
    const { nube } = await import('../../nucleo/cloud.js');
    cuenta = await nube.cuentaActual().catch(() => null);
  }
  if (!cuenta || !recuperacion.activa()) {
    recuperacion.cancelar();
    tarjeta.innerHTML = `
      <header class="lg-cabeza"><h1>Enlace no válido</h1>
        <p>Este enlace venció o ya se usó. Los enlaces para cambiar la contraseña sirven una sola vez y duran 1 hora.</p></header>
      <a class="btn btn-grande lg-ancho" href="#/entrar?como=adulto">Pedir otro enlace ${icono('flecha', { tam: 18 })}</a>
      <p class="lg-nota">En la pantalla de entrada escribe tu correo y toca «¿Olvidaste tu contraseña?».</p>`;
    return limpiar;
  }

  const ojo = (id) => `<button type="button" data-ver="${id}" aria-label="Mostrar contraseña">${icono('ojo', { tam: 20 })}</button>`;
  tarjeta.innerHTML = `
    <header class="lg-cabeza">
      <h1>Nueva contraseña</h1>
      <p>${cuenta.nombre ? `Hola, ${esc(cuenta.nombre)}. ` : ''}Escribe la nueva contraseña para <strong>${esc(cuenta.correo)}</strong>.</p>
    </header>
    <form id="form-clave" class="lg-form" novalidate>
      <input type="email" autocomplete="username" value="${esc(cuenta.correo)}" hidden>
      <label class="lg-campo"><span>Nueva contraseña</span>
        <span class="lg-clave"><input id="clave" type="password" minlength="${MINIMO}" required autocomplete="new-password" aria-label="Nueva contraseña" aria-describedby="nc-ayuda">${ojo('clave')}</span></label>
      <label class="lg-campo"><span>Confirmar contraseña</span>
        <span class="lg-clave"><input id="clave2" type="password" minlength="${MINIMO}" required autocomplete="new-password" aria-label="Confirmar contraseña" aria-describedby="nc-ayuda">${ojo('clave2')}</span></label>
      <p id="nc-ayuda" class="lg-nota" aria-live="polite" style="text-align:left;margin:0"></p>
      <button class="btn btn-grande lg-ancho lg-brilla" disabled>Actualizar contraseña</button>
    </form>`;

  const clave = $('#clave', tarjeta);
  const clave2 = $('#clave2', tarjeta);
  const ayuda = $('#nc-ayuda', tarjeta);
  const boton = tarjeta.querySelector('.btn');

  tarjeta.querySelectorAll('[data-ver]').forEach((b) => b.addEventListener('click', () => {
    const campo = $(`#${b.dataset.ver}`, tarjeta);
    const ver = campo.type === 'password';
    campo.type = ver ? 'text' : 'password';
    b.setAttribute('aria-label', ver ? 'Ocultar contraseña' : 'Mostrar contraseña');
  }));

  const revisar = () => {
    const a = clave.value;
    const b = clave2.value;
    let msg = '';
    if (a && a.length < MINIMO) msg = `Usa al menos ${MINIMO} caracteres (llevas ${a.length}).`;
    else if (a && b && a !== b) msg = 'Las contraseñas no coinciden.';
    else if (a && b) msg = '✓ Las contraseñas coinciden.';
    ayuda.textContent = msg;
    ayuda.style.color = msg.startsWith('✓') ? 'var(--menta)' : msg ? 'var(--coral, #D9534F)' : '';
    const valida = a.length >= MINIMO && a === b;
    boton.disabled = !valida;
    return valida;
  };
  clave.addEventListener('input', revisar);
  clave2.addEventListener('input', revisar);

  $('#form-clave', tarjeta).addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!revisar()) return;
    boton.disabled = true;
    boton.textContent = 'Guardando…';
    const { nube } = await import('../../nucleo/cloud.js');
    try {
      await nube.cambiarClave(clave.value);
    } catch (err) {
      aviso(nube.mensajeError(err), 'mal');
      boton.textContent = 'Actualizar contraseña';
      revisar();
      return;
    }
    actualizada = true;
    await recuperacion.terminar(cuenta.correo);
    aviso('Contraseña actualizada. Inicia sesión con tu nueva contraseña.');
    location.hash = '#/entrar?como=adulto';
  });

  clave.focus();
  return limpiar;
}
