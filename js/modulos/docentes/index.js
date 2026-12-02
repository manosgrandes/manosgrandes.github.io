// Panel docente: seguimiento por aula (nube) y seguimiento de los perfiles del dispositivo (local).

import { perfiles, progreso, JUEGOS } from '../../nucleo/store.js';
import { nubeActiva } from '../../config.js';
import { esc, aviso, aCSV, descargar, fechaCorta, $ } from '../../nucleo/util.js';
import { ilusTitulo } from '../../nucleo/ilustraciones.js';
import { sesion } from '../../nucleo/sesion.js';

const ACTIVIDADES = Object.keys(JUEGOS);

// Nombres cortos para las columnas de la tabla (el nombre completo va en el título al pasar el mouse).
const CORTO = {
  'juego:cepillado': 'Cepillado',
  'juego:alimentos': 'Lonchera',
  'juego:memoria': 'Memoria',
  'juego:bacterias': 'Bacterias',
  'juego:quiz': 'Preguntas',
};
const corto = (a) => CORTO[a] || JUEGOS[a];

/** Convierte registros [{actividad, estrellas, puntaje, fecha}] en una fila resumen. */
function resumir(regs) {
  const mejor = {};
  for (const r of regs) if (!mejor[r.actividad] || r.estrellas > mejor[r.actividad]) mejor[r.actividad] = r.estrellas;
  const cuentos = Object.keys(mejor).filter((k) => k.startsWith('cuento:')).length;
  const total = Object.values(mejor).reduce((s, e) => s + e, 0);
  const ultima = regs.map((r) => r.fecha).sort().pop();
  return { mejor, cuentos, total, partidas: regs.length, ultima };
}

/** Mejor resultado de un juego: ★★☆ (de 3), o "—" si aún no lo juega. */
const estrellas = (n) => (n === undefined ? '<span class="suave" title="Aún no lo juega">—</span>'
  : `<span title="${n} de 3 estrellas" style="white-space:nowrap">${'★'.repeat(n)}<span class="suave">${'☆'.repeat(3 - n)}</span></span>`);

const LEYENDA = `<p class="suave chico" style="margin:.4rem 0 0">
  <strong>Cómo leer la tabla:</strong> en cada juego se muestra el mejor resultado (★★★ = 3 de 3 estrellas; — = aún no lo juega).
  <strong>Estrellas</strong> suma el mejor resultado de cada juego y cuento. <strong>Veces que jugó</strong> cuenta todas las partidas y lecturas.</p>`;

function tabla(filas, vacio = 'Todavía no hay estudiantes con actividad.') {
  if (!filas.length) return `<p class="suave">${vacio}</p>`;
  return `<div class="tabla-env"><table>
    <thead><tr><th>Apodo</th><th title="Suma del mejor resultado de cada juego y cuento">★ Estrellas</th><th title="Todas las partidas y lecturas">Veces que jugó</th>${ACTIVIDADES.map((a) => `<th title="${esc(JUEGOS[a])}">${esc(corto(a))}</th>`).join('')}<th>Cuentos leídos</th><th>Última vez</th>${filas[0].borrar ? '<th><span class="sr">Quitar</span></th>' : ''}</tr></thead>
    <tbody>${filas.map((f) => `<tr>
      <td><strong>${esc(f.apodo)}</strong></td><td>${f.r.total}</td><td>${f.r.partidas}</td>
      ${ACTIVIDADES.map((a) => `<td>${estrellas(f.r.mejor[a])}</td>`).join('')}
      <td>${f.r.cuentos}</td><td>${f.r.ultima ? fechaCorta(f.r.ultima) : '—'}</td>
      ${f.borrar ? `<td><button class="btn btn-mini btn-coral" data-borrar-est="${f.id}" data-apodo="${esc(f.apodo)}" title="Quitar del aula" aria-label="Quitar a ${esc(f.apodo)} del aula">🗑️</button></td>` : ''}
    </tr>`).join('')}</tbody></table></div>${LEYENDA}`;
}

