import gsap from 'gsap';
import { esc, sinMovimiento } from './util.js';

/**
 * Cuaderno que pasa páginas (campo `cuaderno` de un disco: una imagen por página, en orden).
 * En pantallas anchas se ve a doble página; en el móvil, de una en una.
 */
export function crearCuaderno() {
  const dialogo = document.querySelector('#cuaderno');
  const mesa = dialogo.querySelector('.mesa');
  const libro = dialogo.querySelector('.libro');
  const cuenta = dialogo.querySelector('.cuenta');
  const [atras, adelante] = dialogo.querySelectorAll('[data-paso]');
  const estrecha = matchMedia('(max-width: 799px)');
  let paginas = [];
  let hojas = [];
  let pagina = 0; // la que se está mirando; la 0 es la portada
  let agarre = null;
  const postura = { hojas: 0, centro: 0 }; // hojas pasadas (con decimales a medio pasar) y qué parte del libro se centra

  // Las pares van a la derecha del lomo y las impares, a la izquierda
  const posturaDe = (p) => ({
    hojas: Math.ceil(p / 2),
    centro: estrecha.matches || p === 0 || p === hojas.length * 2 - 1 ? (p % 2 ? 1 : -1) : 0,
  });
  const siguiente = (paso) => {
    const salto = estrecha.matches ? paso : paso * 2;
    // A doble página se mira siempre la de la izquierda; la portada va sola
    const desde = estrecha.matches ? pagina : pagina - (pagina % 2 === 0 && pagina > 0 ? 1 : 0);
    const destino = desde === 0 && paso > 0 ? 1 : Math.max(0, desde + salto);
    return destino < paginas.length ? destino : pagina;
  };

  function pintar() {
    libro.style.transform = `translateX(${postura.centro * 25}%)`;
    hojas.forEach((hoja, k) => {
      const a = gsap.utils.clamp(0, 1, postura.hojas - k);
      const altura = (hojas.length - k) * (1 - a) + k * a; // para que ninguna atraviese a otra
      hoja.style.transform = `translateZ(${altura}px) rotateY(${-180 * a}deg)`;
      hoja.style.setProperty('--sombra', (Math.sin(a * Math.PI) * 0.45).toFixed(3));
    });
  }

  function rotular() {
    const doble = !estrecha.matches && posturaDe(pagina).centro === 0;
    const izquierda = pagina % 2 ? pagina : pagina - 1;
    cuenta.textContent = doble && izquierda + 1 < paginas.length
      ? `Páginas ${izquierda + 1} y ${izquierda + 2} de ${paginas.length}`
      : `Página ${pagina + 1} de ${paginas.length}`;
    atras.disabled = siguiente(-1) === pagina;
    adelante.disabled = siguiente(1) === pagina;
  }

  function irA(p, duracion = 0.8) {
    pagina = p;
    const destino = posturaDe(p);
    gsap.killTweensOf(postura);
    if (sinMovimiento()) { Object.assign(postura, destino); pintar(); rotular(); return; }
    rotular();
    gsap.to(postura, { ...destino, duration: duracion, ease: 'power2.inOut', onUpdate: pintar });
  }

  dialogo.addEventListener('click', (e) => {
    const boton = e.target.closest('button');
    if (boton?.dataset.paso) irA(siguiente(Number(boton.dataset.paso)));
    else if (boton || e.target === dialogo) dialogo.close();
  });
  dialogo.addEventListener('keydown', (e) => {
    const paso = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (paso) { e.preventDefault(); irA(siguiente(paso)); }
  });

  // Arrastrar: la hoja sigue al dedo y al soltar termina de pasar o vuelve
  mesa.addEventListener('pointerdown', (e) => {
    if (agarre) return;
    gsap.killTweensOf(postura);
    Object.assign(postura, posturaDe(pagina));
    agarre = { id: e.pointerId, x: e.clientX, parte: 0, paso: 0 };
    mesa.setPointerCapture(e.pointerId);
  });
  mesa.addEventListener('pointermove', (e) => {
    if (e.pointerId !== agarre?.id) return;
    const dx = e.clientX - agarre.x;
    agarre.paso = dx < 0 ? 1 : -1;
    agarre.parte = Math.min(1, Math.abs(dx) / (libro.offsetWidth * (estrecha.matches ? 0.4 : 0.7)));
    const [a, b] = [posturaDe(pagina), posturaDe(siguiente(agarre.paso))];
    for (const k of ['hojas', 'centro']) postura[k] = a[k] + (b[k] - a[k]) * agarre.parte;
    pintar();
  });
  const soltar = (e) => {
    if (e.pointerId !== agarre?.id) return;
    const { parte, paso, x } = agarre;
    agarre = null;
    // Un toque sin arrastrar pasa hacia el lado que se toca
    const toque = parte < 0.02 && e.type === 'pointerup';
    const lado = x > mesa.getBoundingClientRect().left + mesa.offsetWidth / 2 ? 1 : -1;
    if (toque) irA(siguiente(lado));
    else irA(parte > 0.2 && e.type === 'pointerup' ? siguiente(paso) : pagina, 0.45);
  };
  mesa.addEventListener('pointerup', soltar);
  mesa.addEventListener('pointercancel', soltar);
  estrecha.addEventListener('change', () => { if (dialogo.open) irA(pagina, 0); });

  /** Abre el cuaderno de un disco por la portada. */
  return (disco) => {
    paginas = disco.cuaderno;
    const cara = (n, clase) => `<div class="${clase}">${paginas[n]
      ? `<img src="${esc(paginas[n])}" alt="Página ${n + 1} del cuaderno de ${esc(disco.titulo)}" draggable="false">` : ''}</div>`;
    libro.innerHTML = Array.from({ length: Math.ceil(paginas.length / 2) }, (_, k) =>
      `<div class="pagina">${cara(k * 2, 'haz')}${cara(k * 2 + 1, 'enves')}</div>`).join('');
    hojas = [...libro.children];
    // El tamaño sale de la portada, así vale para cualquier formato de cuaderno
    const portada = libro.querySelector('img');
    const medir = () => dialogo.style.setProperty('--forma', portada.naturalWidth / portada.naturalHeight);
    if (portada.complete) medir(); else portada.addEventListener('load', medir, { once: true });
    dialogo.showModal();
    irA(0, 0);
    if (!sinMovimiento()) gsap.from(mesa, { y: 90, opacity: 0, duration: 0.6, ease: 'back.out(1.3)', clearProps: 'all' });
  };
}
