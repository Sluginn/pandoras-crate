import gsap from 'gsap';
import { crearCuaderno } from './cuaderno.js';
import { estado, opciones } from './canciones.js';
import { enlaceCompra, esc, sinMovimiento } from './util.js';
import { girable } from './girar.js';
import { crearLupa } from './lupa.js';
import { botonLike, claveDisco } from './likes.js';
import { callar } from './sonido.js';
import { vinilo3d } from './vinilo.js';

/** Ficha de un disco. Cada una tiene su enlace (#id), ideal para compartir en TikTok. */
export function crearFicha(discos, pedir) {
  const dialogo = document.querySelector('#ficha');
  const cuerpo = document.querySelector('#ficha-cuerpo');
  const abrirCuaderno = crearCuaderno();
  const abrirLupa = crearLupa();
  let cara = 0;
  let giro = null;

  /** "1 disco, 2 caras". Vacío si aún no se sabe cuántas caras tiene. */
  const formato = (d) => {
    const caras = d.numCaras || (d.caras[0]?.lado ? d.caras.length : 0);
    if (!caras) return '';
    const total = Math.ceil(caras / 2);
    return `${total} ${total === 1 ? 'disco' : 'discos'}, ${caras} caras`;
  };

  const pistasHTML = (d) => {
    const lado = d.caras[cara];
    if (!lado) return '<p class="pendiente">Estamos comprobando el tracklist de este disco.</p>';
    return `<p class="nota">Toca una canción para pedirla o escucharla.</p><ol>${lado.pistas
      .map((p, n) => `<li><details name="pista">
        <summary><span>${n + 1}. ${esc(p.titulo)}${estado(d, p.titulo).video ? ' <em>En TikTok</em>' : ''}</span>${p.duracion ? `<time>${esc(p.duracion)}</time>` : ''}</summary>
        <div class="opciones">
          ${opciones(d, p.titulo)}
        </div>
      </details></li>`)
      .join('')}</ol>${lado.lado ? '' : '<p class="nota">Orden del álbum. El reparto por caras está sin confirmar.</p>'}`;
  };

  function pintar(i) {
    const d = discos[i];
    const compra = enlaceCompra(d.compra);
    cara = 0;
    cuerpo.innerHTML = `
      <div class="escena"><div class="soporte">
        <div class="estuche grande" tabindex="0" role="group" aria-label="Vinilo en 3D. Usa las flechas para girarlo.">${vinilo3d(d, i)}</div>
        <div class="mandos3d">
          <button type="button" class="voltear">Ver por detrás</button>
          ${d.interior ? '<button type="button" class="abrir">Abrir la funda</button>' : ''}
          <button type="button" class="ampliar">Ampliar</button>
          ${d.cuaderno?.length ? '<button type="button" class="hojear">Hojear el cuaderno</button>' : ''}
        </div>
        <p>Arrástralo para girarlo y tócalo para ampliarlo</p>
      </div></div>
      <div class="datos">
        <h2 id="ficha-titulo">${esc(d.titulo)}</h2>
        <p class="quien">${esc(d.artista)}</p>
        ${d.anio ? `<p>Edición en vinilo de ${esc(d.anio)}${formato(d) && `<br>${formato(d)}`}</p>` : ''}
        <div class="acciones">
          ${compra ? `<a class="boton${d.agotado ? ' suave' : ''}" href="${esc(compra.url)}" target="_blank" rel="noopener${compra.afiliado ? ' sponsored' : ''}">${d.agotado ? 'Agotado en' : 'Comprar en'} ${esc(compra.tienda)}</a>` : ''}
          ${d.discogs ? `<a class="boton suave" href="${esc(d.discogs)}" target="_blank" rel="noopener">Ver en Discogs</a>` : ''}
          <button class="boton suave" type="button" id="copiar">Copiar enlace</button>
          ${botonLike(claveDisco(d), d.titulo)}
        </div>
        ${compra ? `<p class="nota">${d.notaCompra ? `${esc(d.notaCompra)} ` : ''}${compra.afiliado
          ? 'Enlace de afiliado: si compras, gano una pequeña comisión y a ti te cuesta lo mismo.'
          : 'Enlace a una tienda externa. No gano nada si compras.'}</p>` : ''}
        ${d.caras.length > 1 ? `<div class="caras" role="group" aria-label="Cara del disco">${d.caras
          .map((c, n) => `<button type="button" data-cara="${n}" aria-pressed="${n === 0}">Cara ${esc(c.lado)}</button>`)
          .join('')}</div>` : ''}
        <div id="pistas">${pistasHTML(d)}</div>
      </div>`;

    giro = girable(cuerpo.querySelector('.soporte'), (vista) => abrirLupa(d, vista));
    cuerpo.querySelector('.hojear')?.addEventListener('click', () => abrirCuaderno(d));
    cuerpo.querySelector('.caras')?.addEventListener('click', (e) => {
      const n = Number(e.target.dataset.cara);
      if (e.target.dataset.cara && n !== cara) darLaVuelta(d, n);
    });
    cuerpo.querySelector('#pistas').addEventListener('click', (e) => {
      const { pedir: titulo } = e.target.dataset;
      if (!titulo) return;
      dialogo.close();
      pedir(titulo, d.artista);
    });
    cuerpo.querySelector('#copiar').addEventListener('click', async (e) => {
      const boton = e.currentTarget;
      try {
        await navigator.clipboard.writeText(`${location.href.split('#')[0]}#${d.id}`);
        boton.textContent = 'Enlace copiado';
      } catch {
        boton.textContent = 'No se pudo copiar';
      }
      setTimeout(() => { boton.textContent = 'Copiar enlace'; }, 2000);
    });
  }

  function darLaVuelta(d, n) {
    callar();
    cara = n;
    cuerpo.querySelectorAll('.caras button').forEach((b, k) => b.setAttribute('aria-pressed', k === n));
    cuerpo.querySelector('#pistas').innerHTML = pistasHTML(d);
    const disco = cuerpo.querySelector('.disco3d');
    const letras = disco.querySelectorAll('.cara');
    const rotular = () => {
      letras[0].textContent = d.caras[n].lado;
      letras[1].textContent = d.caras[n % 2 ? n - 1 : n + 1]?.lado || '';
    };
    // Con la funda abierta el disco está dentro: se cierra y ya sale por la otra cara
    if (giro.cerrar() || sinMovimiento()) { rotular(); return; }
    // Sale del todo antes de voltearse: si no, atravesaría la funda
    gsap.timeline()
      .to(disco, { xPercent: 56, duration: 0.3, ease: 'power2.out' })
      .to(disco, { rotateY: 90, duration: 0.2, ease: 'power2.in' })
      .add(rotular)
      .set(disco, { rotateY: -90 })
      .to(disco, { rotateY: 0, duration: 0.3, ease: 'power2.out' })
      .to(disco, { xPercent: 0, duration: 0.35, ease: 'power2.inOut' });
  }

  function animarEntrada() {
    if (sinMovimiento()) return;
    giro.entrar();
    gsap.timeline()
      .from('.soporte', { y: 70, opacity: 0, duration: 0.5, ease: 'back.out(1.4)' })
      .from('.disco3d', { xPercent: -48, duration: 0.9, ease: 'power3.out' }, 0.35)
      .from('.datos > *', { y: 16, opacity: 0, duration: 0.4, stagger: 0.05, clearProps: 'all' }, 0.25);
  }

  function segunHash() {
    const i = discos.findIndex((d) => `#${d.id}` === location.hash);
    if (i < 0) { if (dialogo.open) dialogo.close(); return; }
    pintar(i);
    if (!dialogo.open) dialogo.showModal();
    dialogo.scrollTop = 0;
    animarEntrada();
  }

  dialogo.addEventListener('close', () => {
    callar();
    if (discos.some((d) => `#${d.id}` === location.hash)) history.replaceState(null, '', '#');
  });
  dialogo.addEventListener('click', (e) => {
    if (e.target === dialogo || e.target.closest('#cerrar')) dialogo.close();
  });
  addEventListener('hashchange', segunHash);
  segunHash();

  return (i) => { location.hash = discos[i].id; };
}
