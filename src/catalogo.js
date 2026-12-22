import { botonLike, claveDisco } from './likes.js';
import { esc } from './util.js';
import { funda, vinilo } from './vinilo.js';

const normal = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

export function crearCatalogo(discos) {
  const rejilla = document.querySelector('#rejilla');
  const buscador = document.querySelector('#buscar');
  const filtros = document.querySelector('#filtros');
  const vacio = document.querySelector('#vacio');
  let artista = '';

  rejilla.innerHTML = discos
    .map((d, i) => `<li><a href="#${esc(d.id)}">
      <span class="estuche">${vinilo(d, i)}${funda(d, i)}</span>
      <b>${esc(d.titulo)}</b><span>${esc(d.artista)}</span>
    </a>${botonLike(claveDisco(d), d.titulo)}</li>`)
    .join('');
  const tarjetas = [...rejilla.children];

  // Solo merece filtro el artista que tiene más de un disco
  const cuenta = Map.groupBy
    ? Map.groupBy(discos, (d) => d.artista)
    : discos.reduce((m, d) => m.set(d.artista, [...(m.get(d.artista) || []), d]), new Map());
  const repetidos = [...cuenta].filter(([, l]) => l.length > 1).map(([nombre]) => nombre);
  filtros.innerHTML = ['', ...repetidos]
    .map((n) => `<button type="button" data-artista="${esc(n)}" aria-pressed="${n === ''}">${esc(n || 'Todos')}</button>`)
    .join('');

  function filtrar() {
    const texto = normal(buscador.value.trim());
    let visibles = 0;
    discos.forEach((d, i) => {
      const pistas = d.caras.flatMap((c) => c.pistas.map((p) => p.titulo)).join(' ');
      const ok = (!artista || d.artista === artista)
        && normal(`${d.titulo} ${d.artista} ${pistas}`).includes(texto);
      tarjetas[i].hidden = !ok;
      visibles += ok;
    });
    vacio.hidden = visibles > 0;
  }

  buscador.addEventListener('input', filtrar);
  filtros.addEventListener('click', (e) => {
    const boton = e.target.closest('button');
    if (!boton) return;
    artista = boton.dataset.artista;
    for (const b of filtros.children) b.setAttribute('aria-pressed', b === boton);
    filtrar();
  });

  // En móvil no hay ratón: el disco asoma cuando la tarjeta pasa por el centro
  if (matchMedia('(hover: none)').matches) {
    const vigia = new IntersectionObserver(
      (entradas) => entradas.forEach((x) => x.target.classList.toggle('asoma', x.isIntersecting)),
      { rootMargin: '-42% 0px -42% 0px' },
    );
    tarjetas.forEach((t) => vigia.observe(t));
  }
}
