import { botonLike, claveFutura } from './likes.js';
import { enlaceCompra, esc } from './util.js';
import { funda } from './vinilo.js';

const ESTADOS = {
  disponible: 'Disponible en vinilo',
  preventa: 'En preventa',
  agotado: 'Agotado',
  'no-existe': 'No ha salido en vinilo',
  'no-encontrado': 'Aún no lo he encontrado en vinilo',
};

/** Vinilos por comprar, en el orden de deseos.json. La sección no se muestra mientras la lista esté vacía. */
export function crearDeseos(deseos) {
  if (!deseos.length) return;
  const seccion = document.querySelector('#deseos');
  let hayAfiliados = false;

  const tienda = (t) => {
    const compra = enlaceCompra(t.enlace);
    hayAfiliados ||= compra.afiliado;
    // Sin precio en Amazon: sus normas de afiliados no dejan escribirlo a mano, porque cambia
    const precio = t.precio && compra.tienda !== 'Amazon' ? ` <span>${esc(t.precio)}</span>` : '';
    return `<a href="${esc(compra.url)}" target="_blank" rel="noopener${compra.afiliado ? ' sponsored' : ''}">${esc(t.nombre || compra.tienda)}${precio}</a>`;
  };

  seccion.querySelector('ul').innerHTML = deseos
    .map((d, i) => `<li>
      ${funda(d, i + 2)}
      <div>
        <b>${esc(d.titulo)}</b><span>${esc(d.artista)}</span>
        <p class="estado ${esc(d.estado || '')}">${ESTADOS[d.estado] || 'Buscando tienda'}</p>
        ${d.tiendas?.length ? `<p class="tiendas">${d.tiendas.map(tienda).join('')}</p>` : ''}
        ${d.nota ? `<p class="detalle">${esc(d.nota)}</p>` : ''}
        ${botonLike(claveFutura(d), d.titulo)}
      </div></li>`)
    .join('');
  seccion.querySelector('.nota').hidden = !hayAfiliados;
  seccion.querySelector('.revisado').hidden = !deseos.some((d) => d.tiendas?.length);
  seccion.hidden = false;
}
