import { config } from './config.js';

const ENTIDADES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

/** Escapa un texto antes de meterlo en HTML. */
export const esc = (texto) => String(texto ?? '').replace(/[&<>"']/g, (c) => ENTIDADES[c]);

export const sinMovimiento = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Búsqueda de una canción en cada plataforma, sin los "(con ...)" ni "(bonus track)", que la estropean. */
export function dondeEscuchar(disco, titulo) {
  const limpio = titulo.replace(/\s*\((?:(?:con|feat\.?|part\.?) [^)]*|bonus track)\)/gi, '');
  const texto = encodeURIComponent(`${limpio} ${disco.busqueda || disco.artista}`);
  return [
    ['Spotify', `https://open.spotify.com/search/${texto}`],
    ['YouTube', `https://www.youtube.com/results?search_query=${texto}`],
    ['Apple Music', `https://music.apple.com/es/search?term=${texto}`],
  ];
}

const esAmazon = (url) => /(^|\.)amazon\.[a-z.]+$/.test(url.hostname);

/** Prepara un enlace de compra: tienda, URL limpia y si es de afiliado. */
export function enlaceCompra(direccion) {
  if (!direccion) return null;
  const url = new URL(direccion);
  if (!esAmazon(url)) {
    return { url: url.href, tienda: url.hostname.replace(/^www\./, ''), afiliado: false };
  }
  const asin = url.pathname.match(/\/(?:dp|gp\/product)\/([A-Z0-9]{10})/)?.[1];
  const limpia = new URL(asin ? `/dp/${asin}` : url.pathname, url.origin);
  if (config.amazonId) limpia.searchParams.set('tag', config.amazonId);
  return { url: limpia.href, tienda: 'Amazon', afiliado: Boolean(config.amazonId) };
}
