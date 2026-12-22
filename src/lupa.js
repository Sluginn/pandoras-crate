import { esc } from './util.js';

const MAXIMO = 6;
const NOMBRES = { portada: 'Portada', trasera: 'Contraportada', interior: 'Interior' };

/** Foto a pantalla completa: zoom con la rueda, con dos dedos, con doble toque o con los botones. */
export function crearLupa() {
  const dialogo = document.querySelector('#lupa');
  const lente = dialogo.querySelector('.lente');
  const lienzo = lente.firstElementChild;
  const cuenta = dialogo.querySelector('.cuenta');
  const dedos = new Map();
  let zoom = 1;
  let x = 0;
  let y = 0;
  let ultimoToque = { t: 0 };
  let camino = 0;

  function pintar() {
    // La foto no se puede arrastrar más allá de sus bordes
    x = Math.min(0, Math.max(lente.clientWidth * (1 - zoom), x));
    y = Math.min(0, Math.max(lente.clientHeight * (1 - zoom), y));
    lienzo.style.transform = `translate(${x}px, ${y}px) scale(${zoom})`;
    lente.classList.toggle('cerca', zoom > 1);
    cuenta.textContent = `Zoom ${Math.round(zoom * 100)} %`;
  }

  /** Cambia el zoom dejando quieto el punto (cx, cy) de la pantalla. */
  function acercar(factor, cx, cy) {
    const caja = lente.getBoundingClientRect();
    const [px, py] = [(cx ?? caja.left + caja.width / 2) - caja.left, (cy ?? caja.top + caja.height / 2) - caja.top];
    const nuevo = Math.min(MAXIMO, Math.max(1, zoom * factor));
    x = px - ((px - x) * nuevo) / zoom;
    y = py - ((py - y) * nuevo) / zoom;
    zoom = nuevo;
    pintar();
  }

  const pinza = () => {
    const [a, b] = [...dedos.values()];
    return { d: Math.hypot(a.x - b.x, a.y - b.y), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  };

  lente.addEventListener('wheel', (e) => {
    e.preventDefault();
    acercar(Math.exp(-e.deltaY * (e.deltaMode ? 0.05 : 0.0018)), e.clientX, e.clientY);
  }, { passive: false });
  lente.addEventListener('pointerdown', (e) => {
    lente.setPointerCapture(e.pointerId);
    if (!dedos.size) camino = 0;
    dedos.set(e.pointerId, { x: e.clientX, y: e.clientY });
  });
  lente.addEventListener('pointermove', (e) => {
    const dedo = dedos.get(e.pointerId);
    if (!dedo) return;
    const antes = dedos.size === 2 ? pinza() : null;
    const [dx, dy] = [e.clientX - dedo.x, e.clientY - dedo.y];
    camino += Math.hypot(dx, dy);
    dedos.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (antes) {
      const ahora = pinza();
      x += ahora.x - antes.x;
      y += ahora.y - antes.y;
      acercar(ahora.d / Math.max(1, antes.d), ahora.x, ahora.y);
    } else if (dedos.size === 1) {
      x += dx;
      y += dy;
      pintar();
    }
  });
  const soltar = (e) => {
    const solo = dedos.size === 1;
    dedos.delete(e.pointerId);
    if (e.type !== 'pointerup' || !solo || camino > 8) return;
    // Doble toque: acerca a ese punto o vuelve al principio
    const cerca = Math.hypot(e.clientX - ultimoToque.x, e.clientY - ultimoToque.y) < 40;
    if (e.timeStamp - ultimoToque.t < 350 && cerca) {
      acercar(zoom > 1 ? 1 / zoom : 2.5, e.clientX, e.clientY);
      ultimoToque = { t: 0 };
    } else ultimoToque = { t: e.timeStamp, x: e.clientX, y: e.clientY };
  };
  lente.addEventListener('pointerup', soltar);
  lente.addEventListener('pointercancel', soltar);

  dialogo.addEventListener('click', (e) => {
    const boton = e.target.closest('button');
    if (boton?.dataset.zoom) acercar(Number(boton.dataset.zoom));
    else if (boton) dialogo.close();
  });
  dialogo.addEventListener('keydown', (e) => {
    const paso = { ArrowLeft: [80, 0], ArrowRight: [-80, 0], ArrowUp: [0, 80], ArrowDown: [0, -80] }[e.key];
    if (e.key === '+') acercar(1.6);
    else if (e.key === '-') acercar(0.625);
    else if (paso) { x += paso[0]; y += paso[1]; pintar(); } else return;
    e.preventDefault();
  });
  dialogo.addEventListener('close', () => { lienzo.innerHTML = ''; dedos.clear(); });
  addEventListener('resize', () => { if (dialogo.open) pintar(); });

  /** vista: 'portada', 'trasera' o 'interior'. Si esa foto no existe, se amplía la portada. */
  return (disco, vista) => {
    const cual = disco[vista] ? vista : 'portada';
    const foto = disco[cual];
    if (!foto || dialogo.open) return;
    lienzo.innerHTML = `<img src="${esc(foto)}" alt="${NOMBRES[cual]} de ${esc(disco.titulo)}" draggable="false">`;
    if (cual !== 'portada' && !(cual === 'interior' && disco.interiorPlateado)) {
      // La versión grande se pone encima cuando termina de cargar
      const fina = new Image();
      fina.className = 'fina';
      fina.alt = '';
      fina.draggable = false;
      fina.onload = () => fina.classList.add('lista-ya');
      fina.onerror = () => fina.remove();
      fina.src = foto.replace(/\.jpg$/, '-grande.jpg');
      lienzo.append(fina);
    }
    zoom = 1;
    [x, y] = [0, 0];
    dialogo.showModal();
    pintar();
  };
}
