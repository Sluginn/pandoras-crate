import { config } from './config.js';

/** Con Tally configurado se incrusta su formulario; si no, se prepara un mensaje para copiar. */
export function crearPeticiones() {
  const forma = document.querySelector('#peticion');
  const aviso = document.querySelector('#aviso');
  const guia = document.querySelector('#guia');

  if (config.formulario) {
    const url = new URL(config.formulario);
    url.pathname = url.pathname.replace('/r/', '/embed/');
    url.searchParams.set('transparentBackground', '1');
    const marco = document.createElement('iframe');
    marco.src = url.href;
    marco.title = 'Formulario para pedir una canción';
    marco.loading = 'lazy';
    forma.replaceWith(marco);
    guia.textContent = 'Rellena el formulario y tu canción entra en la caja.';
    return;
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
}
