// Juego: Memoria de hábitos. Encontrar parejas.
// 5 niveles: de 3 a 10 parejas; en los primeros se pueden ver las cartas un momento
// y el último tiene tiempo límite.

import { juegoConNiveles, festejo, sacudir, cuentaAtras } from './comun.js';
import { barajar, sonido } from '../../../nucleo/util.js';
import { efecto } from './audio.js';

const FICHAS = [
  { e: '<img class="emo" src="icons/cepillo.svg" alt="">', n: 'Cepillo de dientes' },
  { e: '🦷', n: 'Diente sano' },
  { e: '💧', n: 'Agua' },
  { e: '🍎', n: 'Fruta' },
  { e: '🥛', n: 'Leche' },
  { e: '🧑‍⚕️', n: 'Odontólogo' },
  { e: '💦', n: 'Espuma de crema dental' },
  { e: '👨‍👩‍👧', n: 'Familia que acompaña' },
  { e: '🥕', n: 'Zanahoria' },
  { e: '😁', n: 'Sonrisa sana' },
];

const NIVELES = [
  { nombre: 'Tres parejas', desc: '6 cartas. Primero las verás un momento: ¡memorízalas!', parejas: 3, vistazo: 2500, columnas: 3, tiempo: 0 },
  { nombre: 'Cuatro parejas', desc: '8 cartas. Las verás un poquito antes de empezar.', parejas: 4, vistazo: 2000, columnas: 4, tiempo: 0 },
  { nombre: 'Seis parejas', desc: '12 cartas y un vistazo muy cortito.', parejas: 6, vistazo: 1200, columnas: 4, tiempo: 0 },
  { nombre: 'Ocho parejas', desc: '16 cartas y sin vistazo. ¡Pura memoria!', parejas: 8, vistazo: 0, columnas: 4, tiempo: 0 },
  { nombre: 'Gran memoria', desc: '20 cartas en 2 minutos. ¡El reto final!', parejas: 10, vistazo: 0, columnas: 5, tiempo: 120 },
];

export function iniciar(zona) {
  let espera, vistazo, cancelarTiempo;
  const parar = () => { clearTimeout(espera); clearTimeout(vistazo); cancelarTiempo?.(); cancelarTiempo = null; };

  const jugar = (nivel, cfg, fin) => {
    parar();
    const fichas = barajar(FICHAS).slice(0, cfg.parejas);
    const cartas = barajar([...fichas, ...fichas]).map((f, i) => ({ ...f, i }));
    let abiertas = [];
    let parejas = 0;
    let intentos = 0;
    let bloqueado = cfg.vistazo > 0;
    let terminado = false;
    const inicio = Date.now();

    zona.innerHTML = `
      <div class="marcador"><span>🏁 Nivel ${nivel}</span><span>🔁 Intentos: <b id="int">0</b></span><span>✅ Parejas: <b id="par">0</b> / ${cfg.parejas}</span></div>
      ${cfg.tiempo ? '<div class="barra barra-tiempo" id="tiempo" aria-hidden="true"><i></i></div>' : ''}
      <p class="centro suave" id="aviso">${cfg.vistazo ? '👀 ¡Memoriza las cartas!' : 'Voltea dos cartas y encuentra las parejas.'}</p>
      <div class="memoria" style="--cols:${cfg.columnas}">${cartas.map((c) => `<button class="carta${cfg.vistazo ? ' volteada' : ''}" data-i="${c.i}" aria-label="Carta oculta">${c.e}</button>`).join('')}</div>`;

    const botones = [...zona.querySelectorAll('.carta')];

    const empezarJuego = () => {
      bloqueado = false;
      zona.querySelector('#aviso').textContent = 'Voltea dos cartas y encuentra las parejas.';
      if (cfg.tiempo) cancelarTiempo = cuentaAtras(zona.querySelector('#tiempo'), cfg.tiempo, () => terminar(false));
    };

    if (cfg.vistazo) {
      vistazo = setTimeout(() => {
        botones.forEach((b) => b.classList.remove('volteada'));
        efecto('voltear');
        empezarJuego();
      }, cfg.vistazo);
    } else empezarJuego();

    function terminar(completo) {
      if (terminado) return;
      terminado = true;
      cancelarTiempo?.();
      const seg = Math.round((Date.now() - inicio) / 1000);
      const est = !completo ? (parejas >= cfg.parejas * 0.6 ? 1 : 0)
        : intentos <= Math.ceil(cfg.parejas * 1.5) ? 3 : intentos <= Math.ceil(cfg.parejas * 2.3) ? 2 : 1;
      espera = setTimeout(() => fin({
        puntaje: Math.max(100, parejas * 250 - intentos * 30 - seg * 3),
        estrellas: est,
        mensaje: completo
          ? `¡Encontraste las ${cfg.parejas} parejas en ${intentos} intentos! Cepillo, agua, fruta, familia y odontólogo: el equipo de una sonrisa sana.`
          : `¡Se acabó el tiempo! Encontraste ${parejas} de ${cfg.parejas} parejas. Inténtalo otra vez.`,
      }), completo ? 700 : 300);
    }

    botones.forEach((b) => b.addEventListener('click', () => {
      const c = cartas[b.dataset.i];
      if (bloqueado || terminado || abiertas.length === 2 || b.classList.contains('volteada') || b.classList.contains('hecha')) return;
      b.classList.add('volteada');
      b.setAttribute('aria-label', c.n);
      efecto('voltear');
      abiertas.push(b);
      if (abiertas.length < 2) return;

      intentos++;
      zona.querySelector('#int').textContent = intentos;
      const [a, d] = abiertas;
      if (cartas[a.dataset.i].n === cartas[d.dataset.i].n) {
        a.classList.add('hecha'); d.classList.add('hecha');
        abiertas = [];
        parejas++;
        zona.querySelector('#par').textContent = parejas;
        sonido('bien');
        festejo(d, '¡Pareja! ✨');
        if (parejas === cfg.parejas) terminar(true);
      } else {
        sacudir(a); sacudir(d);
        espera = setTimeout(() => {
          [a, d].forEach((x) => { x.classList.remove('volteada'); x.setAttribute('aria-label', 'Carta oculta'); });
          abiertas = [];
        }, 900);
      }
    }));
  };

  juegoConNiveles(zona, {
    id: 'memoria',
    titulo: 'Memoria de hábitos',
    icono: '🃏',
    instrucciones: 'Voltea dos cartas a la vez y encuentra las parejas iguales. ¡Usa la menor cantidad de intentos! Cada nivel tiene más cartas.',
    niveles: NIVELES,
    jugar,
  });
  return parar;
}
