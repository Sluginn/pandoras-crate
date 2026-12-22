import gsap from 'gsap';
import { crearCuaderno } from './cuaderno.js';
import { estado, opciones } from './canciones.js';
import { enlaceCompra, esc, sinMovimiento } from './util.js';
import { girable } from './girar.js';
import { crearLupa } from './lupa.js';
import { conAfiliados, disponibilidad } from './deseos.js';
import { botonLike, claveDisco, claveFutura } from './likes.js';
import { callar, sumarFragmentos } from './sonido.js';
import { vinilo3d } from './vinilo.js';

/** Ficha de un disco. Cada una tiene su enlace (#id), ideal para compartir en TikTok. */
export function crearFicha(discos, deseos, pedir) {
  // Las próximas compras tienen la misma ficha. Cuando una pasa a vinilos.json, su enlace no cambia.
  const futuras = deseos.filter((d) => !discos.some((x) => x.id === d.id));
  const todos = [...discos, ...futuras.map((d) => ({ ...d, futura: true, caras: [{ lado: '', pistas: [] }] }))];
  let desdeLista = false;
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
    return `<p class="nota">${d.futura ? 'Toca una canción para escucharla.' : 'Toca una canción para pedirla o escucharla.'}</p><ol>${lado.pistas
      .map((p, n) => `<li><details name="pista">
        <summary><span>${n + 1}. ${esc(p.titulo)}${p.artista ? ` <small>${esc(p.artista)}</small>` : ''}${estado(d, p.titulo).video ? ' <em>En TikTok</em>' : ''}</span>${p.duracion ? `<time>${esc(p.duracion)}</time>` : ''}</summary>
        <div class="opciones">
          ${opciones(d, p.titulo, p.artista)}
        </div>
      </details></li>`)
      .join('')}</ol>${lado.lado ? '' : d.futura ? '<p class="nota">Canciones y orden del álbum digital. El vinilo puede cambiar alguna.</p>' : '<p class="nota">Orden del álbum. El reparto por caras está sin confirmar.</p>'}`;
  };

  const selectorCaras = (d) => (d.caras.length > 1 ? `<div class="caras" role="group" aria-label="Cara del disco">${d.caras
    .map((c, n) => `<button type="button" data-cara="${n}" aria-pressed="${n === 0}">Cara ${esc(c.lado)}</button>`)
    .join('')}</div>` : '');

  const datosFutura = (d) => `
        <h2 id="ficha-titulo">${esc(d.titulo)}</h2>
        <p class="quien">${esc(d.artista)}</p>
        <p>${d.anio ? `Álbum de ${esc(d.anio)}. ` : ''}Todavía no está en la caja, pero lo quiero.</p>
        <div class="disponible">${disponibilidad(d)}</div>
        <div class="acciones">
          <button class="boton suave" type="button" id="copiar">Copiar enlace</button>
          ${botonLike(claveFutura(d), d.titulo)}
        </div>
        ${conAfiliados(d) ? '<p class="nota">El enlace a Amazon es de afiliado: si compras, gano una pequeña comisión y a ti te cuesta lo mismo.</p>' : ''}
        ${selectorCaras(d)}
        <div id="pistas">${pistasHTML(d)}</div>`;

  function pintar(i) {
    const d = todos[i];
    const compra = enlaceCompra(d.compra);
    cara = 0;
    cuerpo.innerHTML = `
      <div class="escena"><div class="soporte">
        <div class="estuche grande" tabindex="0" role="group" aria-label="Vinilo en 3D. Usa las flechas para girarlo.">${vinilo3d(d, d.futura ? deseos.findIndex((x) => x.id === d.id) + 2 : i)}</div>
        <div class="mandos3d">
          <button type="button" class="voltear">Ver por detrás</button>
          ${d.interior ? '<button type="button" class="abrir">Abrir la funda</button>' : ''}
          <button type="button" class="ampliar">Ampliar</button>
          ${d.cuaderno?.length ? '<button type="button" class="hojear">Hojear el cuaderno</button>' : ''}
        </div>
        <p>Arrástralo para girarlo y tócalo para ampliarlo</p>
      </div></div>
      <div class="datos">${d.futura ? datosFutura(d) : `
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
        ${selectorCaras(d)}
        <div id="pistas">${pistasHTML(d)}</div>`}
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

  /** Las canciones de las próximas compras se descargan al abrir la primera. */
  async function completar(d) {
    if (!d.futura || d.caras[0]?.pistas.length) return;
    const { default: datos } = await import('./datos/canciones-deseos.json');
    const suyo = datos[d.id];
    if (!suyo) { d.caras = []; return; }
    d.anio = suyo.anio;
    d.caras = suyo.caras;
    sumarFragmentos(d.id, Object.fromEntries(suyo.caras.flatMap((c) => c.pistas).filter((p) => p.audio).map((p) => [p.titulo, p])));
  }

  async function segunHash(e) {
    const pedido = location.hash;
    const i = todos.findIndex((d) => `#${d.id}` === pedido);
    if (i < 0) { if (dialogo.open) dialogo.close(); return; }
    desdeLista = Boolean(e?.oldURL?.endsWith('#deseos'));
    try { await completar(todos[i]); } catch { /* sin conexión: la ficha sale sin canciones */ }
    if (location.hash !== pedido) return;
    pintar(i);
    if (!dialogo.open) dialogo.showModal();
    dialogo.scrollTop = 0;
    animarEntrada();
  }

  dialogo.addEventListener('close', () => {
    callar();
    if (!todos.some((d) => `#${d.id}` === location.hash)) return;
    if (desdeLista) location.hash = 'deseos'; // vuelve a la lista de la que venía
    else history.replaceState(null, '', '#');
  });
  dialogo.addEventListener('click', (e) => {
    if (e.target === dialogo || e.target.closest('#cerrar')) dialogo.close();
  });
  addEventListener('hashchange', segunHash);
  segunHash();

  return (i) => { location.hash = discos[i].id; };
}
