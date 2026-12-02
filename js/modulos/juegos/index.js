import { perfiles, progreso, JUEGOS } from '../../nucleo/store.js';
import { dientinDice } from '../../nucleo/character.js';
import { estrellas } from '../../nucleo/util.js';
import { sesion } from '../../nucleo/sesion.js';
import { nivelAbierto, TOTAL_NIVELES } from './games/niveles.js';

// color: fondo pastel de la tarjeta · tinta: color fuerte para borde, botón y detalles.
export const LISTA_JUEGOS = [
  { id: 'cepillado', icono: '<img class="emo" src="icons/cepillo.svg" alt="">', desc: 'Limpia todos los dientes de Dientín antes de que se acabe el tiempo.', edad: '3+', color: '#DDF0FD', tinta: '#4A9FE0' },
  { id: 'alimentos', icono: '🥕', desc: '¿Qué alimento cuida tus dientes? ¡Arma la lonchera saludable!', edad: '4+', color: '#E4F6EE', tinta: '#2FA77A' },
  { id: 'memoria', icono: '🃏', desc: 'Encuentra las parejas de los hábitos de higiene.', edad: '4+', color: '#EFEBFF', tinta: '#7C6AF2' },
  { id: 'bacterias', icono: '🦠', desc: 'Toca las bacterias rápido para proteger los dientes.', edad: '3+', color: '#FDE3EC', tinta: '#D9608E' },
  { id: 'quiz', icono: '❓', desc: 'Responde las preguntas de Dientín y gana estrellas.', edad: '5+', color: '#FFF5DC', tinta: '#E3A008' },
];

export function render(app) {
  const p = perfiles.activo();
  const mejor = p ? progreso.resumen(p.id).mejor : {};
  // Un adulto puede probar los juegos, pero las estrellas se guardan en el perfil de cada niño.
  const adulto = sesion.actual()?.tipo === 'adulto';
  app.innerHTML = `
  ${dientinDice(p ? `¡Vamos, ${p.apodo}! Tienes ${LISTA_JUEGOS.length} juegos. Cada uno tiene ${TOTAL_NIVELES} niveles: gana estrellas para abrir el siguiente.`
    : adulto ? `Hay ${LISTA_JUEGOS.length} juegos. Puede probarlos, pero para que el niño guarde sus estrellas debe entrar con su perfil.`
    : `¡Hay ${LISTA_JUEGOS.length} juegos para ti! Si creas tu perfil, guardo tus estrellas y medallas.`)}
  ${p ? '' : `<p><a class="btn btn-sol" href="#/entrar">🙂 ${adulto ? 'Entrar con el perfil del niño' : 'Entrar con mi perfil'}</a></p>`}
  <div class="rejilla rejilla-juegos" style="margin-top:1.5rem">
    ${LISTA_JUEGOS.map((j, n) => {
      const m = mejor[`juego:${j.id}`];
      return `<a class="juego-tarjeta" href="#/app/juegos/${j.id}" style="--jc:${j.color};--jt:${j.tinta};--retraso:${n * 60}ms">
        <span class="juego-edad">${j.edad} años</span>
        ${n >= 5 ? '<span class="juego-nuevo">¡Nuevo!</span>' : ''}
        <span class="icono">${j.icono}</span>
        <h3>${JUEGOS[`juego:${j.id}`]}</h3>
        <p>${j.desc}</p>
        <span class="juego-nivel">🗺️ Nivel ${nivelAbierto(j.id)} de ${TOTAL_NIVELES}</span>
        <span class="juego-pie">${m ? estrellas(m.estrellas) : '<span class="suave chico">Aún sin estrellas</span>'}<span class="juego-jugar">▶ Jugar</span></span>
      </a>`;
    }).join('')}
  </div>`;
}
