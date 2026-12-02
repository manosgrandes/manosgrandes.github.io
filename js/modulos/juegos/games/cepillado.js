// Juego: Cepilla a Dientín. Arrastrar el cepillo sobre la suciedad de los dientes.
// 5 niveles: más manchas, restos de comida difíciles y bacterias que vuelven a ensuciar.

import { juegoConNiveles } from './comun.js';
import { efecto, sonidoCepillo } from './audio.js';

const NIVELES = [
  { nombre: 'Primeros pasos', desc: 'Una manchita en cada diente. ¡Tienes 60 segundos!', tiempo: 60, manchas: [1, 1], dureza: 45, restos: 0, rebrota: 0, maxNuevas: 0 },
  { nombre: 'Más manchas', desc: 'Hasta dos manchas por diente y cuestan un poco más. 55 segundos.', tiempo: 55, manchas: [1, 2], dureza: 65, restos: 0, rebrota: 0, maxNuevas: 0 },
  { nombre: 'Restos de comida', desc: 'Aparecen restos de comida que hay que frotar más. ¡No olvides las muelas!', tiempo: 50, manchas: [2, 2], dureza: 80, restos: 0.3, rebrota: 0, maxNuevas: 0 },
  { nombre: '¡Llegan bacterias!', desc: 'Mientras cepillas, las bacterias ensucian otros dientes. ¡Sé rápido!', tiempo: 50, manchas: [2, 2], dureza: 90, restos: 0.3, rebrota: 4, maxNuevas: 6 },
  { nombre: 'Gran limpieza', desc: 'Muchas manchas, restos de comida y bacterias muy rápidas. 45 segundos.', tiempo: 45, manchas: [2, 3], dureza: 100, restos: 0.4, rebrota: 2.5, maxNuevas: 10 },
];

// ---- Geometría de la boca (viewBox 600 × 400) ----
// Sonrisa de caricatura: dientes rectos y redondeados, poca inclinación, interior rosado.
const KA = 0.0004; // curvatura de la fila de arriba
const KB = 0.0012; // curvatura de la fila de abajo
const encia = (x) => 120 + KA * (x - 300) ** 2;      // encía de arriba
const enciaAbajo = (x) => 318 - KB * (x - 300) ** 2; // encía de abajo
const BOCA = 'M48,132 Q300,92 552,132 Q546,372 300,374 Q54,372 48,132 Z';
const TIPOS = ['muela', 'lateral', 'central', 'central', 'lateral', 'muela'];
const ANCHO = { muela: 64, lateral: 60, central: 66 };
const ALTO = { arriba: { muela: 70, lateral: 76, central: 84 }, abajo: { muela: 50, lateral: 58, central: 62 } };
const ESCALA_ABAJO = 0.88;

function formaDiente(w, h) {
  const a = w / 2;
  const r = Math.min(16, w / 3);
  return `M${-a + 2},-10 L${a - 2},-10 L${a},${h - r} Q${a},${h} ${a - r},${h} L${-a + r},${h} Q${-a},${h} ${-a},${h - r} Z`;
}

/** Los 12 dientes con su posición, giro y forma. */
function crearDientes() {
  const dientes = [];
  for (const arriba of [true, false]) {
    const esc = arriba ? 1 : ESCALA_ABAJO;
    const total = TIPOS.reduce((s, t) => s + ANCHO[t] * esc, 0) + 5 * 6;
    let x = 300 - total / 2;
    TIPOS.forEach((tipo) => {
      const w = ANCHO[tipo] * esc;
      const h = ALTO[arriba ? 'arriba' : 'abajo'][tipo];
      const cx = x + w / 2;
      const y = arriba ? encia(cx) : enciaAbajo(cx);
      const pendiente = arriba ? 2 * KA * (cx - 300) : -2 * KB * (cx - 300);
      const ang = Math.atan(pendiente) * 0.5; // inclinación suave: dientes casi derechos
      dientes.push({ tipo, w, h, cx, y, ang, arriba, manchas: 0 });
      x += w + 6;
    });
  }
  return dientes;
}

