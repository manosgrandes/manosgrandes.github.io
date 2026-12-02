// Juego: Preguntas de Dientín.
// 5 niveles: más preguntas, más opciones, preguntas más difíciles y tiempo para responder.

import { juegoConNiveles, festejo, sacudir, cuentaAtras } from './comun.js';
import { barajar, sonido, esc } from '../../../nucleo/util.js';
import { efecto } from './audio.js';

// La primera respuesta (r[0]) es la correcta; se barajan al mostrar. d: 1 fácil, 2 difícil.
const PREGUNTAS = [
  { d: 1, p: '¿Cuántas veces al día debes cepillarte los dientes como mínimo?', r: ['Dos veces, y la de la noche es muy importante', 'Una vez a la semana', 'Solo cuando me duele'] },
  { d: 1, p: '¿Cuánto tiempo debe durar el cepillado?', r: ['Dos minutos', 'Cinco segundos', 'Una hora'] },
  { d: 1, p: '¿Cuál es la mejor bebida para tus dientes?', r: ['El agua', 'La gaseosa', 'El jugo de caja'] },
  { d: 1, p: '¿Quién debe ayudarte a revisar tu cepillado?', r: ['Un adulto de mi familia', 'Nadie', 'Mi mascota'] },
  { d: 1, p: '¿Qué merienda cuida mejor tus dientes?', r: ['Una fruta o un pedazo de queso', 'Muchos caramelos', 'Gaseosa con galletas'] },
  { d: 1, p: '¿Se puede compartir el cepillo de dientes?', r: ['No, cada persona tiene el suyo', 'Sí, con todos', 'Solo con amigos'] },
  { d: 1, p: '¿Cuándo debes visitar al odontólogo?', r: ['En controles, aunque no me duela', 'Nunca', 'Solo si se me cae un diente'] },
  { d: 1, p: '¿Qué les gusta comer a las bacterias que causan caries?', r: ['El azúcar', 'El agua', 'La zanahoria'] },
  { d: 1, p: '¿Cómo debe ser el cepillo de un niño?', r: ['Pequeño y de cerdas suaves', 'Grande y duro', 'De metal'] },
  { d: 2, p: '¿Cada cuánto se cambia el cepillo de dientes?', r: ['Cada tres meses o cuando las cerdas se abren', 'Nunca', 'Cada cinco años'] },
  { d: 2, p: '¿Cuánta crema dental se pone a un niño de 3 a 6 años?', r: ['Del tamaño de una arveja', 'Todo el tubo', 'Una montaña grande'] },
  { d: 2, p: 'Después de cepillarte, ¿qué haces con la espuma?', r: ['La escupo y no me enjuago con mucha agua', 'Me la trago toda', 'La guardo para mañana'] },
  { d: 2, p: '¿Los dientes de leche son importantes?', r: ['Sí, me ayudan a comer, hablar y guardan el espacio de los nuevos', 'No, porque se caen', 'Solo los de adelante'] },
  { d: 2, p: '¿Qué limpia entre los dientes, donde el cepillo no llega?', r: ['El hilo dental, con ayuda de un adulto', 'Un dulce pegajoso', 'Nada, no hace falta'] },
  { d: 2, p: '¿Qué tiene la crema dental que hace más fuertes los dientes?', r: ['Flúor', 'Azúcar', 'Sal'] },
  { d: 2, p: '¿Por qué el cepillado de la noche es tan importante?', r: ['Porque al dormir hay menos saliva y las bacterias atacan más', 'Para tener sueños bonitos', 'No es importante'] },
  { d: 2, p: '¿Qué es una caries?', r: ['Un daño en el diente causado por bacterias y azúcar', 'Un tipo de dulce', 'Un diente nuevo'] },
  { d: 2, p: '¿Qué partes del diente debes cepillar?', r: ['Por fuera, por dentro y arriba donde se mastica', 'Solo por fuera', 'Solo los dientes de adelante'] },
  { d: 2, p: '¿Qué más debes cepillar suavemente además de los dientes?', r: ['La lengua', 'Las orejas', 'Nada más'] },
  { d: 2, p: '¿Qué pasa si tomas jugos y gaseosas muy seguido?', r: ['Las bacterias reciben azúcar y pueden salir caries', 'Los dientes se vuelven más fuertes', 'No pasa nada'] },
];

