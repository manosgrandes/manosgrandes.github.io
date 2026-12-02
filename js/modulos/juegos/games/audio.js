// Efectos de sonido de los juegos, hechos con Web Audio (sin archivos que descargar).
// Respetan el interruptor de sonido del sitio (localStorage 'mgdc:sonido' = 'no').

let ctx = null;
let ruido = null; // buffer de ruido blanco reutilizable

const apagado = () => localStorage.getItem('mgdc:sonido') === 'no';

function audio() {
  if (apagado()) return null;
  try {
    ctx ??= new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  } catch { return null; }
}

function bufferRuido(c) {
  if (ruido) return ruido;
  ruido = c.createBuffer(1, c.sampleRate * 1, c.sampleRate);
  const d = ruido.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return ruido;
}

function tono(c, { f, f2 = f, tipo = 'sine', ini = 0, dur = 0.15, vol = 0.16 }) {
  const t = c.currentTime + ini;
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = tipo;
  osc.frequency.setValueAtTime(f, t);
  if (f2 !== f) osc.frequency.exponentialRampToValueAtTime(f2, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(c.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

function chasquido(c, { ini = 0, dur = 0.06, frec = 2000, vol = 0.25 }) {
  const t = c.currentTime + ini;
  const src = c.createBufferSource();
  src.buffer = bufferRuido(c);
  const filtro = c.createBiquadFilter();
  filtro.type = 'bandpass';
  filtro.frequency.value = frec;
  filtro.Q.value = 1.2;
  const g = c.createGain();
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(filtro).connect(g).connect(c.destination);
  src.start(t, Math.random() * 0.5);
  src.stop(t + dur + 0.02);
}

/** Efectos cortos: pop, burbuja, brillo, voltear, tic, nivel, golpe, tiempo. */
export function efecto(tipo) {
  const c = audio();
  if (!c) return;
  switch (tipo) {
    case 'pop': // atrapar una bacteria
      tono(c, { f: 900, f2: 180, tipo: 'triangle', dur: 0.12, vol: 0.2 });
      chasquido(c, { dur: 0.04, frec: 3000, vol: 0.15 });
      break;
    case 'golpe': // bacteria fuerte que aún no cae
      tono(c, { f: 260, f2: 160, tipo: 'square', dur: 0.08, vol: 0.08 });
      break;
    case 'burbuja':
      tono(c, { f: 400 + Math.random() * 300, f2: 1200, dur: 0.08, vol: 0.06 });
      break;
    case 'brillo': // un diente quedó limpio
      [1568, 2093, 2637].forEach((f, i) => tono(c, { f, ini: i * 0.06, dur: 0.22, vol: 0.07 }));
      break;
    case 'voltear': // carta de memoria
      chasquido(c, { dur: 0.07, frec: 1400, vol: 0.18 });
      break;
    case 'tic':
      tono(c, { f: 1100, tipo: 'square', dur: 0.04, vol: 0.05 });
      break;
    case 'tiempo': // se acabó el tiempo de una pregunta
      tono(c, { f: 420, f2: 210, tipo: 'sawtooth', dur: 0.35, vol: 0.07 });
      break;
    case 'aparece': // nueva mancha / bacteria que llega
      tono(c, { f: 220, f2: 330, tipo: 'triangle', dur: 0.12, vol: 0.06 });
      break;
    case 'nivel': // nivel desbloqueado
      [523, 659, 784, 1046, 1318].forEach((f, i) => tono(c, { f, ini: i * 0.09, dur: 0.25, tipo: 'triangle', vol: 0.12 }));
      break;
    default:
      break;
  }
}

/**
 * Sonido continuo de cepillado: ruido filtrado cuyo volumen sigue la velocidad del cepillo.
 * Uso: const s = sonidoCepillo(); s.frotar(distancia); ... s.detener();
 */
export function sonidoCepillo() {
  const c = audio();
  if (!c) return { frotar() {}, detener() {} };
  const src = c.createBufferSource();
  src.buffer = bufferRuido(c);
  src.loop = true;
  const paso = c.createBiquadFilter(); // quita graves: suena a cerdas
  paso.type = 'highpass';
  paso.frequency.value = 1800;
  const banda = c.createBiquadFilter();
  banda.type = 'peaking';
  banda.frequency.value = 4200;
  banda.gain.value = 8;
  const g = c.createGain();
  g.gain.value = 0;
  src.connect(paso).connect(banda).connect(g).connect(c.destination);
  src.start();
  let ultimo = 0;
  return {
    /** d: cuánto se movió el cepillo (px del SVG). */
    frotar(d) {
      const t = c.currentTime;
      const vol = Math.min(0.32, 0.05 + d * 0.012);
      g.gain.cancelScheduledValues(t);
      g.gain.setTargetAtTime(vol, t, 0.015);
      g.gain.setTargetAtTime(0, t + 0.06, 0.05);
      // El vaivén cambia un poco el tono, como un cepillo de verdad.
      if (t - ultimo > 0.05) {
        banda.frequency.setTargetAtTime(3200 + Math.random() * 2200, t, 0.02);
        ultimo = t;
      }
    },
    detener() {
      try { g.gain.setTargetAtTime(0, c.currentTime, 0.03); src.stop(c.currentTime + 0.2); } catch { /* ya parado */ }
    },
  };
}
