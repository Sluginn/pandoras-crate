import videos from './datos/videos.json';
import { config } from './config.js';
import { botonLike, claveCancion } from './likes.js';
import { botonSonido, controlVolumen, fragmento } from './sonido.js';
import { dondeEscuchar, esc } from './util.js';

const clave = (id, titulo) => `${id}|${titulo.trim().toLowerCase()}`;

// Si una canción tiene varios vídeos, manda el más reciente
const ultimo = new Map();
for (const v of [...videos].sort((a, b) => a.fecha.localeCompare(b.fecha))) {
  ultimo.set(clave(v.disco, v.cancion), v);
}

/** Vídeo de una canción (si lo tiene) y fecha hasta la que no se puede volver a pedir. */
export function estado(disco, titulo) {
  const video = ultimo.get(clave(disco.id, titulo));
  if (!video) return { video: null, espera: null };
  const [anio, mes, dia] = video.fecha.split('-').map(Number);
  const libre = new Date(anio, mes - 1, dia + config.diasSinRepetir);
  return { video, espera: libre > new Date() ? libre : null };
}

/** Botones de una canción: pedirla, ver su vídeo y escucharla. */
export function opciones(disco, titulo, artista) {
  const { video, espera } = estado(disco, titulo);
  const fecha = espera?.toLocaleDateString('es-ES', { day: 'numeric', month: 'long' });
  const trozo = fragmento(disco, titulo);
  return `
    ${disco.futura ? '' : espera
      ? `<p class="espera">Ya ha salido en TikTok. Se podrá volver a pedir el ${fecha}.</p>`
      : `<button class="fuerte" type="button" data-pedir="${esc(titulo)}">Pedir canción</button>`}
    ${video ? `<a class="${espera ? 'fuerte' : ''}" href="${esc(video.enlace)}" target="_blank" rel="noopener">Ver el vídeo</a>` : ''}
    ${botonSonido(disco, titulo)}
    ${dondeEscuchar(artista ? { artista } : disco, titulo)
      .map(([sitio, url]) => [sitio, sitio === 'Apple Music' && trozo ? trozo.enlace : url])
      .map(([sitio, url]) => `<a href="${esc(url)}" target="_blank" rel="noopener">${sitio}</a>`)
      .join('')}
    ${disco.futura ? '' : botonLike(claveCancion(disco, titulo), titulo)}
    ${trozo ? `<p class="cortesia">Fragmento cortesía de iTunes.${controlVolumen()}</p>` : ''}`;
}
