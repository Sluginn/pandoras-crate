import '@fontsource/caprasimo/latin.css';
import '@fontsource/caprasimo/latin-ext.css';
import '@fontsource-variable/instrument-sans';
import './estilos.css';
import discos from './datos/vinilos.json';
import { config } from './config.js';
import { crearCaja } from './caja.js';
import { crearCatalogo } from './catalogo.js';
import { crearFicha } from './ficha.js';
import { crearPeticiones } from './peticiones.js';
import { esc } from './util.js';

crearCatalogo(discos);
crearPeticiones();
const abrirFicha = crearFicha(discos);
crearCaja(discos, abrirFicha);

document.querySelectorAll('[data-tiktok]').forEach((a) => {
  if (!config.tiktok) return;
  a.href = `https://www.tiktok.com/@${config.tiktok}`;
  a.hidden = false;
});

if (config.amazonId) {
  document.querySelector('#legal-compra').textContent =
    'En calidad de Afiliado de Amazon, obtengo ingresos por las compras adscritas que cumplen los requisitos aplicables. Los enlaces a otras tiendas no me dan comisión.';
}
const contacto = [
  config.titular && `Titular de la web: ${esc(config.titular)}.`,
  config.correo && `Contacto: <a href="mailto:${esc(config.correo)}">${esc(config.correo)}</a>.`,
].filter(Boolean);
if (contacto.length) {
  const p = document.querySelector('#legal-contacto');
  p.innerHTML = contacto.join(' ');
  p.hidden = false;
}