/** Copia texto al portapapeles; si el navegador no da permiso, usa el método antiguo. */
async function copiar(texto) {
  try { await navigator.clipboard.writeText(texto); return true; } catch { /* sin permiso: método antiguo */ }
  const t = document.createElement('textarea');
  t.value = texto;
  t.setAttribute('readonly', '');
  t.style.cssText = 'position:fixed;opacity:0;top:0;left:0';
  document.body.append(t);
  t.select();
  let ok = false;
  try { ok = document.execCommand('copy'); } catch { /* no soportado */ }
  t.remove();
  return ok;
}

function csv(filas, nombre) {
  const cab = ['Apodo', 'Estrellas', 'Veces que jugó', ...ACTIVIDADES.map((a) => `${JUEGOS[a]} (mejor, de 3)`), 'Cuentos leídos', 'Última actividad'];
  descargar(`${nombre}.csv`, aCSV([cab, ...filas.map((f) => [
    f.apodo, f.r.total, f.r.partidas, ...ACTIVIDADES.map((a) => f.r.mejor[a] ?? ''), f.r.cuentos, f.r.ultima ? fechaCorta(f.r.ultima) : '',
  ])]), 'text/csv;charset=utf-8');
}

const PASOS = `
  <ol class="pila" style="margin:0;padding-left:1.3rem">
    <li><strong>Crea un aula</strong> con el nombre de tu grupo (ej.: Transición B). Recibirás un <strong>código de 6 letras</strong>.</li>
    <li><strong>Comparte el código</strong> con los niños. Cada uno entra como <strong>"Niña o niño"</strong>, crea su perfil y escribe el código en <strong>"¿Tienes un código de aula?"</strong> (o después en <strong>Mi perfil → Mi aula</strong>).</li>
    <li><strong>Mira su avance aquí</strong>: estrellas por juego y cuentos leídos. Toca <strong>🔄 Actualizar</strong> para ver lo más reciente y descárgalo en Excel.</li>
  </ol>`;

