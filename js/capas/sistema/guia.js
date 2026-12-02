// Guía de bienvenida paso a paso: la primera vez que un niño, una familia o un docente
// entra al sistema, Isabella le explica de qué trata su perfil y qué puede hacer.
// Cada paso puede resaltar un elemento del menú (data-mod) o de la barra superior.
// Cuentas en la nube: "ya vista" se guarda en la cuenta (sale una sola vez, en cualquier dispositivo).
// Perfiles de niño y adultos sin cuenta: se guarda en este dispositivo.

import { sesion } from '../../nucleo/sesion.js';
import { perfiles } from '../../nucleo/store.js';
import { isabellaAvatar, darVida } from '../../nucleo/sofi.js';
import { esc } from '../../nucleo/util.js';

const con = (nombre) => (nombre ? `, ${nombre}` : '');

const PASOS = {
  nino: (nombre) => [
    { emoji: '👋', titulo: `¡Hola${con(nombre)}!`, texto: 'Soy Isabella, la doctora de las sonrisas. Este es tu espacio para aprender a cuidar tus dientes jugando. ¡Te lo muestro!' },
    { foco: 'juegos', emoji: '🎮', titulo: 'Juegos', texto: 'Aquí hay juegos para aprender a cepillarte, comer rico y sano y espantar a las bacterias. Cada juego te regala estrellas ⭐.' },
    { foco: 'cuentos', emoji: '📚', titulo: 'Cuentos', texto: 'Historias de dientes y sonrisas para leer solo o con un adulto. ¡Al terminar un cuento también ganas estrellas!' },
    { foco: 'recordatorios', emoji: '⏰', titulo: 'Recordatorios', texto: 'Un reloj de cepillado de 2 minutos y un calendario donde marcas cada día que te cepillas.' },
    { foco: 'usuario', emoji: '⭐', titulo: 'Tu perfil', texto: 'Toca tu nombre arriba para ver tus estrellas, tus medallas y unirte al aula de tu profe.' },
    { emoji: '🎉', titulo: '¡Listo para empezar!', texto: 'Pide a un adulto que te acompañe, ¡las manos grandes ayudan! ¿Jugamos?', ir: { texto: '¡A jugar!', href: '#/app/juegos' } },
  ],
  familia: (nombre) => [
    { emoji: '👨‍👩‍👧', titulo: `¡Bienvenida, familia${nombre ? ` ${nombre}` : ''}!`, texto: 'Soy Isabella. Este espacio es para acompañar a sus niños en el cuidado de sus dientes, en casa y en el día a día.' },
    { foco: 'guias', emoji: '📖', titulo: 'Guías para la familia', texto: 'Higiene bucal según la edad, alimentación sana y consejos para acompañar el cepillado sin peleas.' },
    { foco: 'recordatorios', emoji: '⏰', titulo: 'Recordatorios', texto: 'Programe alarmas de cepillado, use el temporizador de 2 minutos y descargue los recordatorios al calendario de su celular.' },
    { foco: 'cuentos', emoji: '📚', titulo: 'Cuentos y juegos', texto: 'Léanlos juntos o déjelos jugar. También puede crear cuentos propios con fotos y textos de la familia.' },
    { foco: 'foro', emoji: '💬', titulo: 'Foro y contacto', texto: 'Comparta ideas y dudas con otras familias y docentes, o escríbanos directamente desde Contacto.' },
    { foco: 'docentes', emoji: '📊', titulo: 'Avance de mis niños', texto: 'Aquí ve las estrellas, los juegos y los cuentos de cada niño que tenga perfil en este dispositivo.' },
    { foco: 'usuario', emoji: '🧒', titulo: 'Perfiles de los niños', texto: 'Para que cada niño guarde sus estrellas y medallas, toque su nombre o su dibujo arriba y elija "Cambiar de usuario" para entrar con el perfil del niño.' },
    { emoji: '🎉', titulo: '¡Todo listo!', texto: 'Le recomendamos empezar por la guía "Higiene bucal según la edad".', ir: { texto: 'Ver guías', href: '#/app/guias' } },
  ],
  docente: (nombre) => [
    { emoji: '👩‍🏫', titulo: `¡Hola, profe${nombre ? ` ${nombre}` : ''}!`, texto: 'Soy Isabella. Este espacio le da herramientas para enseñar salud bucal en el aula y seguir el avance de sus estudiantes.' },
    { foco: 'docentes', emoji: '📊', titulo: 'Panel docente', texto: 'Cree sus aulas y comparta el código con los niños. Verá las estrellas y actividades de cada estudiante y podrá descargar reportes.' },
    { foco: 'guias', emoji: '📖', titulo: 'Guías', texto: 'Contenidos por edades, alimentación y una guía con ideas para trabajar la higiene bucal en clase.' },
    { foco: 'juegos', emoji: '🎮', titulo: 'Juegos y cuentos', texto: 'Úselos en clase o déjelos de tarea. También puede crear y enviar cuentos propios para la comunidad.' },
    { foco: 'foro', emoji: '💬', titulo: 'Foro', texto: 'Comparta experiencias y resuelva dudas con otros docentes y con las familias.' },
    { foco: 'usuario', emoji: '👤', titulo: 'Su cuenta', texto: 'Toque su nombre o su dibujo arriba para configurar su cuenta, ver los cuentos enviados o volver a ver esta guía.' },
    { emoji: '🎉', titulo: '¡Todo listo!', texto: 'Empiece creando su primera aula en el panel docente.', ir: { texto: 'Ir al panel docente', href: '#/app/docentes' } },
  ],
};

