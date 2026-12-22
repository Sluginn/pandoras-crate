import gsap from 'gsap';
import { estado, opciones } from './canciones.js';
import { config } from './config.js';
import { callarEfectos, prepararEfectos, sonarCofre } from './efectos.js';
import { callar, preparar, sonar } from './sonido.js';
import { esc, sinMovimiento } from './util.js';
import { funda, vinilo } from './vinilo.js';

const RELLENO = /interludio|skit|^intro$/i; // cortes que no son canciones

/** Caja de Pandora: se abre la caja y sale una canción cualquiera de la colección. */
export function crearPandora(discos, pedir) {
  const dialogo = document.querySelector('#pandora');
  const hueco = dialogo.querySelector('.sorpresa');
  const titulo = dialogo.querySelector('h2');
  const quien = dialogo.querySelector('.quien');
  const acciones = dialogo.querySelector('.final');
  const voz = dialogo.querySelector('.voz');
  const canciones = discos.flatMap((disco, i) => disco.caras
    .flatMap((c) => c.pistas)
    .filter((p) => !RELLENO.test(p.titulo))
    .map((p) => ({ disco, i, titulo: p.titulo })));
  const inicio = document.querySelector('#misterio');
  const [sitioInicio, sitioDialogo] = [inicio, dialogo].map((s) => s.querySelector('.cofre3d'));

  // El cofre en 3D llega aparte. Sin WebGL, o si falla, queda la caja plana.
  const modo = new URLSearchParams(location.search).get('cofre') || config.cofre;
  const ponerPlano = () => { document.documentElement.classList.add('cofre-plano'); };
  let cofre = null;
  const llegada = (modo === '3d' ? import('./cofre.js').then((m) => m.crearCofre()) : Promise.reject(new Error('plano')))
    .then((c) => {
      cofre = c;
      if (!dialogo.open) c.montar(sitioInicio);
      sitioInicio.classList.add('listo');
      return c;
    })
    .catch(() => { ponerPlano(); return null; });
  const pasa = (ms) => new Promise((ok) => { setTimeout(ok, ms, null); });

  let bolsa = [];
  let linea = null;
  let turno = 0;
  let elegida = null;

  /** El sonido se puede quitar, y el navegador lo recuerda. */
  const silencio = dialogo.querySelector('#silencio');
  let sinSonido = false;
  try { sinSonido = localStorage.getItem('silencio') === '1'; } catch { /* modo privado */ }
  const mudo = () => sinSonido;
  const rotularSonido = () => { silencio.textContent = sinSonido ? 'Poner sonido' : 'Quitar sonido'; };
  function cambiarSonido() {
    sinSonido = !sinSonido;
    try { localStorage.setItem('silencio', sinSonido ? '1' : '0'); } catch { /* modo privado */ }
    rotularSonido();
    if (sinSonido) { callar(); callarEfectos(); } else sonar(elegida.disco, elegida.titulo);
  }
  rotularSonido();

  /** Saca de una bolsa barajada: no repite hasta que han salido todas. */
  function sacar() {
    if (!bolsa.length) {
      const libres = canciones.filter((c) => !estado(c.disco, c.titulo).espera);
      bolsa = gsap.utils.shuffle([...(libres.length ? libres : canciones)]);
    }
    return bolsa.pop();
  }

  function revelar() {
    const { disco, titulo: nombre } = elegida;
    titulo.textContent = nombre;
    titulo.classList.remove('rueda');
    quien.innerHTML = `${esc(disco.artista)}<br>${esc(disco.titulo)}`;
    acciones.querySelector('.opciones').innerHTML = opciones(disco, nombre);
    if (!mudo()) sonar(disco, nombre);
    voz.textContent = `Ha salido ${nombre}, de ${disco.artista}`;
  }

  /** Títulos que pasan deprisa mientras se abre. */
  function ruleta(dura) {
    titulo.classList.add('rueda');
    const rueda = { n: 0 };
    let visto = -1;
    return gsap.to(rueda, {
      n: dura * 12.5,
      duration: dura,
      ease: 'power2.out',
      onUpdate: () => {
        const n = Math.floor(rueda.n);
        if (n === visto) return;
        visto = n;
        titulo.textContent = gsap.utils.random(canciones).titulo;
      },
    });
  }

  async function abrir() {
    turno += 1;
    const mio = turno;
    linea?.kill();
    callar();
    elegida = sacar();
    callarEfectos();
    if (!mudo()) { preparar(elegida.disco, elegida.titulo); prepararEfectos(); }
    quien.innerHTML = '&nbsp;<br>&nbsp;';
    voz.textContent = '';
    if (!dialogo.open) dialogo.showModal();
    dialogo.scrollTop = 0;

    if (!cofre && !document.documentElement.classList.contains('cofre-plano')) {
      titulo.textContent = 'A ver qué sale…';
      gsap.set(acciones, { autoAlpha: 0 });
      const llego = await Promise.race([llegada, pasa(12000)]);
      if (mio !== turno || !dialogo.open) return;
      if (!llego) ponerPlano();
    }
    if (document.documentElement.classList.contains('cofre-plano')) abrirPlano();
    else abrirCofre();
  }

  function abrirCofre() {
    cofre.montar(sitioDialogo, true);
    sitioDialogo.classList.add('listo');
    const { linea: cofreAbre, revela } = cofre.abrir(elegida.disco);
    if (!cofreAbre) { gsap.set(acciones, { autoAlpha: 1 }); revelar(); return; }
    if (!mudo()) sonarCofre(revela - 2.5);
    linea = gsap.timeline()
      .set(acciones, { autoAlpha: 0 })
      .add(cofreAbre, 0)
      .add(ruleta(revela), 0)
      .add(revelar, revela)
      .fromTo(titulo, { scale: 1.25 }, { scale: 1, duration: 0.5, ease: 'back.out(2)', immediateRender: false }, revela)
      .to(acciones, { autoAlpha: 1, duration: 0.4 }, revela + 0.5);
  }

  function abrirPlano() {
    hueco.innerHTML = vinilo(elegida.disco, elegida.i) + funda(elegida.disco, elegida.i);
    const [tapa, luz, mueble, fondo] = ['.tapa', '.luz', '.mueble', '.hueco'].map((s) => dialogo.querySelector(s));
    const disco = hueco.querySelector('.disco');
    if (sinMovimiento()) { gsap.set(disco, { yPercent: -38 }); revelar(); return; }

    gsap.set(mueble, { rotate: 0, x: 0 });
    if (!mudo()) sonarCofre();
    linea = gsap.timeline()
      .set(acciones, { autoAlpha: 0 })
      .set(luz, { opacity: 0, scaleY: 0.2 })
      .set(tapa, { rotateX: 0, y: '118%' })
      .set(hueco, { y: '95%', autoAlpha: 0 })
      .set(fondo, { autoAlpha: 0 })
      .add(ruleta(2.7), 0)
      .to(mueble, { rotate: 1.6, x: 5, duration: 0.07, repeat: 13, yoyo: true, ease: 'sine.inOut' }, 0.1)
      .to(mueble, { rotate: 0, x: 0, duration: 0.1 }, 1.1)
      .to(tapa, { rotateX: -28, y: 0, duration: 0.6, ease: 'back.out(1.6)' }, 1.2)
      .set([hueco, fondo], { autoAlpha: 1 }, 1.3)
      .to(luz, { opacity: 0.9, scaleY: 1, duration: 0.7, ease: 'power2.out' }, 1.3)
      .add(revelar, 2.75)
      .fromTo(titulo, { scale: 1.25 }, { scale: 1, duration: 0.5, ease: 'back.out(2)', immediateRender: false }, 2.75)
      .to(hueco, { y: 0, duration: 0.8, ease: 'back.out(1.5)' }, 2.6)
      .to(disco, { yPercent: -38, duration: 0.7, ease: 'power3.out' }, 3.1)
      .to(acciones, { autoAlpha: 1, duration: 0.4 }, 3.3);
  }

  dialogo.addEventListener('click', (e) => {
    const boton = e.target.closest('button');
    if (!boton || boton.dataset.sonar !== undefined || boton.dataset.like) return;
    if (boton.id === 'silencio') { cambiarSonido(); return; }
    if (boton.id === 'otra') { abrir(); return; }
    dialogo.close();
    if (boton.id === 'ver-disco') location.hash = elegida.disco.id;
    if (boton.dataset.pedir) pedir(boton.dataset.pedir, elegida.disco.artista);
  });
  dialogo.addEventListener('close', () => {
    turno += 1;
    linea?.kill();
    callar();
    callarEfectos();
    if (cofre) { cofre.cerrar(); cofre.montar(sitioInicio); }
  });
  document.querySelector('#abrir-pandora').addEventListener('click', abrir);
  inicio.querySelectorAll('.cofre, .cofre3d').forEach((c) => c.addEventListener('click', abrir));
  // Al acercarse, la tapa se entreabre
  [sitioInicio, document.querySelector('#abrir-pandora')].forEach((zona) => {
    ['pointerenter', 'focus'].forEach((e) => zona.addEventListener(e, (ev) => { if (ev.pointerType !== 'touch') cofre?.ganas(true); }));
    ['pointerleave', 'blur'].forEach((e) => zona.addEventListener(e, () => cofre?.ganas(false)));
  });
}
