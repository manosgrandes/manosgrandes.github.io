// Juego: Atrapa las bacterias. Tocar bacterias antes de que desaparezcan; evitar los dulces.
// 5 niveles: aparecen dulces, bacterias fuertes (dos toques) y bacterias que se mueven.

import { juegoConNiveles, festejo, sacudir } from './comun.js';
import { sonido } from '../../../nucleo/util.js';
import { efecto } from './audio.js';

const NIVELES = [
  { nombre: 'Calentamiento', desc: 'Solo bacterias, sin trampas. Atrapa 6 para ganar una estrella.', duracion: 30, dulce: 0, fuerte: 0, mueve: false, vida: [1900, 1300], ritmo: [1000, 650], meta: [6, 12, 18] },
  { nombre: 'Cuidado con los dulces', desc: 'Ahora aparecen dulces. ¡No los toques, te quitan puntos!', duracion: 30, dulce: 0.15, fuerte: 0, mueve: false, vida: [1700, 1100], ritmo: [900, 550], meta: [10, 18, 26] },
  { nombre: 'Bacterias fuertes', desc: 'Las bacterias grandes necesitan dos toques. ¡Valen el doble!', duracion: 30, dulce: 0.18, fuerte: 0.2, mueve: false, vida: [1600, 1000], ritmo: [850, 480], meta: [14, 22, 30] },
  { nombre: '¡Se mueven!', desc: 'Las bacterias corren por los dientes. Síguelas con el dedo.', duracion: 30, dulce: 0.22, fuerte: 0.22, mueve: true, vida: [1550, 950], ritmo: [800, 450], meta: [16, 26, 34] },
  { nombre: 'Invasión', desc: '35 segundos de bacterias rápidas, fuertes y muchos dulces. ¡Tú puedes!', duracion: 35, dulce: 0.26, fuerte: 0.28, mueve: true, vida: [1400, 800], ritmo: [700, 380], meta: [20, 30, 40] },
];

const mezclar = (a, b, t) => Math.round(a + (b - a) * t);

