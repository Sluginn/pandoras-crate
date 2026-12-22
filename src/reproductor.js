import { config } from './config.js';
import { alSonar } from './sonido.js';
import { esc } from './util.js';

// PRUEBA: música mientras se navega, con el reproductor oficial de Spotify siempre a la vista.
// No se carga nada de Spotify hasta pulsar «Poner música». Se apaga con `musica: false` en config.js.
const API = 'https://open.spotify.com/embed/iframe-api/v1';
let api = null;

const cargarApi = () => {
  api ||= new Promise((ok, mal) => {
    window.onSpotifyIframeApiReady = ok;
    const s = document.createElement('script');
    s.src = API;
    s.async = true;
    s.onerror = () => { api = null; s.remove(); mal(new Error('Spotify')); };
    document.head.append(s);
  });
  return api;
};

const barajar = (lista) => {
  const l = [...lista];
  for (let i = l.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [l[i], l[j]] = [l[j], l[i]];
  }
  return l;
};

export function crearReproductor(discos, deseos) {
  if (!config.musica) return;
  const caja = document.querySelector('#musica');
  const [abrir, panel, menu, suena, marco, titulo, aviso] = ['#abrir-musica', '.panel', 'form', '.suena', '.marco', '.ahora', '.aviso']
    .map((s) => caja.querySelector(s));
  const futuras = deseos.filter((d) => !discos.some((x) => x.id === d.id));
  const fichas = new Map([...discos, ...futuras].map((d) => [d.id, d]));
  let datos = null; // discos que están en Spotify, con sus canciones
  let mando = null;
  let cola = [];
  let puesto = 0;
  let ultima = { posicion: 0, dura: 0, pausa: true };
  let saltando = false;
  let pausadoPorOtro = false;
  let hastaPausa = 0; // Spotify tarda un poco en parar y aún manda datos de que suena
  let vez = 0; // al cerrar o cambiar, lo que estuviera a medias se descarta

  caja.hidden = false;

  async function pintarMenu() {
    if (datos) return;
    datos = (await import('./datos/spotify.json')).default;
    const grupo = (nombre, lista) => `<optgroup label="${nombre}">${lista.filter((d) => datos[d.id])
      .map((d) => `<option value="${esc(d.id)}">${esc(d.titulo)}, ${esc(d.artista)}</option>`).join('')}</optgroup>`;
    menu.elements.que.innerHTML = `<option value="">Sorpréndeme con cualquiera</option>
      ${grupo('En la caja', discos)}${grupo('Por comprar', futuras)}`;
  }

  /** Cada elemento de la cola: canción y disco del que sale. */
  const canciones = (id) => datos[id].pistas.map((uri) => ({ id, uri }));
  function crearCola() {
    const id = menu.elements.que.value;
    if (!id) return barajar(Object.keys(datos).filter((x) => fichas.has(x)).flatMap(canciones));
    return menu.elements.orden.value === 'azar' ? barajar(canciones(id)) : canciones(id);
  }

  function rotular() {
    const d = fichas.get(cola[puesto].id);
    titulo.innerHTML = `Del vinilo <a href="#${esc(d.id)}">${esc(d.titulo)}</a>`;
  }

  function poner(n) {
    puesto = (n + cola.length) % cola.length;
    saltando = true;
    ultima = { posicion: 0, dura: 0, pausa: true };
    rotular();
    mando.loadUri(cola[puesto].uri);
    mando.play();
  }

  /** Spotify no avisa de que una canción ha terminado: se deduce de la posición. */
  function alActualizar({ data }) {
    const { position, duration, isPaused } = data;
    if (pausadoPorOtro && !isPaused && performance.now() < hastaPausa) return;
    if (saltando) {
      if (isPaused || !duration || position > duration - 1500) return; // aún manda datos de la anterior
      saltando = false;
    }
    const llegaba = ultima.dura > 0 && ultima.posicion > ultima.dura - 1500;
    const acabo = (duration > 0 && position >= duration - 60) || (llegaba && isPaused && position < 1000);
    ultima = { posicion: position, dura: duration, pausa: isPaused };
    if (!isPaused) { aviso.hidden = true; alSonar.parar(); pausadoPorOtro = false; }
    if (acabo) poner(puesto + 1);
  }

  async function empezar() {
    vez += 1;
    const mia = vez;
    cola = crearCola();
    menu.hidden = true;
    suena.hidden = false;
    aviso.hidden = false;
    aviso.textContent = 'Cargando Spotify…';
    if (mando) { avisar(); poner(0); return; }
    try {
      const Spotify = await Promise.race([cargarApi(), new Promise((_, mal) => { setTimeout(mal, 12000); })]);
      if (mia !== vez) return;
      const hueco = document.createElement('div');
      marco.replaceChildren(hueco);
      puesto = 0;
      rotular();
      Spotify.createController(hueco, { uri: cola[0].uri, width: '100%', height: 80 }, (c) => {
        if (mia !== vez) { c.destroy(); return; }
        mando = c;
        c.addListener('playback_update', alActualizar);
        c.addListener('ready', () => { if (ultima.dura === 0) { avisar(); c.play(); } });
      });
    } catch {
      api = null;
      if (mia !== vez) return;
      menu.hidden = false;
      suena.hidden = true;
      menu.querySelector('.fallo').hidden = false;
    }
  }
  function avisar() {
    aviso.hidden = false;
    aviso.textContent = 'Si no empieza sola, pulsa el play de Spotify.';
  }

  function cerrar() {
    vez += 1;
    mando?.destroy();
    mando = null;
    marco.replaceChildren();
    ultima = { posicion: 0, dura: 0, pausa: true };
    pausadoPorOtro = false;
    panel.hidden = true;
    menu.hidden = false;
    suena.hidden = true;
    abrir.hidden = false;
    abrir.focus({ preventScroll: true });
  }

  // Nunca suenan a la vez un fragmento de iTunes y Spotify
  alSonar.empieza = () => {
    if (!mando || pausadoPorOtro || (ultima.pausa && !saltando)) return;
    mando.pause();
    pausadoPorOtro = true;
    hastaPausa = performance.now() + 2000;
  };
  alSonar.acaba = () => {
    if (!mando || !pausadoPorOtro) return;
    pausadoPorOtro = false;
    mando.resume();
  };

  abrir.addEventListener('click', async () => {
    abrir.hidden = true;
    panel.hidden = false;
    menu.querySelector('.fallo').hidden = true;
    await pintarMenu();
    menu.elements.que.focus({ preventScroll: true });
  });
  menu.elements.que.addEventListener('change', () => { menu.querySelector('.orden').hidden = !menu.elements.que.value; });
  menu.addEventListener('submit', (e) => { e.preventDefault(); if (datos) empezar(); });
  suena.querySelector('.siguiente').addEventListener('click', () => { if (mando) { avisar(); poner(puesto + 1); } });
  suena.querySelector('.cambiar').addEventListener('click', () => { menu.hidden = false; suena.hidden = true; });
  panel.querySelector('.quitar').addEventListener('click', cerrar);
}
