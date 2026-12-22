// Sonidos del cofre, creados en el momento con Web Audio: no hay grabaciones ni licencias de por medio.
import { ganancia } from './sonido.js';

let ctx = null;
let salida = null; // volumen de la apertura en curso

/** Hay que llamarla dentro del clic, o el navegador no deja sonar. */
export function prepararEfectos() {
  const Contexto = window.AudioContext || window.webkitAudioContext;
  if (!Contexto) return;
  ctx ||= new Contexto();
  if (ctx.state !== 'running') ctx.resume().catch(() => { /* se queda sin efectos */ });
}

export function callarEfectos() {
  if (!salida) return;
  salida.gain.cancelScheduledValues(ctx.currentTime);
  salida.gain.setTargetAtTime(0, ctx.currentTime, 0.04);
  salida = null;
}

/** Pinta la apertura en cualquier contexto: el normal o uno sin tiempo real, para revisarla. */
export function apertura(c, destino, t0) {
  const ruido = c.createBuffer(1, c.sampleRate, c.sampleRate);
  const muestras = ruido.getChannelData(0);
  for (let i = 0; i < muestras.length; i++) muestras[i] = Math.random() * 2 - 1;

  // Eco corto de sala, para que todo suene en el mismo sitio
  const cola = c.createBuffer(2, c.sampleRate * 1.6, c.sampleRate);
  for (let canal = 0; canal < 2; canal++) {
    const d = cola.getChannelData(canal);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3.2;
  }
  const sala = c.createConvolver();
  sala.buffer = cola;
  const humedo = c.createGain();
  humedo.gain.value = 0.3;
  sala.connect(humedo).connect(destino);

  /** Nodo de volumen que sube y se apaga solo. */
  const envolvente = (t, pico, ataque, caida, eco = 0) => {
    const g = c.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(pico, t + ataque);
    g.gain.exponentialRampToValueAtTime(0.0001, t + ataque + caida);
    g.connect(destino);
    if (eco) {
      const e = c.createGain();
      e.gain.value = eco;
      g.connect(e).connect(sala);
    }
    return g;
  };
  const tono = (t, f, pico, caida, { tipo = 'sine', hasta = f, eco = 0, ataque = 0.003 } = {}) => {
    const o = c.createOscillator();
    o.type = tipo;
    o.frequency.setValueAtTime(f, t);
    if (hasta !== f) o.frequency.exponentialRampToValueAtTime(hasta, t + caida * 0.6);
    o.connect(envolvente(t, pico, ataque, caida, eco));
    o.start(t);
    o.stop(t + ataque + caida + 0.05);
  };
  const soplo = (t, tipo, f, q, pico, caida, { hasta = f, ataque = 0.002, eco = 0 } = {}) => {
    const n = c.createBufferSource();
    n.buffer = ruido;
    n.loop = true;
    const filtro = c.createBiquadFilter();
    filtro.type = tipo;
    filtro.Q.value = q;
    filtro.frequency.setValueAtTime(f, t);
    if (hasta !== f) filtro.frequency.exponentialRampToValueAtTime(hasta, t + ataque + caida);
    n.connect(filtro).connect(envolvente(t, pico, ataque, caida, eco));
    n.start(t, Math.random() * 0.8);
    n.stop(t + ataque + caida + 0.05);
  };

  // 1. Golpes desde dentro, cada vez más fuertes y seguidos, con los herrajes temblando
  [0.06, 0.24, 0.42, 0.57, 0.7, 0.82, 0.92, 1.01, 1.09].forEach((t, i) => {
    const f = 0.35 + (i / 8) * 0.65;
    tono(t0 + t, 118 + (i % 3) * 14, 0.5 * f, 0.13, { hasta: 58, eco: 0.25 });
    soplo(t0 + t, 'lowpass', 520, 0.8, 0.55 * f, 0.05, { eco: 0.2 });
    soplo(t0 + t + 0.012, 'bandpass', 2700 + (i % 4) * 420, 9, 0.35 * f, 0.07);
  });

  // 2. Salta la cerradura
  const cierre = t0 + 1.2;
  soplo(cierre, 'bandpass', 1900, 1.6, 0.8, 0.035, { eco: 0.4 });
  soplo(cierre + 0.055, 'bandpass', 3100, 2, 0.6, 0.03, { eco: 0.4 });
  [1240, 2015, 3370].forEach((f, i) => tono(cierre + 0.055, f, 0.09 / (i + 1), 0.32, { eco: 0.5 }));

  // 3. La bisagra cruje: tirones muy seguidos de madera y hierro, con resonancia
  const cruje = t0 + 1.34;
  const roce = c.createOscillator();
  roce.type = 'sawtooth';
  [38, 61, 52, 84, 73, 108, 92].forEach((f, i) => roce.frequency.linearRampToValueAtTime(f, cruje + i * 0.11));
  const paso = envolvente(cruje, 1.1, 0.06, 0.78, 0.3);
  [[640, 11], [1130, 14], [1890, 12]].forEach(([f, q], i) => {
    const r = c.createBiquadFilter();
    r.type = 'bandpass';
    r.Q.value = q;
    r.frequency.setValueAtTime(f * 0.86, cruje);
    r.frequency.linearRampToValueAtTime(f * 1.22, cruje + 0.75);
    const g = c.createGain();
    g.gain.value = [1.5, 1.1, 0.5][i];
    roce.connect(r).connect(g).connect(paso);
  });
  roce.start(cruje);
  roce.stop(cruje + 0.9);

  // 4. La tapa llega al tope y escapa la luz
  tono(t0 + 1.72, 96, 0.6, 0.3, { hasta: 42, eco: 0.35 });
  soplo(t0 + 1.72, 'lowpass', 380, 0.7, 0.5, 0.09, { eco: 0.3 });
  soplo(t0 + 1.38, 'bandpass', 420, 0.8, 0.26, 0.8, { hasta: 5200, ataque: 0.45, eco: 0.5 });

  // 5. Brillo: campanitas que suben con la funda y un acorde al revelarla
  [587.3, 740, 880, 1174.7, 1480, 1760, 2349.3].forEach((f, i) => {
    const t = t0 + 1.62 + i * 0.115;
    tono(t, f, 0.15, 0.75, { eco: 0.9 });
    tono(t, f * 2.76, 0.035, 0.25, { eco: 0.6 });
  });
  [587.3, 880, 1174.7, 1480].forEach((f, i) => tono(t0 + 2.46 + i * 0.012, f, 0.12, 1.5, { eco: 1, ataque: 0.012 }));
  soplo(t0 + 1.9, 'highpass', 7800, 0.5, 0.03, 1.1, { ataque: 0.5, eco: 0.5 });
}

/** Suena a la vez que la animación. `espera` son los segundos que tarda en volver a cerrarse. */
export function sonarCofre(espera = 0) {
  callarEfectos();
  if (ctx?.state !== 'running' && ctx?.state !== 'suspended') return;
  salida = ctx.createGain();
  salida.gain.value = ganancia() * 1.25; // así queda al nivel medio de una canción
  salida.connect(ctx.destination);
  apertura(ctx, salida, ctx.currentTime + 0.02 + espera);
}
