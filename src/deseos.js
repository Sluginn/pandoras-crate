import { botonLike, claveFutura } from './likes.js';
import { enlaceCompra, esc } from './util.js';
import { funda } from './vinilo.js';

const ESTADOS = {
  disponible: 'Disponible en vinilo',
  preventa: 'En preventa',
  agotado: 'Agotado',
  'sin-confirmar': 'Stock sin confirmar',
  'no-oficial': 'Sin vinilo oficial',
};
const STOCK = { no: 'agotado', 'sin-confirmar': 'sin confirmar' };
const dia = (fecha) => new Date(`${fecha}T12:00`).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });

const ultimaRevision = (deseos) => deseos.flatMap((d) => d.tiendas || []).map((t) => t.comprobado).sort().at(-1);
export const conAfiliados = (d) => (d.tiendas || []).some((t) => enlaceCompra(t.enlace).afiliado);

/** Estado, tiendas y nota de una próxima compra. `ultima` evita repetir la fecha de revisión en cada tienda. */
export function disponibilidad(d, ultima = null) {
  const tienda = (t) => {
    const compra = enlaceCompra(t.enlace);
    // Sin precio en Amazon: sus normas de afiliados no dejan escribirlo a mano, porque cambia
    const datos = [
      compra.tienda !== 'Amazon' && t.precio,
      STOCK[t.stock],
      t.comprobado !== ultima && `visto el ${dia(t.comprobado)}`,
    ].filter(Boolean).join(', ');
    return `<li><a href="${esc(compra.url)}" target="_blank" rel="noopener${compra.afiliado ? ' sponsored' : ''}">${esc(t.nombre || compra.tienda)}</a> <span>${esc(datos)}</span></li>`;
  };
  return `<p class="estado ${esc(d.estado || '')}">${ESTADOS[d.estado] || 'Buscando tienda'}</p>
    ${d.tiendas?.length ? `<ul class="tiendas">${d.tiendas.map(tienda).join('')}</ul>` : ''}
    ${d.nota ? `<p class="detalle">${esc(d.nota)}</p>` : ''}`;
}

/** Vinilos por comprar, en el orden de deseos.json. La sección no se muestra mientras la lista esté vacía. */
export function crearDeseos(deseos) {
  if (!deseos.length) return;
  const seccion = document.querySelector('#deseos'); // ventana aparte, que se abre con el enlace #deseos
  const ultima = ultimaRevision(deseos);

  seccion.querySelector('.lista-deseos').innerHTML = deseos
    .map((d, i) => `<li>
      <a href="#${esc(d.id)}" tabindex="-1" aria-hidden="true">${funda(d, i + 2)}</a>
      <div>
        <a class="ir" href="#${esc(d.id)}"><b>${esc(d.titulo)}</b></a><span>${esc(d.artista)}</span>
        ${disponibilidad(d, ultima)}
        ${botonLike(claveFutura(d), d.titulo)}
      </div></li>`)
    .join('');
  seccion.querySelector('.nota').hidden = !deseos.some(conAfiliados);
  const revisado = seccion.querySelector('.revisado');
  revisado.hidden = !ultima;
  revisado.textContent = `Precios y stock comprobados el ${ultima && dia(ultima)}, salvo que ponga otra fecha. Pueden haber cambiado.`;
  document.querySelector('#ver-deseos').hidden = false;

  const segunHash = () => {
    if (location.hash !== '#deseos') { if (seccion.open) seccion.close(); return; }
    if (!seccion.open) seccion.showModal();
    seccion.scrollTop = 0;
  };
  seccion.addEventListener('close', () => {
    if (location.hash === '#deseos') history.replaceState(null, '', '#');
  });
  seccion.addEventListener('click', (e) => {
    if (e.target === seccion || e.target.closest('.cerrar')) seccion.close();
  });
  addEventListener('hashchange', segunHash);
  segunHash();
}
