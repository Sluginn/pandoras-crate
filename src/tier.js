import { alCambiar, claveCancion, claveDisco, claveFutura, likes } from './likes.js';
import { config } from './config.js';
import { esc } from './util.js';
import { funda } from './vinilo.js';

// Cada nivel pide una parte de los likes del primero: S desde el 75 %, A desde el 50 %...
const NIVELES = [['S', 0.75], ['A', 0.5], ['B', 0.25], ['C', 0]];
const MAXIMO = 40; // para que la lista de canciones no sea infinita

/** Tier list que se ordena sola con los likes. */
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

  function pintar() {
    const orden = grupos[grupo].map((x) => ({ ...x, n: likes(x.clave) })).filter((x) => x.n > 0)
      .sort((a, b) => b.n - a.n || a.titulo.localeCompare(b.titulo, 'es')).slice(0, MAXIMO);
    seccion.hidden = false;
    if (!orden.length) {
      tabla.innerHTML = '<p class="vacia">Aún no hay votos aquí. Dale al corazón en lo que más te guste y estrena la lista.</p>';
      return;
    }
    const tope = orden[0].n;
    tabla.innerHTML = NIVELES.map(([letra, minimo], k) => {
      const techo = k ? NIVELES[k - 1][1] : Infinity;
      const dentro = orden.filter((x) => x.n / tope >= minimo && x.n / tope < techo);
      return `<div class="nivel"><b>${letra}</b><ul>${dentro
        .map((x) => `<li><a href="#${esc(x.enlace)}">${funda(x.d, x.i)}<span>${esc(x.titulo)}</span><small>${x.n} ${x.n === 1 ? 'like' : 'likes'}</small></a></li>`)
        .join('')}</ul></div>`;
    }).join('');
  }

  // Solo aparece cuando los likes han cargado bien
  alCambiar(pintar);
}
