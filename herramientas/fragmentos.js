// Busca en iTunes el fragmento oficial de cada canción y actualiza src/datos/fragmentos.json.
// También saca las canciones de las próximas compras a src/datos/canciones-deseos.json.
// Solo guarda enlaces, nunca el audio. Uso: node herramientas/fragmentos.js
import { readFileSync, writeFileSync } from 'node:fs';

const leer = (f) => JSON.parse(readFileSync(new URL(f, import.meta.url), 'utf8'));
const discos = leer('../src/datos/vinilos.json');
const destino = new URL('../src/datos/fragmentos.json', import.meta.url);
let antes = {};
try { antes = leer('../src/datos/fragmentos.json'); } catch { /* la primera vez no existe */ }

const limpiar = (t) => t.replace(/[([](?:con|part\.?|feat\.?|ft\.?|with|bonus track)\b.*?[)\]]/gi, '')
  .normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');

const salida = {};
for (const disco of discos) {
  if (!disco.itunes) continue;
  const r = await fetch(`https://itunes.apple.com/lookup?id=${disco.itunes}&entity=song&country=ES&limit=200`);
  const pistas = (await r.json()).results.filter((x) => x.previewUrl);
  const mias = disco.caras.flatMap((c) => c.pistas);
  salida[disco.id] = {};
  const buscar = async (pista, n) => {
    // Las que en iTunes están en otro disco llevan su propio ID
    if (pista.itunes) return (await (await fetch(`https://itunes.apple.com/lookup?id=${pista.itunes}&country=ES`)).json()).results.find((x) => x.previewUrl);
    const igual = pistas.find((p) => limpiar(p.trackName) === limpiar(pista.titulo));
    // Mismo orden pero escrito de otra forma: vale si ese hueco no es de otra canción nuestra
    const enSuSitio = pistas.length === mias.length ? pistas[n] : null;
    const libre = enSuSitio && !mias.some((m) => limpiar(m.titulo) === limpiar(enSuSitio.trackName));
    return igual || (libre ? enSuSitio : undefined);
  };
  for (const [n, pista] of mias.entries()) {
    const { titulo } = pista;
    const suya = await buscar(pista, n);
    if (!suya) { console.log(`Sin fragmento: ${disco.titulo} / ${titulo}`); continue; }
    salida[disco.id][titulo] = {
      audio: suya.previewUrl,
      enlace: suya.trackViewUrl.replace(/&uo=\d+/, ''),
      inicio: antes[disco.id]?.[titulo]?.inicio ?? 0, // lo elegido a mano se conserva
    };
  }
  console.log(`${disco.titulo}: ${Object.keys(salida[disco.id]).length} de ${mias.length} (iTunes: ${pistas.map((p) => p.trackName).filter((n) => !mias.some((m) => limpiar(m.titulo) === limpiar(n))).join(' | ')})`);
  await new Promise((ok) => { setTimeout(ok, 1500); });
}

// Próximas compras: las canciones son las del álbum en iTunes, en su orden
const futuras = {};
for (const deseo of leer('../src/datos/deseos.json')) {
  if (!deseo.itunes) continue;
  const r = await fetch(`https://itunes.apple.com/lookup?id=${deseo.itunes}&entity=song&country=ES&limit=200`);
  const [album, ...pistas] = (await r.json()).results;
  const duracion = (ms) => `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}`;
  const convertir = (p) => ({
    titulo: p.trackName.replace(/([([])feat\. /i, '$1con '),
    ...(/^varios/i.test(deseo.artista) && { artista: p.artistName }),
    duracion: duracion(p.trackTimeMillis),
    ...(p.previewUrl && { audio: p.previewUrl, enlace: p.trackViewUrl.replace(/&uo=\d+/, '') }),
  });
  const lista = pistas.filter((p) => p.kind === 'song').map(convertir);
  // Canciones que trae el vinilo y no el álbum digital: van al final
  for (const { titulo, itunes, spotify, duracion: dura } of deseo.extras ?? []) {
    const suya = itunes && (await (await fetch(`https://itunes.apple.com/lookup?id=${itunes}&country=ES`)).json()).results[0];
    lista.push({ ...(suya ? convertir(suya) : { duracion: dura }), titulo, spotify });
  }
  // `caras` dice cuántas canciones lleva cada lado del vinilo
  const reparto = Object.entries(deseo.caras ?? { '': lista.length });
  if (reparto.reduce((n, [, k]) => n + k, 0) !== lista.length) throw new Error(`${deseo.titulo}: las caras no suman ${lista.length} canciones`);
  let desde = 0;
  futuras[deseo.id] = {
    anio: Number(album.releaseDate.slice(0, 4)),
    caras: reparto.map(([lado, k]) => { desde += k; return { lado, pistas: lista.slice(desde - k, desde) }; }),
  };
  console.log(`${deseo.titulo}: ${lista.length} de ${album.trackCount} (${album.collectionName}, ${album.artistName})`);
  await new Promise((ok) => { setTimeout(ok, 1500); });
}
writeFileSync(new URL('../src/datos/canciones-deseos.json', import.meta.url), `${JSON.stringify(futuras, null, 1)}\n`);
writeFileSync(destino, `${JSON.stringify(salida, null, 2)}\n`);
