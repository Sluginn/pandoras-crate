import '@fontsource/caprasimo/latin.css';
import '@fontsource/caprasimo/latin-ext.css';
import '@fontsource-variable/instrument-sans';
import './estilos.css';
import deseos from './datos/deseos.json';
import discos from './datos/vinilos.json';
import { config } from './config.js';
import { crearCaja } from './caja.js';
import { crearCatalogo } from './catalogo.js';
import { crearDeseos } from './deseos.js';
import { crearFicha } from './ficha.js';
import { crearLikes } from './likes.js';
import { crearPandora } from './pandora.js';
import { crearPeticiones, crearRecomendaciones } from './peticiones.js';
import { crearReproductor } from './reproductor.js';
import { crearSonido } from './sonido.js';
import { crearTier } from './tier.js';
import { esc } from './util.js';

crearSonido();
crearCatalogo(discos);
const pedir = crearPeticiones();
const abrirFicha = crearFicha(discos, deseos, pedir);
crearCaja(discos, abrirFicha);
crearPandora(discos, pedir);
crearDeseos(deseos);
crearRecomendaciones();
crearTier(discos, deseos);
crearLikes();
crearReproductor(discos, deseos);

document.querySelectorAll('[data-tiktok]').forEach((a) => {
  if (!config.tiktok) return;
  a.href = `https://www.tiktok.com/@${config.tiktok}`;
  a.hidden = false;
});

if (config.amazonId) {
  document.querySelector('#legal-compra').textContent =
    'En calidad de Afiliado de Amazon, obtengo ingresos por las compras adscritas que cumplen los requisitos aplicables. Los enlaces a otras tiendas no me dan comisión.';
}
if (config.formulario) {
  document.querySelector('#legal-datos').innerHTML =
    'Esta web no usa cookies propias. Los formularios son de <a href="https://tally.so/help/privacy-policy" target="_blank" rel="noopener">Tally</a>: lo que escribas ahí se guarda en su servicio y solo lo uso para elegir canciones y vinilos. Si quieres que borre algo tuyo, escríbeme.';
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
if (config.musica) document.querySelector('#legal-musica').hidden = false;
if (config.firebase) {
  document.querySelector('#legal-likes').hidden = false;
}
if (config.formularioVinilos && config.correo) {
  const p = document.querySelector('#legal-historias');
  p.querySelector('.correo').innerHTML = `<a href="mailto:${esc(config.correo)}">${esc(config.correo)}</a>`;
  p.hidden = false;
}
