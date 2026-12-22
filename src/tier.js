import { alCambiar, claveCancion, claveDisco, claveFutura, likes } from './likes.js';
import { config } from './config.js';
import { esc } from './util.js';
import { funda } from './vinilo.js';

// Cada nivel pide una parte de los likes del primero: S desde el 75 %, A desde el 50 %...
const NIVELES = [['S', 0.75], ['A', 0.5], ['B', 0.25], ['C', 0]];
const MAXIMO = 40; // para que la lista de canciones no sea infinita

/** Ranking que se ordena solo con los likes, en barras o en niveles. */
export function crearTier(discos, deseos) {
  if (!config.firebase) return;
  const seccion = document.querySelector('#tier');
  const tabla = seccion.querySelector('.niveles');
  const pestanas = seccion.querySelector('.pestanas');
  const grupos = {
    Vinilos: discos.map((d, i) => ({ d, i, titulo: d.titulo, clave: claveDisco(d), enlace: d.id })),
    Canciones: discos.flatMap((d, i) => d.caras.flatMap((c) => c.pistas)
      .map((p) => ({ d, i, titulo: p.titulo, clave: claveCancion(d, p.titulo), enlace: d.id }))),
    ...(deseos.length && {
      'Futuras compras': deseos.map((d, i) => ({ d, i: i + 2, titulo: d.titulo, clave: claveFutura(d), enlace: 'deseos' })),
    }),
  };
  let grupo = 'Vinilos';

  pestanas.innerHTML = Object.keys(grupos)
    .map((g) => `<button type="button" data-grupo="${g}" aria-pressed="${g === grupo}">${g}</button>`).join('');
  pestanas.addEventListener('click', (e) => {
    if (!e.target.dataset.grupo) return;
    grupo = e.target.dataset.grupo;
    for (const b of pestanas.children) b.setAttribute('aria-pressed', b === e.target);
    pintar();
  });

  const enlazar = (x, dentro) => `<a href="#${esc(x.enlace)}">${dentro}</a>`;
  const cuantos = (n) => `${n} ${n === 1 ? 'like' : 'likes'}`;

  /** Barras horizontales con los 10 primeros. */
  function barras(orden) {
    const primeros = orden.slice(0, 10);
    const tope = primeros[0].n;
    // Con pocos votos la escala llega a 5: si no, un solo like llenaría la barra entera
    const escala = Math.max(tope, 5);
    return `<ol class="barras">${primeros
      .map((x) => `<li class="${x.n === tope ? 'lider' : ''}">${enlazar(x, `
        <b>${1 + orden.findIndex((o) => o.n === x.n)}</b>${funda(x.d, x.i)}<span>${esc(x.titulo)}</span>
        <div class="barra" role="img" aria-label="${cuantos(x.n)}"><i style="--parte:${((x.n / escala) * 100).toFixed(1)}%">${x.n}</i></div>`)}</li>`)
      .join('')}</ol><p class="unidad">Número de likes. Los empatados comparten puesto.</p>`;
  }

  /** Tier list S/A/B/C. */
  function niveles(orden) {
    const tope = orden[0].n;
    return NIVELES.map(([letra, minimo], k) => {
      const techo = k ? NIVELES[k - 1][1] : Infinity;
      const dentro = orden.slice(0, MAXIMO).filter((x) => x.n / tope >= minimo && x.n / tope < techo);
      return `<div class="nivel"><b>${letra}</b><ul>${dentro
        .map((x) => `<li>${enlazar(x, `${funda(x.d, x.i)}<span>${esc(x.titulo)}</span><small>${cuantos(x.n)}</small>`)}</li>`)
        .join('')}</ul></div>`;
    }).join('');
  }

  const vista = new URLSearchParams(location.search).get('ranking') || config.ranking; // ?ranking=niveles para comparar

  function pintar() {
    const orden = grupos[grupo].map((x) => ({ ...x, n: likes(x.clave) })).filter((x) => x.n > 0)
      .sort((a, b) => b.n - a.n || a.titulo.localeCompare(b.titulo, 'es'));
    seccion.hidden = false;
    tabla.innerHTML = !orden.length
      ? '<p class="vacia">Aún no hay votos aquí. Dale al corazón en lo que más te guste y estrena la lista.</p>'
      : (vista === 'niveles' ? niveles : barras)(orden);
  }

  // Solo aparece cuando los likes han cargado bien
  alCambiar(pintar);
}
