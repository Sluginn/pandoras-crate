import { esc } from './util.js';

// Colores de las fundas provisionales: [fondo, tinta, forma]
const TINTAS = [
  ['#e8452c', '#2b0910', '#f7b7b2'],
  ['#f7b7b2', '#5a0f1c', '#e8452c'],
  ['#d9f24b', '#2b0910', '#8fae12'],
  ['#8c1c30', '#f7d9d2', '#e8452c'],
  ['#f4ece4', '#8c1c30', '#f7b7b2'],
  ['#f08a24', '#2b0910', '#f7d9d2'],
  ['#3d6f8e', '#f4ece4', '#d9f24b'],
];

/** Funda: la carátula real si existe; si no, un diseño propio con el título. */
export function funda(disco, i) {
  const [fondo, tinta, forma] = TINTAS[i % TINTAS.length];
  const largo = Math.max(...disco.titulo.split(' ').map((p) => p.length));
  const cuerpo = Math.min(17, 92 / Math.max(largo, 5), disco.titulo.length > 28 ? 10.5 : 17);
  const imagen = disco.portada
    ? `<img src="${esc(disco.portada)}" alt="" draggable="false" loading="lazy" fetchpriority="low" onerror="this.remove()">`
    : '';
  return `<div class="funda" style="--fondo:${fondo};--tinta:${tinta};--forma:${forma};--cuerpo:${cuerpo.toFixed(1)}cqw;--giro:${i * 47}deg">
    <i class="forma f${i % 3}"></i>
    <b>${esc(disco.titulo)}</b><small>${esc(disco.artista)}</small>${imagen}
  </div>`;
}

/** Disco: el brillo queda quieto y solo gira la galleta, como en un plato real. */
export function vinilo(disco, i, cara = 'A', archivo = disco.fotoVinilo) {
  const [fondo, tinta] = TINTAS[i % TINTAS.length];
  const foto = archivo
    ? `<img src="${esc(archivo)}" alt="" draggable="false" onerror="this.remove()">`
    : '';
  return `<div class="disco" style="--fondo:${fondo};--tinta:${tinta};--vinilo:${esc(disco.colorVinilo || '#17090c')}">
    <div class="gira"><div class="galleta"><span>${esc(disco.artista)}</span><b class="cara">${esc(cara)}</b></div>${foto}</div>
    <i class="brillo"></i>
  </div>`;
}

/** Contraportada: la foto real si existe; si no, el tracklist sobre el color de la portada. */
function contraportada(disco) {
  if (disco.trasera) return `<img src="${esc(disco.trasera)}" alt="" draggable="false">`;
  const total = disco.caras.reduce((n, c) => n + c.pistas.length, 0);
  let n = 0;
  return `<b>${esc(disco.titulo)}</b>
    <div class="lista${total > 11 ? ' doble' : ''}">${disco.caras
      .map((c) => `<div>${c.lado ? `<strong>Cara ${esc(c.lado)}</strong>` : ''}${c.pistas
        .map((p) => `<span>${++n}. ${esc(p.titulo)}</span>`).join('')}</div>`)
      .join('')}</div>
    <small>${esc(disco.artista)}</small>`;
}

/** Una tapa de cartón: cara de fuera, cara de dentro y los cantos que se ven (el del lomo queda tapado). */
const tapa = (clase, fuera, dentro) => `<div class="carton ${clase}">
    ${fuera}${dentro}
    <i class="canto arriba"></i><i class="canto abajo"></i><i class="canto boca"></i>
  </div>`;

/** Funda completa en 3D: dos tapas iguales unidas por el lomo y el disco asomando entre ellas. */
export function vinilo3d(disco, i) {
  const [a = '', b = ''] = disco.numCaras ? ['A', 'B'] : disco.caras.map((c) => c.lado || '');
  const papel = disco.interiorPlateado ? ' plata' : '';
  const dentro = (lado) => (disco.interior
    ? `<div class="lado dentro ${lado}${papel}" style="background-image:url('${esc(disco.interior)}')"></div>` : '');
  return `<div class="bloque" style="--tono:${esc(disco.tono || '#2b0910')}">
    ${tapa('trasera', `<div class="lado detras">${contraportada(disco)}</div>`, dentro('hoja-der'))}
    <div class="disco3d">${vinilo(disco, i, a)}${vinilo(disco, i, b, disco.fotoViniloB || disco.fotoVinilo)}</div>
    <div class="lomo">
      <div class="lado rotulo"><span>${esc(disco.artista)} · ${esc(disco.titulo)}</span></div>
      ${dentro('pliegue')}
      ${tapa('delantera', `<div class="lado delante">${funda(disco, i)}</div>`, dentro('hoja-izq'))}
    </div>
  </div>`;
}
