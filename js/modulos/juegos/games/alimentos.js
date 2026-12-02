// Juego: La lonchera saludable. Clasificar alimentos.
// 5 niveles: más alimentos, alimentos "tramposos" y menos tiempo para decidir.

import { juegoConNiveles, festejo, sacudir, cuentaAtras } from './comun.js';
import { barajar, sonido } from '../../../nucleo/util.js';
import { dientin } from '../../../nucleo/character.js';
import { efecto } from './audio.js';

// d: 1 = fácil de reconocer, 2 = tramposo (parece sano o no se sabe tanto).
const ALIMENTOS = [
  { e: '🍎', n: 'Manzana', sano: true, d: 1, por: 'La fruta crujiente ayuda a limpiar los dientes.' },
  { e: '🥕', n: 'Zanahoria', sano: true, d: 1, por: 'Masticar verduras crujientes fortalece tus dientes.' },
  { e: '🥛', n: 'Leche', sano: true, d: 1, por: 'La leche tiene calcio para dientes y huesos fuertes.' },
  { e: '🧀', n: 'Queso', sano: true, d: 1, por: 'El queso tiene calcio y protege tus dientes.' },
  { e: '💧', n: 'Agua', sano: true, d: 1, por: 'El agua es la mejor bebida: limpia la boca y no tiene azúcar.' },
  { e: '🍌', n: 'Banano', sano: true, d: 1, por: 'La fruta entera es mejor que el jugo.' },
  { e: '🥚', n: 'Huevo', sano: true, d: 1, por: 'El huevo te da energía y no tiene azúcar.' },
  { e: '🥦', n: 'Brócoli', sano: true, d: 1, por: 'Las verduras verdes son súper poderosas.' },
  { e: '🍐', n: 'Pera', sano: true, d: 1, por: 'Las frutas son un postre delicioso y sano.' },
  { e: '🍬', n: 'Caramelo', sano: false, d: 1, por: 'Los caramelos se pegan a los dientes y alimentan a las bacterias.' },
  { e: '🥤', n: 'Gaseosa', sano: false, d: 1, por: 'La gaseosa tiene mucho azúcar y ácido.' },
  { e: '🍭', n: 'Chupeta', sano: false, d: 1, por: 'Pasa mucho tiempo en la boca llenándola de azúcar.' },
  { e: '🍩', n: 'Rosquilla', sano: false, d: 1, por: 'Tiene mucho azúcar. Mejor solo de vez en cuando.' },
  { e: '🍫', n: 'Chocolatina', sano: false, d: 1, por: 'Es para ocasiones especiales y después… ¡a cepillarse!' },
  { e: '🧁', n: 'Ponqué', sano: false, d: 1, por: 'Es rico, pero mejor solo en celebraciones.' },
  { e: '🥒', n: 'Pepino', sano: true, d: 2, por: 'Es fresco, crujiente y tiene mucha agua.' },
  { e: '🍉', n: 'Patilla', sano: true, d: 2, por: 'Una fruta llena de agua: ¡refresca sin azúcar añadido!' },
  { e: '🍇', n: 'Uvas', sano: true, d: 2, por: 'Las frutas enteras son mejores que los dulces.' },
  { e: '🍗', n: 'Pollo', sano: true, d: 2, por: 'Las proteínas ayudan a crecer y no alimentan a las bacterias.' },
  { e: '🧃', n: 'Jugo de caja', sano: false, d: 2, por: 'Aunque diga "fruta", suele tener mucho azúcar. Mejor la fruta entera o agua.' },
  { e: '🍪', n: 'Galletas dulces', sano: false, d: 2, por: 'Se quedan pegadas entre los dientes y tienen azúcar.' },
  { e: '🍯', n: 'Miel', sano: false, d: 2, por: 'La miel también es azúcar y se pega a los dientes.' },
  { e: '🍦', n: 'Helado', sano: false, d: 2, por: 'Tiene mucho azúcar: es para ocasiones especiales.' },
  { e: '🍟', n: 'Papas fritas', sano: false, d: 2, por: 'Tienen mucha sal y grasa, y se quedan entre los dientes.' },
];