/** Rol de la guía y clave de "ya vista" para la sesión actual (null si no aplica, p. ej. invitado). */
function contexto() {
  const s = sesion.actual();
  if (!s) return null;
  if (s.tipo === 'nino') {
    const p = perfiles.activo();
    return p ? { rol: 'nino', clave: `mgdc:guia:nino:${p.id}`, nombre: p.apodo } : null;
  }
  if (s.tipo === 'adulto') {
    const rol = s.rol === 'docente' ? 'docente' : 'familia';
    if (s.nube) return { rol, nube: true, nombre: s.nombre || '' };
    return { rol, clave: `mgdc:guia:${rol}`, nombre: s.nombre || '' };
  }
  return null;
}

const yaVista = (clave) => { try { return localStorage.getItem(clave) === '1'; } catch { return true; } };
const marcarVista = (clave) => { try { localStorage.setItem(clave, '1'); } catch { /* sin almacenamiento */ } };
// Caché local por cuenta: evita consultar la sesión de Supabase en cada cambio de vista.
const claveCuenta = (id) => `mgdc:guia:cuenta:${id}`;
const nube = () => import('../../nucleo/cloud.js').then((m) => m.nube);

let cuentaId = null;
let revisando = false;

/** Marca la guía como vista: en la cuenta (si hay nube) o en este dispositivo. */
function marcar(c) {
  if (!c.nube) { marcarVista(c.clave); return; }
  if (cuentaId) marcarVista(claveCuenta(cuentaId));
  nube().then((n) => n.marcarGuiaVista()).then((id) => { if (id) marcarVista(claveCuenta(id)); }).catch(() => { /* sin conexión: se reintenta la próxima vez */ });
}

/** ¿Esta sesión tiene guía? (para mostrar "Ver la guía otra vez" en el menú). */
export const tieneGuia = () => Boolean(contexto());

/** Muestra la guía solo la primera vez: cuenta nueva, o perfil/rol nuevo en el dispositivo si no hay cuenta. */
export async function mostrarSiPrimeraVez() {
  const c = contexto();
  if (!c || abierta || revisando) return;
  if (!c.nube) { if (!yaVista(c.clave)) mostrar(); return; }
  revisando = true;
  try {
    const n = await nube();
    const g = await n.estadoGuia();
    if (!g) return;
    cuentaId = g.id;
    if (yaVista(claveCuenta(g.id))) return;
    if (g.pendiente) { mostrar(); return; }
    // Cuenta antigua: se guarda en la cuenta para no volver a calcularlo.
    marcarVista(claveCuenta(g.id));
    if (!g.marcada) n.marcarGuiaVista().catch(() => { /* sin conexión */ });
  } catch { /* sin nube: no se muestra */ } finally {
    revisando = false;
  }
}

const visible = (el) => {
  if (!el) return false;
  const r = el.getBoundingClientRect();
  return r.width > 0 && r.height > 0 && r.right > 0 && r.left < innerWidth && r.bottom > 0 && r.top < innerHeight;
};

/**
 * Elemento visible a resaltar: el enlace del módulo (menú lateral o barra inferior) o el botón del usuario.
 * En el celular, si el módulo no está en la barra inferior, se resalta el botón "Más" ({ enMas: true }).
 */
function objetivo(foco) {
  if (!foco) return null;
  const lista = foco === 'usuario'
    ? [document.getElementById('usuario-btn')]
    : [...document.querySelectorAll(`.sis [data-mod="${foco}"]`)];
  const el = lista.find(visible);
  if (el) return { el, enMas: false };
  const mas = foco === 'usuario' ? null : document.getElementById('tab-mas');
  return visible(mas) ? { el: mas, enMas: true } : null;
}

let abierta = null;

