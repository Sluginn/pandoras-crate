import gsap from 'gsap';
import { sinMovimiento } from './util.js';

const REPOSO = { x: 4, y: -16 }; // un poco de lado, para que se vea que es 3D

/** Permite girar el vinilo arrastrando, con las flechas o con el botón, y abrir la funda si es doble. */
export function girable(soporte) {
  const marco = soporte.querySelector('.grande');
  const boton = soporte.querySelector('.voltear');
  const botonAbrir = soporte.querySelector('.abrir');
  const bloque = marco.querySelector('.bloque');
  const hoja = marco.querySelector('.hoja');
  const disco = marco.querySelector('.disco3d');
  const angulo = { ...REPOSO, abierta: 0 }; // abierta: de 0 (cerrada) a 1 (de par en par)
  let abierta = false;
  let agarre = null;

  const porDetras = () => Math.cos((angulo.y * Math.PI) / 180) < 0;

  function pintar() {
    const a = angulo.abierta;
    // Al abrirse, el eje pasa del centro del conjunto (72 %) al lomo, sin moverse del sitio
    bloque.style.transformOrigin = `${72 * (1 - a)}% 50%`;
    bloque.style.transform = `translateX(${72 * a}%) scale(${1 - 0.2 * a}) rotateX(${angulo.x}deg) rotateY(${angulo.y}deg)`;
    hoja.style.transform = `rotateY(${-176 * a}deg)`;
    disco.style.left = `${48 - 46 * Math.min(1, a * 2.5)}%`;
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
    agarre = { x: e.clientX, y: e.clientY, t: e.timeStamp, vel: 0 };
    marco.setPointerCapture(e.pointerId);
  });
  marco.addEventListener('pointermove', (e) => {
    if (!agarre) return;
    const dx = e.clientX - agarre.x;
    const dt = Math.max(1, e.timeStamp - agarre.t);
    angulo.y += dx * 0.6;
    angulo.x = gsap.utils.clamp(-40, 40, angulo.x - (e.clientY - agarre.y) * 0.4);
    agarre = { x: e.clientX, y: e.clientY, t: e.timeStamp, vel: agarre.vel * 0.6 + (dx / dt) * 0.4 };
    pintar();
  });
  const soltar = (e) => {
    if (!agarre) return;
    // Si se para antes de soltar no hay inercia
    const vel = e.timeStamp - agarre.t > 80 ? 0 : agarre.vel;
    agarre = null;
    irA({ x: REPOSO.x, y: angulo.y + vel * 170 }, { duration: 1.2 });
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
