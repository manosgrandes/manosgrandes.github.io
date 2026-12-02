// Consejos de Isabella: frases cortas de salud bucal que van rotando en las tarjetas del sistema.

export const CONSEJOS = [
  'Cepíllate los dientes dos veces al día. ¡El de la noche es el más importante!',
  'El agua es la mejor bebida para tus dientes.',
  'Pide a un adulto que repase tu cepillado. ¡Las manos grandes ayudan!',
  'Cambia tu cepillo cada tres meses o cuando las cerdas se abran.',
  'Las frutas y verduras crujientes son amigas de tus dientes.',
  'Usa crema dental con flúor: un granito de arroz si eres pequeño, una arveja desde los 3 años.',
  'Cepilla durante dos minutos, sin olvidar las muelas de atrás.',
  'Cepilla también tu lengua con suavidad para un aliento fresco.',
  'Deja los dulces para después de comer, no entre comidas.',
  'Visita al odontólogo cada seis meses, aunque no te duela nada.',
];

/** Cada cuánto cambia el consejo (milisegundos). */
export const CADA = 9000;
/** Cuánto dura el "escribiendo…" antes de que Isabella diga el siguiente consejo. */
const ESCRIBE = 1100;
const PASO = 100;

/**
 * Muestra los consejos en `el` como si Isabella los dijera: el texto va en un globo de diálogo,
 * antes de cada consejo aparecen tres puntitos de "escribiendo", las palabras salen una por una,
 * Isabella da un saltito y una barra muestra cuánto falta para el siguiente.
 * Empieza en un consejo al azar, se pausa con el mouse encima o con la pestaña oculta
 * y se detiene solo cuando `el` sale de la página.
 */
export function rotarConsejos(el, { cada = CADA } = {}) {
  if (!el) return;
  const zona = el.closest('.tab-consejo, .sis-consejo') || el.parentElement;
  const suave = !matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Globo de diálogo alrededor del texto, con los puntitos y la barra de tiempo.
  const globo = document.createElement('div');
  globo.className = 'consejo-globo';
  el.before(globo);
  globo.append(el);
  globo.insertAdjacentHTML('beforeend', '<span class="consejo-escribiendo" aria-hidden="true"><i></i><i></i><i></i></span><span class="consejo-barra" aria-hidden="true"></span>');
  zona.classList.add('consejo-vivo');
  zona.insertAdjacentHTML('afterbegin', '<span class="consejo-brillo" aria-hidden="true"></span>');
  zona.querySelector('.ava-isa')?.insertAdjacentHTML('beforeend', '<span class="consejo-foco" aria-hidden="true">💡</span>');

  let i = Math.floor(Math.random() * CONSEJOS.length);
  const decir = () => {
    el.innerHTML = CONSEJOS[i].split(' ').map((p, k) => `<span class="pal" style="--k:${k}">${p}</span>`).join(' ');
    zona.classList.remove('consejo-escribe', 'consejo-nuevo');
    void zona.offsetWidth; // reinicia las animaciones de entrada
    zona.classList.add('consejo-nuevo');
  };
  decir();

  let encima = false;
  zona.addEventListener('pointerenter', () => { encima = true; });
  zona.addEventListener('pointerleave', () => { encima = false; });

  let pasado = 0;
  let escribiendo = false;
  const reloj = setInterval(() => {
    if (!el.isConnected) { clearInterval(reloj); return; }
    const quieto = encima || document.hidden;
    zona.classList.toggle('consejo-pausa', quieto);
    if (quieto || escribiendo) return;
    pasado += PASO;
    globo.style.setProperty('--avance', String(Math.min(1, pasado / cada)));
    if (pasado < cada) return;
    pasado = 0;
    i = (i + 1) % CONSEJOS.length;
    if (!suave) { decir(); globo.style.setProperty('--avance', '0'); return; }
    escribiendo = true;
    zona.classList.remove('consejo-nuevo');
    zona.classList.add('consejo-escribe');
    globo.style.setProperty('--avance', '0');
    setTimeout(() => { escribiendo = false; decir(); }, ESCRIBE);
  }, PASO);
}