export function mostrar() {
  const c = contexto();
  if (!c || abierta) return;
  // "Familia Gómez" → "Gómez" y "Profe Marta" → "Marta": el saludo ya dice "familia" o "profe".
  const palabras = c.nombre.trim().split(/\s+/).filter(Boolean);
  if (c.rol !== 'nino' && palabras.length > 1 && /^(familia|profe|profesor|profesora|docente)$/i.test(palabras[0])) palabras.shift();
  const nombre = palabras[0] || '';
  const pasos = PASOS[c.rol](esc(nombre));
  let i = 0;

  const capa = document.createElement('div');
  capa.className = 'guia';
  capa.innerHTML = `
    <div class="guia-velo"></div>
    <div class="guia-foco" hidden></div>
    <section class="guia-tarjeta" role="dialog" aria-modal="true" aria-labelledby="guia-titulo" aria-describedby="guia-texto">
      <button type="button" class="guia-saltar" data-accion="saltar">Saltar guía</button>
      <div class="guia-cabeza">
        ${isabellaAvatar({ clase: 'guia-isabella', tam: 84 })}
        <span class="guia-emoji" aria-hidden="true"></span>
      </div>
      <p class="guia-paso" aria-live="polite"></p>
      <h2 id="guia-titulo"></h2>
      <p id="guia-texto"></p>
      <p class="guia-mas" hidden>Lo encuentra en el botón <strong>Más</strong> de abajo.</p>
      <div class="guia-puntos" aria-hidden="true">${pasos.map(() => '<span></span>').join('')}</div>
      <div class="guia-botones">
        <button type="button" class="btn btn-claro" data-accion="atras">Atrás</button>
        <button type="button" class="btn" data-accion="siguiente">Siguiente</button>
      </div>
    </section>`;
  document.body.append(capa);
  darVida(capa);
  abierta = capa;

  const tarjeta = capa.querySelector('.guia-tarjeta');
  const foco = capa.querySelector('.guia-foco');
  const atras = capa.querySelector('[data-accion="atras"]');
  const sig = capa.querySelector('[data-accion="siguiente"]');
  const enfocadoAntes = document.activeElement;

  const ubicarFoco = () => {
    const o = objetivo(pasos[i].foco);
    const el = o?.el;
    foco.hidden = !el;
    capa.classList.toggle('con-foco', Boolean(el));
    capa.querySelector('.guia-mas').hidden = !o?.enMas;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const m = 6;
    Object.assign(foco.style, { left: `${r.left - m}px`, top: `${r.top - m}px`, width: `${r.width + m * 2}px`, height: `${r.height + m * 2}px` });
    // Si el elemento queda en la mitad de abajo, la tarjeta sube; si no, baja.
    tarjeta.classList.toggle('arriba', r.top + r.height / 2 > innerHeight / 2);
  };

  const pintar = () => {
    const p = pasos[i];
    capa.querySelector('.guia-emoji').textContent = p.emoji;
    capa.querySelector('.guia-paso').textContent = `Paso ${i + 1} de ${pasos.length}`;
    capa.querySelector('#guia-titulo').innerHTML = p.titulo;
    capa.querySelector('#guia-texto').textContent = p.texto;
    capa.querySelectorAll('.guia-puntos span').forEach((s, k) => s.classList.toggle('activo', k === i));
    atras.hidden = i === 0;
    const ultimo = i === pasos.length - 1;
    sig.textContent = ultimo ? (p.ir?.texto || '¡Empezar!') : 'Siguiente';
    capa.querySelector('.guia-saltar').hidden = ultimo;
    tarjeta.classList.remove('entra');
    void tarjeta.offsetWidth;
    tarjeta.classList.add('entra');
    ubicarFoco();
    sig.focus({ preventScroll: true });
  };

  const cerrar = (destino) => {
    marcar(c);
    removeEventListener('resize', ubicarFoco);
    document.removeEventListener('keydown', teclas, true);
    capa.remove();
    abierta = null;
    if (destino) location.hash = destino;
    else enfocadoAntes?.focus?.({ preventScroll: true });
  };

  function teclas(e) {
    if (e.key === 'Escape') { e.preventDefault(); cerrar(); }
    else if (e.key === 'ArrowRight' && i < pasos.length - 1) { i++; pintar(); }
    else if (e.key === 'ArrowLeft' && i > 0) { i--; pintar(); }
    else if (e.key === 'Tab') {
      // Mantiene el foco del teclado dentro de la guía.
      const f = [...tarjeta.querySelectorAll('button:not([hidden])')];
      const k = f.indexOf(document.activeElement);
      e.preventDefault();
      f[(k + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
    }
  }

  capa.addEventListener('click', (e) => {
    const a = e.target.closest('[data-accion]')?.dataset.accion;
    if (a === 'saltar') cerrar();
    else if (a === 'atras' && i > 0) { i--; pintar(); }
    else if (a === 'siguiente') {
      if (i < pasos.length - 1) { i++; pintar(); } else cerrar(pasos[i].ir?.href);
    }
  });
  addEventListener('resize', ubicarFoco);
  document.addEventListener('keydown', teclas, true);
  pintar();
}
