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
    ? `<img src="${esc(disco.portada)}" alt="" draggable="false" loading="lazy" onerror="this.remove()">`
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

/** Funda completa en 3D: delante, detrás, cantos y el disco asomando con sus dos caras. */
export function vinilo3d(disco, i) {
  const [a = '', b = ''] = disco.numCaras ? ['A', 'B'] : disco.caras.map((c) => c.lado || '');
  const dentro = disco.interior ? `background-image:url('${esc(disco.interior)}')` : '';
  const papel = disco.interiorPlateado ? ' plata' : '';
  return `<div class="bloque" style="--tono:${esc(disco.tono || '#2b0910')}">
    <div class="disco3d">${vinilo(disco, i, a)}${vinilo(disco, i, b, disco.fotoViniloB || disco.fotoVinilo)}</div>
    ${dentro ? `<div class="lado dentro der${papel}" style="${dentro}"></div>` : ''}
    <div class="hoja">
      <div class="lado delante">${funda(disco, i)}</div>
      ${dentro ? `<div class="lado dentro izq${papel}" style="${dentro}"></div>` : ''}
    </div>
    <div class="lado detras">${contraportada(disco)}</div>
    <i class="canto lomo"><span>${esc(disco.artista)} · ${esc(disco.titulo)}</span></i>
    <i class="canto boca"></i><i class="canto arriba"></i><i class="canto abajo"></i>
  </div>`;
}
