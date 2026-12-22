import fragmentos from './datos/fragmentos.json';
import { config } from './config.js';
import { esc } from './util.js';

// Un solo reproductor para toda la web: nunca suenan dos canciones a la vez.
// El audio va directo desde Apple, sin guardar copias (condiciones de la API de iTunes).
const audio = new Audio();
audio.preload = 'none';
let actual = null; // clave de lo que suena
let tope = 0; // segundo en el que se para
let turno = 0;

// iPhone y iPad no dejan cambiar el volumen desde una web: ahí no se enseña el control.
audio.volume = 0.5;
const regulable = audio.volume === 0.5;
let nivel = config.volumen;
try {
  const guardado = parseFloat(localStorage.getItem('volumen'));
  if (guardado >= 0 && guardado <= 1) nivel = guardado;
} catch { /* modo privado */ }

/** Ganancia real de ahora mismo, para que los efectos suenen al nivel de las canciones. */
export const ganancia = () => (regulable ? nivel : config.volumen) ** 2;

/** Fragmentos de las próximas compras, que llegan aparte. */
export const sumarFragmentos = (id, pistas) => { fragmentos[id] = pistas; };

export const controlVolumen = () => (regulable
  ? `<label class="volumen">Volumen<input type="range" min="0" max="100" value="${Math.round(nivel * 100)}"></label>` : '');

/** Entra y sale poco a poco. Al cuadrado, porque el oído nota más los cambios en los volúmenes bajos. */
function mezclar() {
  if (!actual || audio.muted) return;
  const va = audio.currentTime - (tope - config.segundosFragmento);
  const queda = tope - audio.currentTime;
  if (queda <= 0) { callar(); return; }
  const suave = Math.min(1, Math.max(0, va / 1.5), Math.max(0, queda / 1.2));
  audio.volume = (nivel * suave) ** 2;
}
function seguir() {
  if (!actual) return;
  mezclar();
  requestAnimationFrame(seguir);
}

/** Avisos para el reproductor de música, que se aparta mientras suena un fragmento. */
export const alSonar = { empieza() {}, acaba() {}, parar: () => { if (actual) callar(); } };

const claveDe = (disco, titulo) => `${disco.id}|${titulo}`;

/** Fragmento oficial de una canción, o undefined si iTunes no lo tiene. */
export const fragmento = (disco, titulo) => fragmentos[disco.id]?.[titulo];

export const botonSonido = (disco, titulo) => (fragmento(disco, titulo)
  ? `<button type="button" class="sonar" data-sonar="${esc(claveDe(disco, titulo))}">Escuchar</button>` : '');

function rotular(texto) {
  document.querySelectorAll('[data-sonar]').forEach((b) => {
    const suena = b.dataset.sonar === actual;
    b.classList.toggle('sonando', suena && texto === 'Parar');
    b.textContent = suena ? texto : 'Escuchar';
  });
}

export function callar() {
  turno += 1;
  audio.pause();
  const sonaba = actual;
  actual = null;
  if (sonaba) alSonar.acaba();
  rotular('Escuchar');
}

/** Se llama dentro del clic: así el móvil deja que suene unos segundos después, al salir la canción. */
export function preparar(disco, titulo) {
  const trozo = fragmento(disco, titulo);
  if (!trozo) return;
  audio.src = trozo.audio;
  audio.muted = true;
  audio.play().then(() => { if (audio.muted) audio.pause(); }).catch(() => { /* se intenta otra vez en sonar() */ });
}

export async function sonar(disco, titulo) {
  const trozo = fragmento(disco, titulo);
  callar();
  if (!trozo) return;
  const mio = turno;
  actual = claveDe(disco, titulo);
  const inicio = trozo.inicio || 0;
  tope = inicio + config.segundosFragmento;
  alSonar.empieza();
  if (audio.src !== trozo.audio) audio.src = trozo.audio;
  audio.muted = false;
  audio.volume = 0;
  document.documentElement.style.setProperty('--dura', `${config.segundosFragmento}s`);
  rotular('Cargando');
  try {
    audio.currentTime = inicio;
    await audio.play();
    if (mio === turno) { rotular('Parar'); seguir(); }
  } catch (e) {
    if (mio !== turno) return;
    // El navegador puede impedir que suene solo: el botón Escuchar sigue ahí
    if (e.name === 'NotAllowedError') { callar(); return; }
    rotular('No disponible');
    setTimeout(() => { if (mio === turno) callar(); }, 2500);
  }
}

export function crearSonido() {
  audio.addEventListener('timeupdate', mezclar);
  document.addEventListener('input', (e) => {
    if (!e.target.matches?.('.volumen input')) return;
    nivel = e.target.value / 100;
    document.querySelectorAll('.volumen input').forEach((i) => { i.value = e.target.value; });
    try { localStorage.setItem('volumen', nivel); } catch { /* modo privado */ }
    mezclar();
  });
  audio.addEventListener('ended', callar);
  document.addEventListener('visibilitychange', () => { if (document.hidden) callar(); });
  document.addEventListener('click', (e) => {
    const clave = e.target.closest?.('[data-sonar]')?.dataset.sonar;
    if (!clave) return;
    if (clave === actual) { callar(); return; }
    const corte = clave.indexOf('|');
    sonar({ id: clave.slice(0, corte) }, clave.slice(corte + 1));
  });
}
