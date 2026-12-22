// Busca en Spotify las canciones de cada vinilo y guarda sus identificadores en src/datos/spotify.json.
// Manda el tracklist del vinilo: lo que Spotify no tenga se salta, y lo que tenga de más no entra.
// - `spotify` en un disco: uno o varios álbumes donde buscar. - `spotify` en una canción: su tema suelto.
// Uso: node herramientas/spotify.js
import { readFileSync, writeFileSync } from 'node:fs';

const leer = (f) => JSON.parse(readFileSync(new URL(f, import.meta.url), 'utf8'));
const futuras = leer('../src/datos/canciones-deseos.json');
const limpiar = (t) => t.replace(/[([](?:con|part\.?|feat\.?|ft\.?|with|bonus track|outro)\b.*?[)\]]/gi, '')
  .replace(/ - (?:con|feat\.?|with|bonus track)\b.*/i, '')
  .normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');

const salida = {};
for (const d of [...leer('../src/datos/vinilos.json'), ...leer('../src/datos/deseos.json')]) {
  if (!d.spotify) { console.log(`Sin álbum: ${d.titulo}`); continue; }
  const suyas = [];
  for (const album of [d.spotify].flat()) {
    const html = await (await fetch(`https://open.spotify.com/embed/album/${album}`)).text();
    const datos = JSON.parse(html.match(/<script id="__NEXT_DATA__"[^>]*>(.*?)<\/script>/s)?.[1] ?? 'null');
    suyas.push(...(datos?.props?.pageProps?.state?.data?.entity?.trackList ?? []));
    await new Promise((ok) => { setTimeout(ok, 800); });
  }
  const mias = (futuras[d.id] ?? d).caras.flatMap((c) => c.pistas);
  const faltan = [];
  const pistas = mias.flatMap((p) => {
    if (p.spotify) return [`spotify:track:${p.spotify}`];
    const suya = suyas.find((t) => limpiar(t.title) === limpiar(p.titulo));
    if (!suya) faltan.push(p.titulo);
    return suya ? [suya.uri] : [];
  });
  const sobran = suyas.filter((t) => !mias.some((p) => limpiar(p.titulo) === limpiar(t.title))).map((t) => t.title);
  console.log(`${d.titulo}: ${pistas.length} de ${mias.length}${faltan.length ? `. Faltan: ${faltan.join(' | ')}` : ''}${sobran.length ? `. Solo en Spotify: ${sobran.join(' | ')}` : ''}`);
  if (pistas.length) salida[d.id] = { pistas };
}
writeFileSync(new URL('../src/datos/spotify.json', import.meta.url), `${JSON.stringify(salida)}\n`);