export async function render(app) {
  // La familia ve aquí el avance de sus niños en este dispositivo; las aulas son solo para docentes.
  const esFamilia = sesion.actual()?.rol === 'familia';
  app.innerHTML = `
  <div id="nube"></div>
  <section class="tarjeta pila" style="margin-top:1.5rem">
    <div class="fila entre"><h2 style="margin:0">${ilusTitulo('celular')}${esFamilia ? 'Mis niños en este dispositivo' : 'Perfiles en este dispositivo'}</h2>
      <div class="fila"><button class="btn btn-mini" id="csv-local">⬇️ Excel (CSV)</button><button class="btn btn-mini" onclick="print()">🖨️ Imprimir</button></div></div>
    <p class="suave">${esFamilia
      ? 'Estrellas, juegos y cuentos de cada perfil creado en este celular o computador. Funciona sin internet.'
      : 'Niños que juegan en <strong>este</strong> celular, tableta o computador (sin aula y sin internet). Útil si comparten un equipo del colegio.'}</p>
    <div id="tabla-local"></div>
  </section>`;

  const filasLocales = perfiles.lista().map((p) => ({ apodo: `${p.avatar} ${p.apodo}`, r: resumir(progreso.de(p.id)) }))
    .sort((a, b) => b.r.total - a.r.total);
  $('#tabla-local', app).innerHTML = filasLocales.length || !esFamilia
    ? tabla(filasLocales, 'Aún no hay perfiles de niños en este dispositivo.')
    : '<p class="suave">Aún no hay perfiles. Para crear uno, toque su nombre arriba, elija "Cambiar de usuario" y entre como niña o niño.</p>';
  $('#csv-local', app).addEventListener('click', () => csv(filasLocales, 'progreso-dispositivo'));

  const zona = $('#nube', app);
  if (esFamilia) {
    if (nubeActiva()) zona.innerHTML = `<p class="nota nota-info">Si el colegio usa la app, el profe le dará un <strong>código de aula</strong>. El niño lo escribe en <strong>Mi perfil → Mi aula</strong> para que su docente vea su avance.</p>`;
    return;
  }
  if (!nubeActiva()) {
    zona.innerHTML = `<div class="nota nota-info">Las <strong>aulas en línea</strong> (ver el avance de cada niño desde cualquier dispositivo) se activan al conectar el sitio a la nube gratuita (Supabase). Mientras tanto, usa el seguimiento por dispositivo de abajo.</div>`;
    return;
  }

  zona.innerHTML = '<p class="suave">Cargando…</p>';
  const { nube } = await import('../../nucleo/cloud.js');
  let u = null;
  try { u = await nube.usuario(); } catch (e) {
    // Un error (sin internet, base sin migrar) no es lo mismo que "no inició sesión".
    zona.innerHTML = `<div class="nota nota-mal pila"><p style="margin:0">No se pudo comprobar tu cuenta. ${esc(nube.mensajeError(e))}</p>
      <p style="margin:0"><button class="btn btn-mini" id="reintentar">🔄 Intentar de nuevo</button></p></div>`;
    $('#reintentar', zona).addEventListener('click', () => render(app));
    return;
  }
  // Si el administrador aprobó o rechazó la cuenta, la sesión guardada puede tener un rol viejo.
  const s = sesion.actual();
  if (u && s?.tipo === 'adulto' && s.nube && (s.rol !== u.rol || s.nombre !== u.nombre)) {
    sesion.iniciar('adulto', { nombre: u.nombre, rol: u.rol, nube: true });
    // Rechazada como docente: ahora es familia, se muestra la vista de familia.
    if (u.rol === 'familia' && !esFamilia) { render(app); return; }
  }
  if (!u) {
    zona.innerHTML = `<section class="tarjeta pila"><h2>${ilusTitulo('aula')}Mis aulas</h2>
      <p>Para crear aulas y ver el avance de tus estudiantes desde cualquier dispositivo, entra con tu <strong>correo y contraseña de docente</strong>.</p>
      <p><a class="btn" href="#/entrar?como=adulto">Iniciar sesión o crear cuenta</a></p></section>`;
    return;
  }
  if (u.rol === 'docente' && !u.aprobado) {
    zona.innerHTML = `<section class="tarjeta pila"><h2>⏳ Tu cuenta de docente está en revisión</h2>
      <p>Un administrador debe aprobarla antes de que puedas crear aulas. Mientras tanto puedes usar las guías, los cuentos, el foro y el seguimiento de este dispositivo.</p>
      <p><button class="btn btn-mini" id="revisar">🔄 Ya me aprobaron, revisar</button></p></section>`;
    $('#revisar', zona).addEventListener('click', () => render(app));
    return;
  }
  if (u.rol !== 'docente') {
    zona.innerHTML = `<p class="nota">Tu cuenta es de <strong>familia</strong>. Las aulas son para cuentas de docente.</p>`;
    return;
  }

  // Cada pintado tiene un turno: si el docente cambia de aula rápido, una respuesta vieja no pisa a la nueva.
  let turno = 0;
  const fallo = (e) => aviso(nube.mensajeError(e), 'mal');
  const pintar = async (aulaSel) => {
    const mio = ++turno;
    const aulas = await nube.misAulas();
    if (mio !== turno) return;
    const actual = aulas.find((a) => a.id === aulaSel) || aulas[0];
    zona.innerHTML = `
    <section class="tarjeta pila">
      <div class="fila entre"><h2 style="margin:0">${ilusTitulo('aula')}Mis aulas</h2><span class="suave">Hola, ${esc(u.nombre)}</span></div>
      <details class="nota nota-info" ${aulas.length ? '' : 'open'}><summary><strong>¿Cómo funciona?</strong> 3 pasos</summary>${PASOS}</details>
      <form id="nueva" class="fila"><label for="nueva-aula" class="sr">Nombre del aula nueva</label><input id="nueva-aula" name="nombre" required maxlength="80" placeholder="Nombre del aula (ej.: Transición B)" style="max-width:340px"><button class="btn btn-menta">➕ Crear aula</button></form>
      ${aulas.length ? `
        ${aulas.length > 1 ? `<p class="suave chico" style="margin:0">Elige el aula que quieres ver:</p>` : ''}
        <div class="fila" role="group" aria-label="Tus aulas">${aulas.map((a) => `<button class="btn btn-mini ${a.id === actual.id ? 'btn-sol' : ''}" aria-pressed="${a.id === actual.id}" data-aula="${a.id}">${esc(a.nombre)}</button>`).join('')}</div>
        <div class="nota">
          <p style="margin:0">Código del aula <strong>${esc(actual.nombre)}</strong>:</p>
          <p class="fila" style="margin:.2rem 0"><span style="font-size:1.8rem;letter-spacing:.2em;font-weight:900">${esc(actual.codigo)}</span>
            <button class="btn btn-mini" id="copiar-codigo" type="button">📋 Copiar código</button></p>
          <p style="margin:0" class="chico">Díctalo o escríbelo en el tablero. Cada niño lo escribe al crear su perfil (o en <strong>Mi perfil → Mi aula</strong>).</p>
        </div>
        <div class="fila"><button class="btn btn-mini" id="csv-aula">⬇️ Descargar Excel (CSV)</button><button class="btn btn-mini" id="recargar">🔄 Actualizar</button><button class="btn btn-mini btn-coral" id="borrar-aula">🗑️ Borrar aula</button></div>
        <h3 style="margin:.5rem 0 0" id="titulo-ests">Estudiantes</h3>
        <div id="tabla-aula"><p class="suave">Cargando estudiantes…</p></div>`
      : '<p class="suave">Aún no tienes aulas. Escribe un nombre arriba y toca <strong>Crear aula</strong>.</p>'}
    </section>`;

    $('#nueva', zona).addEventListener('submit', async (e) => {
      e.preventDefault();
      const nombre = String(new FormData(e.target).get('nombre') || '').trim();
      if (!nombre) { aviso('Escribe un nombre para el aula.', 'mal'); return; }
      const boton = e.target.querySelector('button');
      boton.disabled = true; // evita crear dos aulas con un doble clic
      try {
        const a = await nube.crearAula(nombre);
        aviso(`Aula creada. Código: ${a.codigo}`);
        await pintar(a.id);
      } catch (err) { aviso(`No se pudo crear: ${nube.mensajeError(err)}`, 'mal'); boton.disabled = false; }
    });
    zona.querySelectorAll('[data-aula]').forEach((b) => b.addEventListener('click', () => pintar(b.dataset.aula).catch(fallo)));
    if (!actual) return;

    $('#copiar-codigo', zona).addEventListener('click', async () => {
      if (await copiar(actual.codigo)) aviso(`Código ${actual.codigo} copiado.`);
      else aviso(`No se pudo copiar. El código es ${actual.codigo}.`, 'mal');
    });

    const ests = await nube.seguimientoAula(actual.id);
    if (mio !== turno) return;
    const filas = ests.map((e) => ({ id: e.id, apodo: e.apodo, r: resumir(e.progreso || []), borrar: true })).sort((a, b) => b.r.total - a.r.total);
    $('#titulo-ests', zona).textContent = `Estudiantes (${filas.length})`;
    $('#tabla-aula', zona).innerHTML = tabla(filas,
      `Aún no se ha unido nadie. Comparte el código <strong>${esc(actual.codigo)}</strong>: cada niño aparece aquí cuando termina su primer juego o cuento.`);
    zona.querySelectorAll('[data-borrar-est]').forEach((b) => b.addEventListener('click', async () => {
      if (!confirm(`¿Quitar a "${b.dataset.apodo}" del aula y borrar su progreso? No se puede deshacer.`)) return;
      try {
        await nube.borrarEstudiante(b.dataset.borrarEst);
        aviso('Estudiante quitado.');
        await pintar(actual.id);
      } catch (err) { fallo(err); }
    }));
    $('#csv-aula', zona).addEventListener('click', () => csv(filas, `progreso-${actual.codigo}`));
    $('#recargar', zona).addEventListener('click', () => pintar(actual.id).then(() => aviso('Datos actualizados.')).catch(fallo));
    $('#borrar-aula', zona).addEventListener('click', async () => {
      if (!confirm(`¿Borrar el aula "${actual.nombre}" con todos sus estudiantes y su progreso? No se puede deshacer.`)) return;
      try {
        await nube.borrarAula(actual.id);
        aviso('Aula borrada.');
        await pintar();
      } catch (err) { fallo(err); }
    });
  };
  try { await pintar(); } catch (e) { zona.innerHTML = `<p class="nota nota-mal">No se pudo cargar el panel. ${esc(nube.mensajeError(e))}</p>`; }
}
