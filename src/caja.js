import gsap from 'gsap';
import { esc, sinMovimiento } from './util.js';
import { funda } from './vinilo.js';

/** La caja: una pila circular de fundas que se pasan como en una tienda de discos. */
export function crearCaja(discos, abrirFicha) {
  const total = discos.length;
  const lista = document.querySelector('#pila');
  const rotulo = document.querySelector('#actual');
  const estado = { pos: 0 }; // puede ser decimal mientras se mueve
  let mostrado = -1;
  let animacion = null;

  lista.innerHTML = discos
    .map((d, i) => `<div class="ficha3d" data-i="${i}">${funda(d, i)}</div>`)
    .join('');
  const fichas = [...lista.children];

  const vuelta = (n) => ((n % total) + total) % total;

  function pintar() {
    const lado = lista.clientWidth;
    fichas.forEach((ficha, i) => {
      const fondo = vuelta(i - estado.pos); // 0 = delante del todo
      const caida = fondo > total - 1 ? total - fondo : 0; // 0..1 cuando cae hacia ti
      const d = caida ? 0 : fondo;
      const alza = Math.max(0, 1 - d) * 0.1;
      const y = -(d * 0.075 + alza) * lado + caida * lado * 0.2;
      ficha.style.transform =
        `perspective(${lado * 3.6}px) translate3d(0,${y}px,${-d * lado * 0.11}px) rotateX(${-caida * 84}deg)`;
      ficha.style.opacity = caida ? Math.min(1, (1 - caida) * 4) : Math.min(1, (total - 1 - d) * 3 + 0.001);
      ficha.style.zIndex = caida ? total + 1 : Math.round(total - d);
      ficha.style.setProperty('--sombra', Math.min(0.62, d * 0.07));
    });
    const i = vuelta(Math.round(estado.pos));
    if (i !== mostrado) {
      mostrado = i;
      rotulo.innerHTML = `<b>${esc(discos[i].titulo)}</b><span>${esc(discos[i].artista)}</span>`;
    }
  }

  function irA(destino, opciones = {}) {
    animacion?.kill();
    if (sinMovimiento()) {
      estado.pos = destino;
      pintar();
      opciones.onComplete?.();
      return;
    }
    animacion = gsap.to(estado, {
      pos: destino, duration: 0.55, ease: 'power3.out', onUpdate: pintar, ...opciones,
    });
  }

  const mover = (paso) => irA(Math.round(estado.pos) + paso);
  const abrirActual = () => abrirFicha(vuelta(Math.round(estado.pos)));

  /** Dos vueltas largas a la caja, frenando, hasta un disco distinto del actual. */
  function alAzar() {
    const base = Math.round(estado.pos);
    const salto = 1 + Math.floor(Math.random() * (total - 1));
    irA(base + total * 2 + salto, { duration: 2.8, ease: 'power4.out', onComplete: abrirActual });
  }

  // Arrastrar con ratón o dedo. Un toque sin arrastre abre el disco.
  let inicio = null;
  lista.addEventListener('pointerdown', (e) => {
    animacion?.kill();
    inicio = { x: e.clientX, pos: estado.pos, movido: false };
    lista.setPointerCapture(e.pointerId);
  });
  lista.addEventListener('pointermove', (e) => {
    if (!inicio) return;
    const dx = e.clientX - inicio.x;
    if (Math.abs(dx) > 6) inicio.movido = true;
    if (!inicio.movido) return;
    estado.pos = inicio.pos - dx / (lista.clientWidth * 0.28);
    pintar();
  });
  const soltar = (e) => {
    if (!inicio) return;
    const { movido } = inicio;
    inicio = null;
    if (movido || e.type === 'pointercancel') irA(Math.round(estado.pos));
    else abrirActual();
  };
  lista.addEventListener('pointerup', soltar);
  lista.addEventListener('pointercancel', soltar);
  lista.addEventListener('keydown', (e) => {
    const accion = {
      ArrowRight: () => mover(1), ArrowLeft: () => mover(-1),
      Enter: abrirActual, ' ': abrirActual,
    }[e.key];
    if (accion) { e.preventDefault(); accion(); }
  });

  document.querySelector('#siguiente').addEventListener('click', () => mover(1));
  document.querySelector('#anterior').addEventListener('click', () => mover(-1));
  document.querySelector('#azar').addEventListener('click', alAzar);
  document.querySelector('#sacar').addEventListener('click', abrirActual);
  new ResizeObserver(pintar).observe(lista);
  pintar();

  // Al llegar a ella, la tapa se levanta y los discos asoman.
  if (!sinMovimiento()) {
    const entrada = gsap.timeline({ paused: true })
      .from('.portada .tapa', { rotateX: 0, y: '118%', duration: 1.3, ease: 'power3.inOut' }, 0)
      .from('.portada .luz', { opacity: 0, scaleY: 0.3, duration: 1.2, ease: 'power2.out' }, 0.45)
      .from('#pila', { y: '32%', duration: 1.1, ease: 'back.out(1.3)' }, 0.6);
    new IntersectionObserver(([e], vigia) => {
      if (!e.isIntersecting) return;
      vigia.disconnect();
      entrada.play();
    }, { threshold: 0.35 }).observe(document.querySelector('.portada .mueble'));
  }
}
