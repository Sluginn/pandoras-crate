import { config } from './config.js';
import { esc, sinMovimiento } from './util.js';

const TITULO = 'Formulario para pedir una canción';

/** Incrusta un formulario de Tally. "datos" rellena sus campos ocultos. */
function crearMarco(formulario, titulo, datos = {}) {
  const url = new URL(formulario);
  url.pathname = url.pathname.replace('/r/', '/embed/');
  const opciones = { transparentBackground: 1, hideTitle: 1, alignLeft: 1, ...datos };
  // encodeURIComponent y no searchParams: así los espacios van como %20 y no como +
  url.search = Object.entries(opciones).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&');
  const marco = document.createElement('iframe');
  marco.src = url.href;
  marco.title = titulo;
  marco.loading = 'lazy';
  return marco;
}

/** Prepara la sección y devuelve pedir(cancion, artista), que la abre ya rellena. */
export function crearPeticiones() {
  const forma = document.querySelector('#peticion');
  const aviso = document.querySelector('#aviso');
  const elegida = document.querySelector('#elegida');
  let marco = null;

  if (config.formulario) {
    marco = crearMarco(config.formulario, TITULO);
    forma.replaceWith(marco);
    document.querySelector('#guia').textContent = 'Rellena el formulario y me llega tu petición.';
  }

  forma.addEventListener('submit', async (e) => {
    e.preventDefault();
    const { cancion, artista } = Object.fromEntries(new FormData(forma));
    const mensaje = `Petición para Pandora's Crate: "${cancion.trim()}" de ${artista.trim()}`;
    try {
      await navigator.clipboard.writeText(mensaje);
      aviso.textContent = 'Copiado. Pégalo en los comentarios de TikTok.';
    } catch {
      aviso.textContent = `Copia este texto y pégalo en TikTok: ${mensaje}`;
    }
  });

  return function pedir(cancion, artista) {
    if (marco) {
      // Un marco nuevo en vez de cambiar su src: así el botón Atrás no se atasca
      const nuevo = crearMarco(config.formulario, TITULO, { cancion, artista });
      marco.replaceWith(nuevo);
      marco = nuevo;
    } else {
      forma.elements.cancion.value = cancion;
      forma.elements.artista.value = artista;
    }
    elegida.innerHTML = `Vas a pedir: <b>${esc(cancion)}</b> ${esc(artista)}`;
    elegida.hidden = false;
    document.querySelector('#pedir').scrollIntoView({ behavior: sinMovimiento() ? 'auto' : 'smooth' });
  };
}

/** Sección para recomendar vinilos. Oculta hasta que haya formulario. */
export function crearRecomendaciones() {
  if (!config.formularioVinilos) return;
  const seccion = document.querySelector('#recomendar');
  seccion.append(crearMarco(config.formularioVinilos, 'Formulario para recomendar un vinilo'));
  seccion.hidden = false;
}
