import gsap from 'gsap';
import { dondeEscuchar, enlaceCompra, esc, sinMovimiento } from './util.js';
import { funda, vinilo } from './vinilo.js';

/** Ficha de un disco. Cada una tiene su enlace (#id), ideal para compartir en TikTok. */
export function crearFicha(discos, pedir) {
  const dialogo = document.querySelector('#ficha');
  const cuerpo = document.querySelector('#ficha-cuerpo');
  let cara = 0;

  const pistasHTML = (d) => {
    const lado = d.caras[cara];
    if (!lado) return '<p class="pendiente">Estamos comprobando el tracklist de este disco.</p>';
    return `<p class="nota">Toca una canción para pedirla o escucharla.</p><ol>${lado.pistas
      .map((p, n) => `<li><details name="pista">
        <summary><span>${n + 1}. ${esc(p.titulo)}</span>${p.duracion ? `<time>${esc(p.duracion)}</time>` : ''}</summary>
        <div class="opciones">
          <button type="button" data-pedir="${n}">Pedir canción</button>
          ${dondeEscuchar(d, p.titulo)
            .map(([sitio, url]) => `<a href="${esc(url)}" target="_blank" rel="noopener">${sitio}</a>`)
            .join('')}
        </div>
      </details></li>`)
      .join('')}</ol>${lado.lado ? '' : '<p class="nota">Orden del álbum. El reparto por caras está sin confirmar.</p>'}`;
  };

  function pintar(i) {
    const d = discos[i];
    const compra = enlaceCompra(d.compra);
    cara = 0;
    cuerpo.innerHTML = `
      <div class="escena"><div class="estuche grande">${vinilo(d, i, d.caras[0]?.lado || '')}${funda(d, i)}</div></div>
      <div class="datos">
        <h2 id="ficha-titulo">${esc(d.titulo)}</h2>
        <p class="quien">${esc(d.artista)}</p>
        ${d.anio ? `<p>Edición en vinilo de ${esc(d.anio)}</p>` : ''}
        <div class="acciones">
          ${compra ? `<a class="boton${d.agotado ? ' suave' : ''}" href="${esc(compra.url)}" target="_blank" rel="noopener${compra.afiliado ? ' sponsored' : ''}">${d.agotado ? 'Agotado en' : 'Comprar en'} ${esc(compra.tienda)}</a>` : ''}
          ${d.discogs ? `<a class="boton suave" href="${esc(d.discogs)}" target="_blank" rel="noopener">Ver en Discogs</a>` : ''}
          <button class="boton suave" type="button" id="copiar">Copiar enlace</button>
        </div>
        ${compra ? `<p class="nota">${d.notaCompra ? `${esc(d.notaCompra)} ` : ''}${compra.afiliado
          ? 'Enlace de afiliado: si compras, gano una pequeña comisión y a ti te cuesta lo mismo.'
          : 'Enlace a una tienda externa. No gano nada si compras.'}</p>` : ''}
        ${d.caras.length > 1 ? `<div class="caras" role="group" aria-label="Cara del disco">${d.caras
          .map((c, n) => `<button type="button" data-cara="${n}" aria-pressed="${n === 0}">Cara ${esc(c.lado)}</button>`)
          .join('')}</div>` : ''}
        <div id="pistas">${pistasHTML(d)}</div>
      </div>`;

    cuerpo.querySelector('.caras')?.addEventListener('click', (e) => {
      const n = Number(e.target.dataset.cara);
      if (e.target.dataset.cara && n !== cara) darLaVuelta(d, n);
    });
    cuerpo.querySelector('#pistas').addEventListener('click', (e) => {
      const n = e.target.dataset.pedir;
      if (n === undefined) return;
      dialogo.close();
      pedir(d.caras[cara].pistas[n].titulo, d.artista);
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
    cara = n;
    cuerpo.querySelectorAll('.caras button').forEach((b, k) => b.setAttribute('aria-pressed', k === n));
    cuerpo.querySelector('#pistas').innerHTML = pistasHTML(d);
    const disco = cuerpo.querySelector('.disco');
    const letra = disco.querySelector('.cara');
    if (sinMovimiento()) { letra.textContent = d.caras[n].lado; return; }
    gsap.timeline()
      .to(disco, { rotateY: 90, duration: 0.25, ease: 'power2.in' })
      .add(() => { letra.textContent = d.caras[n].lado; })
      .set(disco, { rotateY: -90 })
      .to(disco, { rotateY: 0, duration: 0.35, ease: 'power2.out' });
  }

  function animarEntrada() {
    if (sinMovimiento()) return;
    gsap.timeline()
      .from('.escena .funda', { y: 90, rotate: -5, opacity: 0, duration: 0.6, ease: 'back.out(1.4)' })
      .from('.escena .disco', { left: '0%', duration: 0.9, ease: 'power3.out' }, 0.35)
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
    if (discos.some((d) => `#${d.id}` === location.hash)) history.replaceState(null, '', '#');
  });
  dialogo.addEventListener('click', (e) => {
    if (e.target === dialogo || e.target.closest('#cerrar')) dialogo.close();
  });
  addEventListener('hashchange', segunHash);
  segunHash();

  return (i) => { location.hash = discos[i].id; };
}
