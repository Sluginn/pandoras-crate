import gsap from 'gsap';
import { sinMovimiento } from './util.js';

const REPOSO = { x: 4, y: -16 }; // un poco de lado, para que se vea que es 3D

/** Permite girar un bloque 3D arrastrando, con las flechas o con el botón de voltear. */
export function girable(marco, boton) {
  const bloque = marco.querySelector('.bloque');
  const angulo = { ...REPOSO };
  let agarre = null;

  const porDetras = () => Math.cos((angulo.y * Math.PI) / 180) < 0;

  function pintar() {
    bloque.style.transform = `rotateX(${angulo.x}deg) rotateY(${angulo.y}deg)`;
    bloque.style.setProperty('--reflejo', (Math.abs(Math.sin((angulo.y * Math.PI) / 180)) * 0.3).toFixed(3));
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

  boton.addEventListener('click', () => {
    // Media vuelta exacta hasta la postura de reposo de la cara contraria
    const vueltas = Math.round((angulo.y - REPOSO.y) / 180);
    irA({ x: REPOSO.x, y: REPOSO.y + (vueltas + 1) * 180 }, { duration: 1.1, ease: 'power2.inOut' });
  });
  pintar();

  return { entrar: () => { angulo.y = REPOSO.y - 70; pintar(); irA({ ...REPOSO }, { duration: 1.4 }); } };
}
