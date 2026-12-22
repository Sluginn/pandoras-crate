import { config } from './config.js';

const ENTIDADES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

/** Escapa un texto antes de meterlo en HTML. */
export const esc = (texto) => String(texto ?? '').replace(/[&<>"']/g, (c) => ENTIDADES[c]);

export const sinMovimiento = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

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
