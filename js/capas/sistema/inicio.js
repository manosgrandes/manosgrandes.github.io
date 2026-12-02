// Tablero de inicio del sistema: bienvenida y acceso a cada módulo según quién entró.

import { modulosPara } from './modulos.js';
import { sesion } from '../../nucleo/sesion.js';
import { perfiles, progreso, medallas, todasLasMedallas } from '../../nucleo/store.js';
import { isabellaMedio, isabellaAvatar, darVida } from '../../nucleo/sofi.js';
import { icono } from '../../nucleo/iconos.js';
import { ilustracion } from '../../nucleo/ilustraciones.js';
import { esc } from '../../nucleo/util.js';
import { nubeActiva } from '../../config.js';
import { rotarConsejos } from '../../nucleo/consejos.js';
import { esMovil, puedeOfrecer, mostrarInstalar } from '../../nucleo/instalar.js';

export function render(vista) {
  const s = sesion.actual();
  const id = sesion.identidad();
  const p = s.tipo === 'nino' ? perfiles.activo() : null;
  const r = p ? progreso.resumen(p.id) : null;
  const ganadas = p ? medallas(p.id).map((m) => m.id) : [];
  const hora = new Date().getHours();
  const saludo = hora < 12 ? 'Buenos días' : hora < 19 ? 'Buenas tardes' : 'Buenas noches';

  const texto = {
    nino: `¿Qué quieres hacer hoy? Juega, lee un cuento y gana estrellas.`,
    adulto: s.rol === 'docente' ? 'Acompaña a tu grupo: guías, panel docente y comunidad.' : 'Acompaña a tus niños: guías, recordatorios y cuentos para leer juntos.',
    invitado: 'Estás explorando. Crea un perfil desde "Cambiar de usuario" para guardar estrellas.',
  }[s.tipo];

  const mods = modulosPara(s.tipo, false, s.rol).filter((m) => m.id !== 'inicio');

  // Los 4 principales van como accesos grandes; el resto, abajo con su descripción (sin repetir).
  const rapidos = mods.slice(0, 4);
  const otros = mods.slice(4);
  vista.innerHTML = `
  <div id="alerta-admin"></div>
  <div id="aviso-instalar"></div>
  <section class="tab-bienvenida">
    <span class="tab-chispas" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>
    <div class="tab-bienvenida-txt">
      <p class="tab-fecha">${esc(new Date().toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'long' }))}</p>
      <h1>${saludo}, ${esc(id.nombre)} <span class="tab-saluda" aria-hidden="true">👋</span></h1>
      <p>${texto}</p>
      <a class="btn tab-cta" href="#/app/${s.tipo === 'adulto' ? 'guias' : 'juegos'}">${s.tipo === 'adulto' ? 'Ver guías' : '¡A jugar!'} ${icono('flecha', { tam: 18 })}</a>
    </div>
    ${isabellaMedio({ clase: 'tab-sofi' })}
  </section>

  <nav class="tab-rapidos" aria-label="Accesos rápidos">
    ${rapidos.map((m, i) => `<a href="#/app/${m.id}" style="--c:${m.color};--t:${m.tinte};--i:${i}"><span class="tab-burbuja" aria-hidden="true">${ilustracion(m.id) || m.icono}</span><span>${esc(m.corto || m.titulo)}</span></a>`).join('')}
  </nav>

  <div class="tab-fila">
    <section class="tab-consejo">
      ${isabellaAvatar({ tam: 72 })}
      <div>
        <p class="tab-consejo-titulo">Consejo de Isabella</p>
        <p class="tab-consejo-txt" id="tab-consejo-txt"></p>
      </div>
    </section>
    ${r ? `<section class="tarjeta tab-progreso">
      <h2>Tu progreso</h2>
      <dl>
        <div><dt>Estrellas</dt><dd>${r.totalEstrellas} <span aria-hidden="true">⭐</span></dd></div>
        <div><dt>Medallas</dt><dd>${ganadas.length} <span aria-hidden="true">🏅</span></dd></div>
        <div><dt>Actividades</dt><dd>${r.partidas} <span aria-hidden="true">🎯</span></dd></div>
      </dl>
    </section>` : `<section class="tarjeta tab-progreso">
      <h2>¿Por dónde empezar?</h2>
      <p class="suave" style="margin:0">${s.tipo === 'invitado' ? 'Prueba un juego o un cuento. Para guardar estrellas, entra con un perfil.' : 'Lee la guía "Higiene bucal según la edad" y descarga los recordatorios para tu celular.'}</p>
    </section>`}
  </div>

  ${otros.length ? `<div class="tab-titulo"><div><h2>Más herramientas</h2><p>${s.tipo === 'adulto' ? 'Comunidad, seguimiento y tu cuenta.' : 'Todo lo demás que puedes hacer.'}</p></div></div>
  <div class="tab-modulos">
    ${otros.map((m, i) => `
      <a class="tab-modulo" href="#/app/${m.id}" style="--c:${m.color};--t:${m.tinte};--i:${i}">
        <span class="tab-mosaico" aria-hidden="true">${ilustracion(m.id) || m.icono}</span>
        <span class="tab-modulo-txt"><strong>${esc(m.titulo)}</strong><span>${esc(m.desc)}</span></span>
        <span class="tab-ir" aria-hidden="true">${icono('flecha', { tam: 18 })}</span>
      </a>`).join('')}
  </div>` : ''}

  ${p ? `<section class="tab-medallas-sec">
    <div class="tab-titulo"><h2>Mis medallas</h2><a href="#/app/perfil">Ver todas</a></div>
    <div class="tab-medallas">${todasLasMedallas.map((m) => `<span class="tab-medalla ${ganadas.includes(m.id) ? '' : 'bloqueada'}" title="${esc(m.nombre)}"><span class="tab-burbuja">${m.icono}</span><small>${esc(m.nombre)}</small></span>`).join('')}</div>
  </section>` : ''}`;

  darVida(vista);
  rotarConsejos(vista.querySelector('#tab-consejo-txt'));
  const quitarAviso = avisoInstalar(vista);
  if (s.nube && nubeActiva()) avisarAdmin(vista);
  return quitarAviso;
}