/** Pasa un punto del diente (lx a lo ancho, ly desde la encía) a coordenadas de la boca. */
function aBoca(d, lx, ly) {
  const yy = d.arriba ? ly : -ly;
  const c = Math.cos(d.ang);
  const s = Math.sin(d.ang);
  return { x: d.cx + lx * c - yy * s, y: d.y + lx * s + yy * c };
}

const entre = (a, b) => a + Math.floor(Math.random() * (b - a + 1));

function nuevaMancha(d, di, cfg, conBicho = false) {
  const resto = Math.random() < cfg.restos;
  const a = d.w / 2;
  const { x, y } = aBoca(d, (Math.random() * 2 - 1) * (a - 14), 14 + Math.random() * (d.h - 30));
  const vida = cfg.dureza * (resto ? 1.5 : 1);
  return { x, y, r: 8 + Math.random() * 4, vida, max: vida, resto, diente: di, bicho: conBicho || (cfg.rebrota > 0 && Math.random() < 0.25) };
}

function dibujarMancha(m, i) {
  const verde = Math.random() < 0.5;
  const c1 = m.resto ? (verde ? '#9BCB72' : '#C99A68') : '#F3D36E';
  const c2 = m.resto ? (verde ? '#7DB356' : '#B07E4E') : '#E8BE4C';
  const r = m.r;
  return `<g class="suciedad${m.bicho ? ' con-bicho' : ''}" data-i="${i}" transform="translate(${m.x.toFixed(1)} ${m.y.toFixed(1)})">
    <circle r="${r}" fill="${c1}"/>
    <circle cx="${(r * 0.55).toFixed(1)}" cy="${(-r * 0.3).toFixed(1)}" r="${(r * 0.6).toFixed(1)}" fill="${c1}"/>
    <circle cx="${(-r * 0.3).toFixed(1)}" cy="${(r * 0.3).toFixed(1)}" r="${(r * 0.45).toFixed(1)}" fill="${c2}"/>
    ${m.bicho ? `<g class="bichito"><circle r="8" fill="#8FE07E" stroke="#5DB04E" stroke-width="2"/><circle cx="-3" cy="-1.5" r="1.8" fill="#334"/><circle cx="3" cy="-1.5" r="1.8" fill="#334"/><path d="M-3,2.5 Q0,5 3,2.5" stroke="#334" stroke-width="1.4" fill="none" stroke-linecap="round"/></g>` : ''}
  </g>`;
}

const svgDiente = (d, i) => {
  const giro = `translate(${d.cx.toFixed(1)} ${d.y.toFixed(1)}) rotate(${(d.ang * 180 / Math.PI).toFixed(2)})`;
  const a = d.w / 2;
  return `<g class="diente" id="d${i}" transform="${d.arriba ? giro : `${giro} scale(1 -1)`}">
    <path d="${formaDiente(d.w, d.h)}" fill="url(#esmalte)" stroke="#E2E8F2" stroke-width="2.5" stroke-linejoin="round"/>
    <rect x="${(-a * 0.55).toFixed(1)}" y="${(d.h * 0.22).toFixed(1)}" width="6" height="${(d.h * 0.38).toFixed(1)}" rx="3" fill="#fff"/>
    <path class="destello" d="M${a * 0.35},${d.h * 0.3} l3,-9 l3,9 l9,3 l-9,3 l-3,9 l-3,-9 l-9,-3 Z" fill="#FFE27A"/>
  </g>`;
};