const NIVELES = [
  { nombre: 'Primeras preguntas', desc: '4 preguntas fáciles con solo 2 respuestas.', n: 4, faciles: 4, opciones: 2, tiempo: 0 },
  { nombre: 'Tres opciones', desc: '5 preguntas fáciles, ahora con 3 respuestas.', n: 5, faciles: 5, opciones: 3, tiempo: 0 },
  { nombre: 'Contra reloj', desc: '6 preguntas, algunas más difíciles. 25 segundos cada una.', n: 6, faciles: 3, opciones: 3, tiempo: 25 },
  { nombre: 'Experto en dientes', desc: '6 preguntas difíciles. 18 segundos cada una.', n: 6, faciles: 0, opciones: 3, tiempo: 18 },
  { nombre: 'Guardián de la sonrisa', desc: '8 preguntas y solo 12 segundos para cada una.', n: 8, faciles: 2, opciones: 3, tiempo: 12 },
];

export function iniciar(zona) {
  let espera, cancelarTiempo;
  const parar = () => { clearTimeout(espera); cancelarTiempo?.(); cancelarTiempo = null; };

  const jugar = (nivel, cfg, fin) => {
    parar();
    const faciles = barajar(PREGUNTAS.filter((q) => q.d === 1)).slice(0, cfg.faciles);
    const dificiles = barajar(PREGUNTAS.filter((q) => q.d === 2)).slice(0, cfg.n - faciles.length);
    const lista = [...faciles, ...dificiles].map((q) => {
      const malas = barajar(q.r.slice(1)).slice(0, cfg.opciones - 1);
      const opciones = barajar([{ texto: q.r[0], ok: true }, ...malas.map((texto) => ({ texto, ok: false }))]);
      return { ...q, opciones };
    });
    let i = 0;
    let aciertos = 0;
    const N = lista.length;

    const mostrar = () => {
      const q = lista[i];
      zona.innerHTML = `
        <div class="marcador"><span>🏁 Nivel ${nivel}</span><span>❓ ${i + 1} / ${N}</span><span>✅ ${aciertos}</span></div>
        ${cfg.tiempo ? '<div class="barra barra-tiempo" id="tiempo" aria-hidden="true"><i></i></div>' : ''}
        <div class="pila" style="max-width:700px;margin:0 auto">
          <div class="fila entre"><p class="pregunta" style="margin:0">${esc(q.p)}</p></div>
          <div class="respuestas">${q.opciones.map((o, k) => `<button class="btn btn-claro" data-k="${k}"><b>${'ABC'[k]}</b> ${esc(o.texto)}</button>`).join('')}</div>
        </div>`;

      const responder = (b) => {
        cancelarTiempo?.();
        cancelarTiempo = null;
        const o = b ? q.opciones[b.dataset.k] : null;
        zona.querySelectorAll('[data-k]').forEach((x, k) => {
          x.disabled = true;
          if (q.opciones[k].ok) x.classList.add('correcta');
        });
        if (o?.ok) { aciertos++; sonido('bien'); festejo(b, '¡Bien! ⭐'); }
        else if (b) { b.classList.add('incorrecta'); sacudir(b); sonido('mal'); }
        else efecto('tiempo');
        espera = setTimeout(() => {
          i++;
          if (i < N) { mostrar(); return; }
          const pct = aciertos / N;
          fin({
            puntaje: aciertos * 100, estrellas: pct === 1 ? 3 : pct >= 0.66 ? 2 : pct >= 0.4 ? 1 : 0,
            mensaje: `Respondiste bien ${aciertos} de ${N} preguntas. ¡Eres un guardián de la sonrisa!`,
          });
        }, o?.ok ? 1500 : 3200);
      };

      zona.querySelectorAll('[data-k]').forEach((b) => b.addEventListener('click', () => responder(b)));
      if (cfg.tiempo) cancelarTiempo = cuentaAtras(zona.querySelector('#tiempo'), cfg.tiempo, () => responder(null));
    };
    mostrar();
  };

  juegoConNiveles(zona, {
    id: 'quiz',
    titulo: 'Preguntas de Dientín',
    icono: '❓',
    instrucciones: 'Dientín te hará preguntas. Lee bien y escoge la respuesta correcta. Si aún no sabes leer, pide a un adulto que juegue contigo.',
    niveles: NIVELES,
    jugar,
  });
  return parar;
}