/**
 * En el celular, si aún no se usa como app instalada: aviso para instalarla.
 * Se puede cerrar con la ✕ y no vuelve a salir (sigue disponible en el menú del nombre).
 */
function avisoInstalar(vista) {
  const zona = vista.querySelector('#aviso-instalar');
  const cerrado = () => { try { return localStorage.getItem('mgdc:instalar-cerrado') === 'si'; } catch { return false; } };
  const pintar = () => {
    if (!zona.isConnected) return;
    if (!esMovil() || !puedeOfrecer() || cerrado()) { zona.innerHTML = ''; return; }
    zona.innerHTML = `<div class="inst-banner" role="region" aria-label="Instalar la app">
      <span class="inst-banner-ico" aria-hidden="true"><img src="icons/icon-192.png" alt=""></span>
      <span class="inst-banner-txt"><strong>Tenla como app en tu celular</strong><span>Con un toque desde tu pantalla de inicio, y funciona sin internet.</span></span>
      <span class="inst-banner-botones">
        <button type="button" class="btn btn-mini btn-sol" data-inst="abrir">${icono('celular', { tam: 16 })} Instalar</button>
        <button type="button" class="inst-banner-cerrar" data-inst="cerrar" aria-label="No mostrar más">✕</button>
      </span>
    </div>`;
  };
  zona.addEventListener('click', (e) => {
    const a = e.target.closest('[data-inst]')?.dataset.inst;
    if (a === 'abrir') mostrarInstalar();
    if (a === 'cerrar') {
      try { localStorage.setItem('mgdc:instalar-cerrado', 'si'); } catch { /* sin almacenamiento */ }
      pintar();
    }
  });
  window.addEventListener('mgdc:instalar', pintar);
  pintar();
  return () => window.removeEventListener('mgdc:instalar', pintar);
}

/** Si es administrador y hay pendientes, muestra un aviso arriba del tablero. */
async function avisarAdmin(vista) {
  try {
    const { nube } = await import('../../nucleo/cloud.js');
    const u = await nube.usuario();
    if (!u?.admin) return;
    const a = await nube.avisosAdmin();
    const partes = [
      a.docentes && `${a.docentes} docente${a.docentes > 1 ? 's' : ''} por aprobar`,
      a.cuentos && `${a.cuentos} cuento${a.cuentos > 1 ? 's' : ''} por revisar`,
      a.reportes && `${a.reportes} mensaje${a.reportes > 1 ? 's' : ''} reportado${a.reportes > 1 ? 's' : ''}`,
    ].filter(Boolean);
    const zona = vista.querySelector('#alerta-admin');
    if (!partes.length || !zona) return;
    zona.innerHTML = `<div class="tab-alerta" role="status"><span>${icono('campana', { tam: 18 })} Tienes pendiente: ${partes.join(' · ')}.</span>
      <a class="btn btn-coral" href="#/app/admin">Revisar ahora</a></div>`;
  } catch { /* sin conexión */ }
}
