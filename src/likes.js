import { config } from './config.js';
import { esc } from './util.js';

// Likes sin cuentas. En Firestore hay un único documento con un contador por clave: no se guarda quién vota.
// Se usa su API REST para no cargar el SDK de Firebase (más de 100 KB) por una suma.
const activo = Boolean(config.firebase);
const servidor = import.meta.env.VITE_FIRESTORE || 'https://firestore.googleapis.com';
const base = `projects/${config.firebase}/databases/(default)/documents`;
const totales = new Map();
const oyentes = [];

const limpio = (texto) => texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
  .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 55);

export const claveDisco = (disco) => `d_${disco.id}`;
export const claveFutura = (d) => `f_${limpio(`${d.artista} ${d.titulo}`)}`;
export const claveCancion = (disco, titulo) => {
  // Si dos títulos del mismo disco quedan iguales al limpiarlos, el segundo lleva un número
  const iguales = [...new Set(disco.caras.flatMap((c) => c.pistas).map((p) => p.titulo))]
    .filter((t) => limpio(t) === limpio(titulo));
  const n = iguales.indexOf(titulo);
  return `c_${disco.id}_${limpio(titulo) || 'x'}${n > 0 ? `-${n + 1}` : ''}`;
};

/** Mis likes: solo viven en este navegador, para pintar el corazón y no votar dos veces. */
const mios = {
  leer() { try { return new Set(JSON.parse(localStorage.getItem('likes')) || []); } catch { return new Set(); } },
  guardar(lista) { try { localStorage.setItem('likes', JSON.stringify([...lista])); } catch { /* modo privado */ } },
};

export const likes = (clave) => totales.get(clave) || 0;
export const alCambiar = (fn) => oyentes.push(fn);

/** Botón de like. Sin Firebase configurado no se dibuja nada. */
export function botonLike(clave, nombre) {
  if (!activo) return '';
  const mio = mios.leer().has(clave);
  return `<button type="button" class="like" data-like="${esc(clave)}" aria-pressed="${mio}" aria-label="Me gusta ${esc(nombre)}">
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5C5 15.5 2.5 12 2.5 8.4A4.9 4.9 0 0 1 12 6.6a4.9 4.9 0 0 1 9.5 1.8c0 3.6-2.5 7.1-9.5 12.1z"/></svg><span>${likes(clave)}</span></button>`;
}

function repintar(clave) {
  const mio = mios.leer().has(clave);
  document.querySelectorAll(`[data-like="${CSS.escape(clave)}"]`).forEach((b) => {
    b.setAttribute('aria-pressed', mio);
    b.querySelector('span').textContent = likes(clave);
  });
}

function anotar(clave, suma) {
  const lista = mios.leer();
  if (suma > 0) lista.add(clave); else lista.delete(clave);
  mios.guardar(lista);
  totales.set(clave, Math.max(0, likes(clave) + suma));
  repintar(clave);
  oyentes.forEach((fn) => fn());
}

async function votar(clave) {
  const suma = mios.leer().has(clave) ? -1 : 1;
  anotar(clave, suma); // se ve al momento; si falla, se deshace
  const r = await fetch(`${servidor}/v1/${base}:commit`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      writes: [{
        update: { name: `${base}/likes/totales`, fields: { ultimo: { stringValue: clave } } },
        updateMask: { fieldPaths: ['ultimo'] },
        updateTransforms: [{ fieldPath: `\`${clave}\``, increment: { integerValue: String(suma) } }],
      }],
    }),
  }).catch(() => null);
  if (r?.ok) return;
  anotar(clave, -suma);
  document.querySelectorAll(`[data-like="${CSS.escape(clave)}"] span`).forEach((s) => { s.textContent = 'No se ha guardado'; });
  setTimeout(() => repintar(clave), 2500);
}

/** Carga los totales (una sola lectura por visita) y activa los botones. Si falla, los likes no se muestran. */
export async function crearLikes() {
  if (!activo) return;
  const enCurso = new Set();
  document.addEventListener('click', async (e) => {
    const clave = e.target.closest?.('[data-like]')?.dataset.like;
    if (!clave || enCurso.has(clave)) return;
    enCurso.add(clave);
    await votar(clave);
    enCurso.delete(clave);
  });
  const r = await fetch(`${servidor}/v1/${base}/likes/totales`).catch(() => null);
  if (!r || (!r.ok && r.status !== 404)) return; // 404: aún no ha votado nadie
  const { fields = {} } = r.ok ? await r.json() : {};
  for (const [clave, v] of Object.entries(fields)) if (v.integerValue) totales.set(clave, Number(v.integerValue));
  document.documentElement.classList.add('con-likes');
  document.querySelectorAll('[data-like]').forEach((b) => repintar(b.dataset.like));
  oyentes.forEach((fn) => fn());
}