/** Encía con festones redondeados sobre cada diente. dir 1 = arriba, -1 = abajo. Se recorta con la forma de la boca. */
function encias(fila, f, dir) {
  const p = (x, dy) => `${x.toFixed(1)},${(f(x) + dy * dir).toFixed(1)}`;
  const orden = [...fila].sort((a, b) => b.cx - a.cx); // de derecha a izquierda
  let borde = `M${p(580, 8)} L${p(orden[0].cx + orden[0].w / 2 + 3, 8)}`;
  orden.forEach((d) => { borde += ` Q${p(d.cx, -8)} ${p(d.cx - d.w / 2 - 3, 8)}`; });
  borde += ` L${p(20, 8)}`;
  const relleno = `M20,${dir > 0 ? 0 : 400} L580,${dir > 0 ? 0 : 400} ${borde.replace('M', 'L')} Z`;
  return `<path d="${relleno}" fill="#FFA0B2"/>
    <path d="${borde}" stroke="#FFC4D0" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
}

export function iniciar(zona) {
  let temporizador, rebrote;
  let sonidoCep = null;
  const parar = () => {
    clearInterval(temporizador);
    clearInterval(rebrote);
    sonidoCep?.detener();
    sonidoCep = null;
  };

  const jugar = (nivel, cfg, fin) => {
    parar();
    const dientes = crearDientes();
    const manchas = [];
    dientes.forEach((d, di) => {
      const n = entre(cfg.manchas[0], cfg.manchas[1]);
      for (let k = 0; k < n; k++) manchas.push(nuevaMancha(d, di, cfg));
      d.manchas = n;
    });
    let total = manchas.length;
    let restante = cfg.tiempo;
    let limpias = 0;
    let nuevas = 0;
    let cepillando = false;
    let terminado = false;
    let previo = null;
    let ultimaEspuma = 0;

    zona.innerHTML = `
      <div class="marcador"><span>🏁 Nivel ${nivel}</span><span id="reloj">⏱️ <b id="t">${cfg.tiempo}</b> s</span><span>✨ <b id="pct">0</b>% limpio</span></div>
      <div class="barra" aria-hidden="true"><i id="barra"></i></div>
      <p class="centro suave">Mantén presionado y frota el cepillo de un lado a otro sobre las manchas.</p>
      <svg class="boca" id="boca" viewBox="0 0 600 400" role="img" aria-label="Boca de Dientín con dientes sucios">
        <defs>
          <linearGradient id="esmalte" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".7" stop-color="#FBF8F1"/><stop offset="1" stop-color="#F4EFE6"/></linearGradient>
          <linearGradient id="interior" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#D2566F"/><stop offset="1" stop-color="#EC7A90"/></linearGradient>
          <clipPath id="recorte"><path d="${BOCA}"/></clipPath>
          <linearGradient id="mango" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6FD0FA"/><stop offset="1" stop-color="#2E9FE0"/></linearGradient>
        </defs>
        <path d="${BOCA}" fill="url(#interior)"/>
        <g clip-path="url(#recorte)">
          <ellipse cx="300" cy="268" rx="150" ry="46" fill="#FF8FA2"/>
          <path d="M300,236 Q298,256 300,276" stroke="#F0758B" stroke-width="4" fill="none" stroke-linecap="round"/>
          ${dientes.map(svgDiente).join('')}
          ${encias(dientes.filter((d) => d.arriba), encia, 1)}
          ${encias(dientes.filter((d) => !d.arriba), enciaAbajo, -1)}
        </g>
        <path d="${BOCA}" fill="none" stroke="#F2738A" stroke-width="16" stroke-linejoin="round"/>
        <path d="M30,112 Q42,124 38,142" stroke="#F2738A" stroke-width="6" fill="none" stroke-linecap="round"/>
        <path d="M570,112 Q558,124 562,142" stroke="#F2738A" stroke-width="6" fill="none" stroke-linecap="round"/>
        <g id="manchas">${manchas.map(dibujarMancha).join('')}</g>
        <g id="espuma"></g>
        <g id="cepillo" style="pointer-events:none" transform="translate(300 205)">
          <g id="cep-giro">
            <path d="M26,8 C70,24 120,46 190,84" stroke="url(#mango)" stroke-width="17" stroke-linecap="round" fill="none"/>
            <path d="M40,10 C80,25 120,44 180,76" stroke="#fff" stroke-opacity=".45" stroke-width="4" stroke-linecap="round" fill="none"/>
            <rect x="-32" y="-6" width="66" height="17" rx="8" fill="#3BB3EE"/>
            ${Array.from({ length: 9 }, (_, k) => `<rect x="${-29 + k * 6.6}" y="-24" width="4.6" height="19" rx="2" fill="${k % 2 ? '#fff' : '#BDEBFF'}" stroke="#94D6F5" stroke-width="1"/>`).join('')}
            <path d="M-26,-25 q6,-11 12,0 q6,-11 12,0 q6,-11 12,0 q6,-11 12,0" stroke="#fff" stroke-width="8" fill="none" stroke-linecap="round"/>
            <path d="M-26,-26 q6,-11 12,0 q6,-11 12,0 q6,-11 12,0 q6,-11 12,0" stroke="#7FD4F5" stroke-width="2" fill="none" stroke-linecap="round"/>
          </g>
        </g>
      </svg>`;

    const svg = zona.querySelector('#boca');
    const cepillo = zona.querySelector('#cepillo');
    const giro = zona.querySelector('#cep-giro');
    const capaManchas = zona.querySelector('#manchas');
    const capaEspuma = zona.querySelector('#espuma');
    let circulos = [...capaManchas.children];
    sonidoCep = sonidoCepillo();

    const aSVG = (e) => {
      const pt = svg.createSVGPoint();
      pt.x = e.clientX; pt.y = e.clientY;
      return pt.matrixTransform(svg.getScreenCTM().inverse());
    };

    const actualizar = () => {
      const pct = Math.round((limpias / total) * 100);
      zona.querySelector('#pct').textContent = pct;
      zona.querySelector('#barra').style.width = `${pct}%`;
    };

    const espuma = (x, y) => {
      const ahora = performance.now();
      if (ahora - ultimaEspuma < 45 || capaEspuma.childElementCount > 40) return;
      ultimaEspuma = ahora;
      const b = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      b.setAttribute('cx', (x + (Math.random() * 40 - 20)).toFixed(1));
      b.setAttribute('cy', (y + (Math.random() * 26 - 18)).toFixed(1));
      b.setAttribute('r', (3 + Math.random() * 6).toFixed(1));
      b.setAttribute('class', 'burbuja-esp');
      capaEspuma.append(b);
      setTimeout(() => b.remove(), 900);
      if (Math.random() < 0.08) efecto('burbuja');
    };

    const frotar = (e, fuerza) => {
      if (terminado) return;
      const { x, y } = aSVG(e);
      const dx = previo ? x - previo.x : 0;
      const d = fuerza ?? (previo ? Math.min(25, Math.hypot(dx, y - previo.y)) : 0);
      previo = { x, y };
      const ang = Math.max(-16, Math.min(16, dx * 1.4));
      cepillo.setAttribute('transform', `translate(${x.toFixed(1)} ${(y + 14).toFixed(1)})`);
      giro.setAttribute('transform', `rotate(${ang.toFixed(1)})`);
      if (!cepillando || d < 1) return;
      sonidoCep?.frotar(d);
      if (y > 70 && y < 350) espuma(x, y);
      manchas.forEach((m, i) => {
        if (m.vida <= 0 || Math.hypot(m.x - x, m.y - y) > m.r + 24) return;
        m.vida -= d;
        circulos[i].style.opacity = String(Math.max(0, m.vida / m.max) * 0.85 + 0.15);
        if (m.vida > 0) return;
        circulos[i].classList.add('fuera');
        limpias++;
        const dt = dientes[m.diente];
        dt.manchas--;
        if (dt.manchas === 0) {
          const g = zona.querySelector(`#d${m.diente}`);
          g.classList.remove('brilla');
          void g.getBBox();
          g.classList.add('brilla');
          efecto('brillo');
        }
      });
      actualizar();
      if (limpias === total && (!cfg.rebrota || nuevas >= cfg.maxNuevas || restante <= 0)) terminar();
    };

    const soltar = () => { cepillando = false; previo = null; };
    svg.addEventListener('pointerdown', (e) => { cepillando = true; previo = null; svg.setPointerCapture(e.pointerId); frotar(e); });
    svg.addEventListener('pointermove', (e) => frotar(e));
    svg.addEventListener('pointerup', soltar);
    svg.addEventListener('pointercancel', soltar);

    // Accesible con teclado: flechas para mover, espacio para cepillar.
    let kx = 300, ky = 200;
    svg.tabIndex = 0;
    svg.addEventListener('keydown', (e) => {
      const paso = 18;
      if (e.key === 'ArrowLeft') kx -= paso; else if (e.key === 'ArrowRight') kx += paso;
      else if (e.key === 'ArrowUp') ky -= paso; else if (e.key === 'ArrowDown') ky += paso;
      else if (e.key !== ' ') return;
      e.preventDefault();
      const r = svg.getBoundingClientRect();
      cepillando = e.key === ' ';
      frotar({ clientX: r.left + (kx / 600) * r.width, clientY: r.top + (ky / 400) * r.height }, e.key === ' ' ? 25 : 0);
      cepillando = false;
    });

    // Niveles 4 y 5: una bacteria ensucia un diente cada pocos segundos.
    if (cfg.rebrota) {
      rebrote = setInterval(() => {
        if (terminado || nuevas >= cfg.maxNuevas) { clearInterval(rebrote); return; }
        // Prefiere un diente que ya estaba limpio: así se nota que hay que volver.
        const limpios = dientes.map((d, i) => i).filter((i) => dientes[i].manchas === 0);
        const di = limpios.length ? limpios[Math.floor(Math.random() * limpios.length)] : Math.floor(Math.random() * dientes.length);
        const m = nuevaMancha(dientes[di], di, cfg, true);
        manchas.push(m);
        dientes[di].manchas++;
        zona.querySelector(`#d${di}`).classList.remove('brilla');
        capaManchas.insertAdjacentHTML('beforeend', dibujarMancha(m, manchas.length - 1));
        capaManchas.lastElementChild.classList.add('nueva');
        circulos = [...capaManchas.children];
        total++;
        nuevas++;
        efecto('aparece');
        actualizar();
      }, cfg.rebrota * 1000);
    }

    function terminar() {
      if (terminado) return;
      terminado = true;
      parar();
      const pct = Math.round((limpias / total) * 100);
      const est = pct === 100 ? (restante >= cfg.tiempo * 0.3 ? 3 : 2) : pct >= 70 ? 1 : 0;
      setTimeout(() => fin({
        puntaje: pct * 10 + restante * 5,
        estrellas: est,
        mensaje: pct === 100
          ? '¡Dientín quedó brillante! En casa, cepíllate durante dos minutos y pide a un adulto que repase.'
          : `Limpiaste el ${pct} por ciento. ¡No olvides las muelas de atrás y cepillar por todos lados!`,
      }), pct === 100 ? 700 : 0);
    }

    temporizador = setInterval(() => {
      restante--;
      const t = zona.querySelector('#t');
      if (t) t.textContent = restante;
      if (restante <= 10) zona.querySelector('#reloj')?.classList.add('urge');
      if (restante <= 5 && restante > 0) efecto('tic');
      if (restante <= 0) terminar();
    }, 1000);
  };

  juegoConNiveles(zona, {
    id: 'cepillado',
    titulo: 'Cepilla a Dientín',
    icono: '<img class="emo" src="icons/cepillo.svg" alt="">',
    instrucciones: 'Las bacterias dejaron manchas en los dientes de Dientín. Mantén presionado y frota el cepillo sobre cada mancha hasta que desaparezca. ¡Cada diente limpio brilla!',
    niveles: NIVELES,
    jugar: (n, cfg, fin) => jugar(n, cfg, fin),
  });
  return parar;
}