export function iniciar(zona) {
  let reloj, generador;
  const detenerTodo = () => { clearInterval(reloj); clearTimeout(generador); };

  const jugar = (nivel, cfg, fin) => {
    detenerTodo();
    let restante = cfg.duracion;
    let puntos = 0;
    let atrapadas = 0;
    let terminado = false;

    zona.innerHTML = `
      <div class="marcador"><span>🏁 Nivel ${nivel}</span><span id="reloj">⏱️ <b id="t">${cfg.duracion}</b> s</span><span>🦠 <b id="a">0</b> / ${cfg.meta[2]}</span><span>⭐ <b id="p">0</b></span></div>
      <div class="tablero-bacterias" id="tablero" aria-label="Dientes con bacterias">
        <div class="diente-fondo">${'<i></i>'.repeat(8)}</div>
      </div>
      <p class="centro suave">Toca 🦠 = +10${cfg.fuerte ? ' · <span class="bicho-ej">🦠</span> grande: 2 toques = +20' : ''} · <img class="emo" src="icons/cepillo.svg" alt=""> = ¡limpieza total!${cfg.dulce ? ' · No toques 🍬 = −15' : ''}</p>`;
    const tablero = zona.querySelector('#tablero');

    const actualizar = () => {
      zona.querySelector('#a').textContent = atrapadas;
      zona.querySelector('#p').textContent = puntos;
    };

    const crear = () => {
      if (terminado) return;
      const avance = (cfg.duracion - restante) / cfg.duracion; // 0 → 1 a lo largo de la partida
      const azar = Math.random();
      const tipo = azar < cfg.dulce ? 'dulce' : azar < cfg.dulce + 0.08 ? 'cepillo' : 'bacteria';
      const fuerte = tipo === 'bacteria' && Math.random() < cfg.fuerte;
      let toques = fuerte ? 2 : 1;
      const b = document.createElement('button');
      b.className = `bicho${fuerte ? ' fuerte' : ''}`;
      b.type = 'button';
      b.innerHTML = { bacteria: '🦠', dulce: ['🍬', '🍭', '🍩'][Math.floor(Math.random() * 3)], cepillo: '<img class="emo" src="icons/cepillo.svg" alt="">' }[tipo];
      b.setAttribute('aria-label', { bacteria: fuerte ? 'Bacteria fuerte' : 'Bacteria', dulce: 'Dulce', cepillo: 'Cepillo mágico' }[tipo]);
      b.style.left = `${5 + Math.random() * 80}%`;
      b.style.top = `${5 + Math.random() * 76}%`;
      b.dataset.tipo = tipo;
      const vida = mezclar(cfg.vida[0], cfg.vida[1], avance) + (fuerte ? 500 : 0);
      if (cfg.mueve && tipo === 'bacteria') {
        b.classList.add('corre');
        b.style.setProperty('--dx', `${Math.round(Math.random() * 160 - 80)}px`);
        b.style.setProperty('--dy', `${Math.round(Math.random() * 120 - 60)}px`);
        b.style.setProperty('--dur', `${vida}ms`);
      }
      const quitar = setTimeout(() => b.remove(), vida);
      b.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        // Una bacteria ya atrapada (por el cepillo mágico o un toque doble) no suma otra vez.
        if (terminado || b.classList.contains('atrapado')) return;
        if (tipo === 'bacteria' && --toques > 0) {
          efecto('golpe');
          b.classList.add('herida');
          festejo(b, '¡Otra vez!');
          return;
        }
        clearTimeout(quitar);
        if (tipo === 'bacteria') {
          const v = fuerte ? 20 : 10;
          puntos += v; atrapadas++; efecto('pop'); festejo(b, `+${v}`);
        }
        if (tipo === 'dulce') { puntos = Math.max(0, puntos - 15); sonido('mal'); festejo(b, '−15', false); sacudir(tablero); }
        if (tipo === 'cepillo') {
          // Sin las que ya se tocaron (siguen visibles 300 ms mientras desaparecen): no se cuentan dos veces.
          const todas = [...tablero.querySelectorAll('.bicho[data-tipo="bacteria"]:not(.atrapado)')];
          puntos += 10 * todas.length + 5;
          atrapadas += todas.length;
          todas.forEach((x) => { x.classList.add('atrapado'); setTimeout(() => x.remove(), 300); });
          tablero.classList.remove('barrido'); void tablero.offsetWidth; tablero.classList.add('barrido');
          sonido('fin');
        }
        // Si corría, se queda donde fue atrapada mientras desaparece.
        if (b.classList.contains('corre')) b.style.translate = getComputedStyle(b).translate;
        b.classList.add('atrapado');
        setTimeout(() => b.remove(), 300);
        actualizar();
      });
      tablero.append(b);
      generador = setTimeout(crear, mezclar(cfg.ritmo[0], cfg.ritmo[1], avance));
    };

    reloj = setInterval(() => {
      restante--;
      zona.querySelector('#t').textContent = restante;
      if (restante <= 5) { zona.querySelector('#reloj').classList.add('urge'); if (restante > 0) efecto('tic'); }
      if (restante <= 0) {
        terminado = true;
        detenerTodo();
        const [m1, m2, m3] = cfg.meta;
        const est = atrapadas >= m3 ? 3 : atrapadas >= m2 ? 2 : atrapadas >= m1 ? 1 : 0;
        fin({
          puntaje: puntos, estrellas: est,
          mensaje: `Atrapaste ${atrapadas} bacterias${est < 3 ? ` (para 3 estrellas necesitas ${m3})` : ''}. Las bacterias aman el azúcar: por eso cepillarte después de comer las mantiene lejos.`,
        });
      }
    }, 1000);
    crear();
  };

  juegoConNiveles(zona, {
    id: 'bacterias',
    titulo: 'Atrapa las bacterias',
    icono: '🦠',
    instrucciones: 'Las bacterias quieren hacer caries. ¡Tócalas rápido! Si aparece el cepillo mágico, tócalo para limpiar todo. En cada nivel hay nuevas sorpresas.',
    niveles: NIVELES,
    jugar,
  });
  return detenerTodo;
}
