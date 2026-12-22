import gsap from 'gsap';
import { sinMovimiento } from './util.js';

const REPOSO = { x: 4, y: -16 }; // un poco de lado, para que se vea que es 3D

const PERSPECTIVA = 1600; // la misma que .grande en el CSS
const G = 5; // grosor de una tapa, --g en el CSS

/**
 * Permite girar el vinilo arrastrando, con las flechas o con el botón, y abrir la funda si es doble.
 * Un toque sin arrastrar llama a ampliar(vista) con 'interior', 'trasera' o 'portada'.
 */
export function girable(soporte, ampliar) {
  const marco = soporte.querySelector('.grande');
  const boton = soporte.querySelector('.voltear');
  const botonAbrir = soporte.querySelector('.abrir');
  const bloque = marco.querySelector('.bloque');
  const lomo = marco.querySelector('.lomo');
  const delantera = marco.querySelector('.delantera');
  const disco = marco.querySelector('.disco3d');
  const angulo = { ...REPOSO, abierta: 0 }; // abierta: de 0 (cerrada) a 1 (de par en par)
  let abierta = false;
  let agarre = null;

  const vista = () => (porDetras() ? 'trasera' : abierta ? 'interior' : 'portada');
  const porDetras = () => Math.cos((angulo.y * Math.PI) / 180) < 0;

  /** Cuánto hay que encoger la funda para que, gire como gire, no tape los botones ni se salga. */
  function encaje(escala) {
    const ancho = marco.offsetWidth;
    if (!ancho) return 1;
    const [x, y] = [angulo.x, angulo.y].map((g) => (g * Math.PI) / 180);
    const radio = ancho * (0.72 + 0.28 * angulo.abierta) * escala;
    const alto = (ancho / 2) * escala;
    let [masAlto, masAncho] = [0, 0];
    for (const px of [-radio, radio]) for (const py of [-alto, alto]) {
      const z = -px * Math.sin(y);
      const cerca = PERSPECTIVA / (PERSPECTIVA - (py * Math.sin(x) + z * Math.cos(x)));
      masAlto = Math.max(masAlto, Math.abs(py * Math.cos(x) - z * Math.sin(x)) * cerca);
      masAncho = Math.max(masAncho, Math.abs(px * Math.cos(y)) * cerca);
    }
    return Math.min(1, (ancho / 2 + 12) / masAlto, (soporte.offsetWidth / 2 - 18) / masAncho);
  }

  function pintar() {
    const a = angulo.abierta;
    const escala = 1 - 0.14 * a;
    // Al abrirse, el eje pasa del centro del conjunto (72 %) al lomo, sin moverse del sitio
    bloque.style.transformOrigin = `${72 * (1 - a)}% 50%`;
    bloque.style.transform = `translateX(${72 * a}%) scale(${(escala * encaje(escala)).toFixed(4)}) rotateX(${angulo.x}deg) rotateY(${angulo.y}deg)`;
    // El lomo y la tapa giran 90° cada uno: así las dos tapas acaban en el mismo plano
    lomo.style.transform = `translateZ(${-G}px) rotateY(${-90 - 90 * a}deg)`;
    delantera.style.transform = `rotateY(${90 - 90 * a}deg)`;
    // El disco se mete dentro de la tapa trasera
    disco.style.left = `${48 - 46 * Math.min(1, a * 2.5)}%`;
    disco.style.translate = `0 0 ${(-G / 2) * Math.min(1, a * 5)}px`;
    bloque.classList.toggle('abierta', a > 0);
    bloque.style.setProperty('--reflejo', (Math.abs(Math.sin((angulo.y * Math.PI) / 180)) * 0.3).toFixed(3));
    bloque.style.setProperty('--luz', `${(50 + angulo.y * 1.1 + angulo.x * 0.8).toFixed(1)}%`); // brillo del papel plateado
    boton.textContent = porDetras() ? 'Ver por delante' : 'Ver por detrás';
  }

  function irA(destino, opciones = {}) {
    gsap.killTweensOf(angulo);
    if (sinMovimiento()) { Object.assign(angulo, destino); pintar(); return; }
    gsap.to(angulo, { ...destino, duration: 0.9, ease: 'power3.out', onUpdate: pintar, ...opciones });
  }

  marco.addEventListener('pointerdown', (e) => {
    gsap.killTweensOf(angulo);
    if (agarre) { agarre = null; ampliar(vista()); return; } // segundo dedo: pellizcar abre la lupa
    agarre = { x: e.clientX, y: e.clientY, t: e.timeStamp, vel: 0, camino: 0 };
    marco.setPointerCapture(e.pointerId);
  });
  marco.addEventListener('pointermove', (e) => {
    if (!agarre) return;
    const dx = e.clientX - agarre.x;
    const dt = Math.max(1, e.timeStamp - agarre.t);
    angulo.y += dx * 0.6;
    const tope = 35 - 15 * angulo.abierta;
    angulo.x = gsap.utils.clamp(-tope, tope, angulo.x - (e.clientY - agarre.y) * 0.4);
    agarre = { x: e.clientX, y: e.clientY, t: e.timeStamp, vel: agarre.vel * 0.6 + (dx / dt) * 0.4, camino: agarre.camino + Math.hypot(dx, e.clientY - agarre.y) };
    pintar();
  });
  const soltar = (e) => {
    if (!agarre) return;
    // Si se para antes de soltar no hay inercia
    const vel = e.timeStamp - agarre.t > 80 ? 0 : agarre.vel;
    const toque = agarre.camino < 5 && e.type === 'pointerup';
    agarre = null;
    if (toque) ampliar(vista());
    irA({ x: abierta ? 10 : REPOSO.x, y: angulo.y + vel * 170 }, { duration: 1.2 });
  };
  marco.addEventListener('pointerup', soltar);
  marco.addEventListener('pointercancel', soltar);
  marco.addEventListener('keydown', (e) => {
    const paso = { ArrowLeft: -30, ArrowRight: 30 }[e.key];
    if (!paso) return;
    e.preventDefault();
    irA({ y: angulo.y + paso }, { duration: 0.4 });
  });

  function abrir(si) {
    abierta = si;
    botonAbrir.textContent = si ? 'Cerrar la funda' : 'Abrir la funda';
    // La vuelta completa más cercana, para acabar viéndola de frente
    const frente = Math.round((angulo.y - REPOSO.y) / 360) * 360;
    irA({ x: si ? 10 : REPOSO.x, y: frente + (si ? 0 : REPOSO.y), abierta: si ? 1 : 0 }, { duration: 1.3, ease: 'power2.inOut' });
  }
  botonAbrir?.addEventListener('click', () => abrir(!abierta));

  soporte.querySelector('.ampliar').addEventListener('click', () => ampliar(vista()));
  boton.addEventListener('click', () => {
    // Media vuelta exacta hasta la postura de reposo de la cara contraria
    const vueltas = Math.round((angulo.y - REPOSO.y) / 180);
    irA({ x: REPOSO.x, y: REPOSO.y + (vueltas + 1) * 180 }, { duration: 1.1, ease: 'power2.inOut' });
  });
  pintar();

  return {
    entrar: () => { angulo.y = REPOSO.y - 70; pintar(); irA({ ...REPOSO }, { duration: 1.4 }); },
    /** Cierra la funda si estaba abierta y dice si lo ha hecho. */
    cerrar: () => { const estaba = abierta; if (estaba) abrir(false); return estaba; },
  };
}
