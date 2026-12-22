import { botonLike, claveFutura } from './likes.js';
import { enlaceCompra, esc } from './util.js';
import { funda } from './vinilo.js';

/** Vinilos por comprar. La sección no se muestra mientras la lista esté vacía. */
export function crearDeseos(deseos) {
  if (!deseos.length) return;
  const seccion = document.querySelector('#deseos');
  const compras = deseos.map((d) => enlaceCompra(d.enlace));
  seccion.querySelector('ul').innerHTML = deseos
    .map((d, i) => `<li>${funda(d, i + 2)}<b>${esc(d.titulo)}</b><span>${esc(d.artista)}</span>${compras[i]
      ? `<a href="${esc(compras[i].url)}" target="_blank" rel="noopener${compras[i].afiliado ? ' sponsored' : ''}">Ver en ${esc(compras[i].tienda)}</a>`
      : ''}${botonLike(claveFutura(d), d.titulo)}</li>`)
    .join('');
  seccion.querySelector('.nota').hidden = !compras.some((c) => c?.afiliado);
  seccion.hidden = false;
}