const NIVELES = [
  { nombre: 'Primera lonchera', desc: '6 alimentos fáciles. Piensa con calma.', rondas: 6, faciles: 6, tiempo: 0, pausa: 2600 },
  { nombre: 'Lonchera grande', desc: '8 alimentos fáciles. Sin prisa.', rondas: 8, faciles: 8, tiempo: 0, pausa: 2400 },
  { nombre: 'Contra reloj', desc: '8 alimentos y 10 segundos para decidir cada uno.', rondas: 8, faciles: 5, tiempo: 10, pausa: 2300 },
  { nombre: 'Alimentos tramposos', desc: '10 alimentos, algunos engañan. 7 segundos cada uno.', rondas: 10, faciles: 3, tiempo: 7, pausa: 2200 },
  { nombre: 'Chef experto', desc: '12 alimentos y solo 5 segundos para cada uno.', rondas: 12, faciles: 5, tiempo: 5, pausa: 2000 },
];

export function iniciar(zona) {
  let espera, cancelarTiempo;
  const parar = () => { clearTimeout(espera); cancelarTiempo?.(); cancelarTiempo = null; };

  const jugar = (nivel, cfg, fin) => {
    parar();
    const faciles = barajar(ALIMENTOS.filter((a) => a.d === 1)).slice(0, cfg.faciles);
    const dificiles = barajar(ALIMENTOS.filter((a) => a.d === 2)).slice(0, cfg.rondas - faciles.length);
    const ronda = barajar([...faciles, ...dificiles]);
    let i = 0;
    let aciertos = 0;
    let racha = 0;

    const mostrar = () => {
      const a = ronda[i];
      zona.innerHTML = `
        <div class="marcador"><span>🏁 Nivel ${nivel}</span><span>🍱 ${i + 1} / ${ronda.length}</span><span>✅ ${aciertos}</span>${racha >= 3 ? `<span class="racha">🔥 ${racha}</span>` : ''}</div>
        ${cfg.tiempo ? '<div class="barra barra-tiempo" id="tiempo" aria-hidden="true"><i></i></div>' : ''}
        <div class="alimento" aria-live="polite">${a.e}</div>
        <p class="centro" style="font-size:1.4rem;font-weight:800;margin-top:0">${a.n}</p>
        <div class="opciones">
          <button class="btn btn-menta" data-r="si">😁 ¡A la lonchera!<br>Cuida mis dientes</button>
          <button class="btn btn-coral" data-r="no">🙊 Solo de vez en cuando</button>
        </div>
        <p id="por" class="centro" style="min-height:3em;font-weight:700"></p>`;

      const responder = (r, boton) => {
        cancelarTiempo?.();
        cancelarTiempo = null;
        const bien = r !== null && (r === 'si') === a.sano;
        if (bien) { aciertos++; racha++; } else racha = 0;
        if (r === null) efecto('tiempo'); else sonido(bien ? 'bien' : 'mal');
        if (bien) festejo(boton, racha >= 3 ? `¡Racha ${racha}! 🔥` : '¡Bien! ⭐'); else sacudir(zona.querySelector('.alimento'));
        zona.querySelectorAll('[data-r]').forEach((x) => { x.disabled = true; });
        const por = zona.querySelector('#por');
        const titulo = r === null ? '¡Se acabó el tiempo!' : bien ? '¡Correcto!' : '¡Uy!';
        por.innerHTML = `<span style="display:inline-flex;align-items:center;gap:.5rem">${dientin({ tam: 50, animo: bien ? 'feliz' : 'sorpresa' })} ${titulo} ${a.por}</span>`;
        espera = setTimeout(() => {
          i++;
          if (i < ronda.length) { mostrar(); return; }
          const pct = aciertos / ronda.length;
          fin({
            puntaje: aciertos * 100, estrellas: pct >= 0.9 ? 3 : pct >= 0.7 ? 2 : pct >= 0.5 ? 1 : 0,
            mensaje: `Acertaste ${aciertos} de ${ronda.length}. Recuerda: frutas, verduras, lácteos y agua todos los días; dulces solo de vez en cuando.`,
          });
        }, cfg.pausa);
      };

      zona.querySelectorAll('[data-r]').forEach((b) => b.addEventListener('click', () => responder(b.dataset.r, b)));
      if (cfg.tiempo) cancelarTiempo = cuentaAtras(zona.querySelector('#tiempo'), cfg.tiempo, () => responder(null, null));
    };
    mostrar();
  };

  juegoConNiveles(zona, {
    id: 'alimentos',
    titulo: 'La lonchera saludable',
    icono: '🍱',
    instrucciones: 'Aparecerán alimentos. Decide si van a la lonchera porque cuidan tus dientes, o si es mejor comerlos solo de vez en cuando.',
    niveles: NIVELES,
    jugar,
  });
  return parar;
}
