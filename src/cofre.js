// Cofre en 3D de la Caja de Pandora. Se carga aparte para que la web no espere por él.
import gsap from 'gsap';
import {
  AdditiveBlending, ACESFilmicToneMapping, BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, CircleGeometry,
  Color, CylinderGeometry, DirectionalLight, ExtrudeGeometry, Group, MathUtils, Mesh, MeshBasicMaterial, MeshStandardMaterial,
  PCFShadowMap, PMREMGenerator, PerspectiveCamera, PlaneGeometry, PointLight, Points, PointsMaterial, RepeatWrapping,
  Scene, ShadowMaterial, Shape, SphereGeometry, SRGBColorSpace, Path, TextureLoader, TorusGeometry, WebGLRenderer,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { sinMovimiento } from './util.js';

const [W, H, D] = [2.5, 1.2, 1.65]; // ancho, alto y fondo del cuerpo
const FALDON = 0.17; // parte recta de la tapa, antes de curvarse
const CURVA = 0.56; // altura de la curva
const FUNDA = 1.5;
const LIMA = '#d9f24b';
const GIRO = -0.5; // de frente se ve también el costado derecho
const ABIERTA = 1.95;

// Lo que tiene que caber en pantalla: altura del centro, alto y ancho
const ENCUADRES = {
  inicio: { y: 0.98, alto: 3, ancho: 3.55 },
  abierto: { y: 1.95, alto: 4.7, ancho: 3.7 },
};

/* ---------- Materiales pintados en un lienzo ---------- */

/** Azar con semilla: el cofre sale siempre igual. */
function crearAzar(semilla) {
  let s = semilla;
  return () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
}

function lienzo(ancho, alto, pintar) {
  const c = document.createElement('canvas');
  c.width = ancho;
  c.height = alto;
  pintar(c.getContext('2d'), ancho, alto);
  return c;
}

function textura(imagen, color = true) {
  const t = new CanvasTexture(imagen);
  if (color) t.colorSpace = SRGBColorSpace;
  t.wrapS = RepeatWrapping;
  t.wrapT = RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

/** Vetas horizontales; en gris sirven de color (se tiñen) y de relieve. */
const vetas = () => lienzo(1024, 512, (g, w, h) => {
  const azar = crearAzar(77);
  g.fillStyle = '#c9c9c9';
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 420; i++) {
    const y = azar() * h;
    const onda = 2 + azar() * 7;
    const fase = Math.floor(1 + azar() * 2) * ((Math.PI * 2) / w); // cierra al repetirse
    const giro = azar() * 6;
    g.strokeStyle = azar() < 0.72 ? `rgba(30,20,20,${0.04 + azar() * 0.17})` : `rgba(255,255,255,${0.03 + azar() * 0.12})`;
    g.lineWidth = 0.6 + azar() * 2.6;
    g.beginPath();
    for (let x = 0; x <= w; x += 16) g.lineTo(x, y + Math.sin(x * fase + giro) * onda);
    g.stroke();
  }
});

/** Metal batido: manchas suaves y arañazos. */
const batido = () => lienzo(512, 512, (g, w, h) => {
  const azar = crearAzar(31);
  g.fillStyle = '#a0a0a0';
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 260; i++) {
    const [x, y, r] = [azar() * w, azar() * h, 12 + azar() * 46];
    const m = g.createRadialGradient(x, y, 0, x, y, r);
    const tono = azar() < 0.5 ? '20,20,20' : '255,255,255';
    m.addColorStop(0, `rgba(${tono},.2)`);
    m.addColorStop(1, `rgba(${tono},0)`);
    g.fillStyle = m;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }
});

const mancha = (color) => lienzo(128, 128, (g) => {
  const m = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  m.addColorStop(0, color);
  m.addColorStop(0.35, `${color}88`);
  m.addColorStop(1, `${color}00`);
  g.fillStyle = m;
  g.fillRect(0, 0, 128, 128);
});

/** Rayo de luz: se abre hacia arriba, con los bordes difuminados. */
const haz = () => lienzo(128, 256, (g, w, h) => {
  const datos = g.createImageData(w, h);
  const [a, b] = [new Color(LIMA), new Color('#f7b7b2')];
  for (let y = 0; y < h; y++) {
    const sube = 1 - y / h;
    const medio = 0.16 + sube * 0.34;
    const c = a.clone().lerp(b, Math.min(1, sube * 1.3)).convertLinearToSRGB();
    for (let x = 0; x < w; x++) {
      const lejos = Math.abs(x / w - 0.5) / medio;
      const fuerza = Math.max(0, 1 - lejos * lejos) ** 1.5 * (1 - sube) ** 1.4 * Math.min(1, sube * 12);
      datos.data.set([c.r * 255, c.g * 255, c.b * 255, fuerza * 255], (y * w + x) * 4);
    }
  }
  g.putImageData(datos, 0, 0);
});

/** Cara del disco: surcos y galleta del color de la funda. */
const surcos = (disco) => lienzo(768, 768, (g, w) => {
  const c = w / 2;
  g.fillStyle = disco.colorVinilo || '#17090c';
  g.fillRect(0, 0, w, w);
  for (let r = c * 0.36; r < c * 0.97; r += 3) {
    g.strokeStyle = Math.round(r) % 5 ? 'rgba(255,255,255,.055)' : 'rgba(0,0,0,.35)';
    g.beginPath();
    g.arc(c, c, r, 0, 7);
    g.stroke();
  }
  g.fillStyle = disco.tono || '#8c1c30';
  g.beginPath();
  g.arc(c, c, c * 0.33, 0, 7);
  g.fill();
  g.fillStyle = '#fbe9e4';
  g.textAlign = 'center';
  g.font = `400 ${w * 0.036}px Caprasimo, serif`;
  g.fillText(disco.titulo, c, c - w * 0.06, w * 0.28);
  g.font = `650 ${w * 0.024}px "Instrument Sans Variable", sans-serif`;
  g.fillText(disco.artista, c, c + w * 0.085, w * 0.26);
  g.fillStyle = '#12060a';
  g.beginPath();
  g.arc(c, c, w * 0.012, 0, 7);
  g.fill();
});

/** Brillo del vinilo: se queda quieto mientras el disco gira. */
const reflejo = () => lienzo(512, 512, (g) => {
  const m = g.createConicGradient(0.5, 256, 256);
  [[0, 0], [0.08, 0.34], [0.16, 0], [0.5, 0], [0.58, 0.26], [0.66, 0], [1, 0]].forEach(([p, a]) => m.addColorStop(p, `rgba(255,235,228,${a})`));
  g.fillStyle = m;
  g.beginPath();
  g.arc(256, 256, 250, 0, 7);
  g.arc(256, 256, 88, 0, 7, true);
  g.fill();
});

/* ---------- Piezas ---------- */

const azarPieza = crearAzar(5);

/** Prepara una pieza para unirla con las demás: tono propio y veta en un sitio distinto. */
function pieza(geo, escala = 1, variar = 0) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  const tono = 1 - azarPieza() * variar;
  const [du, dv] = [azarPieza(), azarPieza()];
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * escala + du, uv.getY(i) * escala * 0.22 + dv);
  g.setAttribute('color', new BufferAttribute(new Float32Array(uv.count * 3).fill(tono), 3));
  return g;
}

/** Tablón con los cantos redondeados y la veta a lo largo. */
function tabla(w, h, d) {
  const g = new RoundedBoxGeometry(w, h, d, 3, Math.min(w, h, d) * 0.28);
  const largo = Math.max(w, d);
  return pieza(g, largo / 2.6, 0.32);
}

const chapa = (w, h, d) => pieza(new RoundedBoxGeometry(w, h, d, 2, Math.min(w, h, d) * 0.3), 0.6);
const remache = (x, y, z) => pieza(new SphereGeometry(0.034, 12, 8), 0.1).translate(x, y, z);

/** Perfil curvo de la tapa (visto de lado) convertido en pieza a lo ancho del cofre. */
function perfil(shape, grueso, x, bisel = 0) {
  const g = new ExtrudeGeometry(shape, {
    depth: grueso, curveSegments: 28, bevelEnabled: bisel > 0, bevelSize: bisel, bevelThickness: bisel, bevelSegments: 2,
  });
  return g.translate(0, 0, -grueso / 2).rotateY(-Math.PI / 2).translate(x, 0, 0);
}

function arco(sobra, grosor) {
  const s = new Shape();
  const [r, a] = [D / 2 + sobra, CURVA + sobra];
  s.moveTo(r, 0);
  s.lineTo(r, FALDON);
  s.absellipse(0, FALDON, r, a, 0, Math.PI);
  s.lineTo(-r, 0);
  if (grosor) {
    s.lineTo(-r + grosor, 0);
    s.lineTo(-r + grosor, FALDON);
    s.absellipse(0, FALDON, r - grosor, a - grosor, Math.PI, 0, true);
    s.lineTo(r - grosor, 0);
  }
  s.closePath();
  return s;
}

function crearCuerpo(madera, oscura, laton) {
  const cuerpo = new Group();
  const tablas = [];
  const alto = (H - 0.1) / 3;
  for (let i = 0; i < 3; i++) {
    const y = 0.08 + alto * (i + 0.5);
    for (const z of [1, -1]) tablas.push(tabla(W, alto - 0.012, 0.1).translate(0, y, z * (D / 2 - 0.05)));
    for (const x of [1, -1]) tablas.push(tabla(0.1, alto - 0.012, D - 0.12).translate(x * (W / 2 - 0.05), y, 0));
  }
  cuerpo.add(new Mesh(mergeGeometries(tablas), madera));

  // Forro: tapa las juntas y el fondo
  const forro = [];
  for (const z of [1, -1]) forro.push(new BoxGeometry(W - 0.14, H - 0.12, 0.03).translate(0, H / 2, z * (D / 2 - 0.11)));
  for (const x of [1, -1]) forro.push(new BoxGeometry(0.03, H - 0.12, D - 0.2).translate(x * (W / 2 - 0.11), H / 2, 0));
  forro.push(new BoxGeometry(W - 0.12, 0.06, D - 0.12).translate(0, 0.08, 0));
  cuerpo.add(new Mesh(mergeGeometries(forro), oscura));

  const metal = [];
  const [fx, fz] = [W / 2, D / 2];
  // Zócalo y borde de arriba
  for (const [y, h] of [[0.09, 0.18], [H - 0.045, 0.09]]) {
    for (const z of [1, -1]) metal.push(chapa(W + 0.07, h, 0.05).translate(0, y, z * (fz + 0.012)));
    for (const x of [1, -1]) metal.push(chapa(0.05, h, D + 0.07).translate(x * (fx + 0.012), y, 0));
  }
  // Flejes, que siguen por la tapa, y cantoneras
  for (const x of [-0.82, 0.82]) {
    for (const z of [1, -1]) metal.push(chapa(0.17, H - 0.1, 0.04).translate(x, H / 2, z * (fz + 0.01)));
    for (const y of [0.32, 0.62, 0.92]) metal.push(remache(x, y, fz + 0.03));
  }
  for (const x of [1, -1]) {
    for (const z of [1, -1]) {
      metal.push(chapa(0.15, H - 0.06, 0.04).translate(x * (fx - 0.05), H / 2, z * (fz + 0.012)));
      metal.push(chapa(0.04, H - 0.06, 0.15).translate(x * (fx + 0.012), H / 2, z * (fz - 0.05)));
      for (const y of [0.32, 0.62, 0.92]) {
        if (z > 0) metal.push(remache(x * (fx - 0.05), y, fz + 0.032));
        metal.push(remache(x * (fx + 0.032), y, z * (fz - 0.05)));
      }
    }
  }
  // Asas de los costados
  for (const x of [1, -1]) {
    metal.push(pieza(new TorusGeometry(0.2, 0.032, 10, 28, Math.PI).rotateZ(Math.PI).rotateY(Math.PI / 2), 0.4).translate(x * (fx + 0.06), 0.72, 0));
    for (const z of [1, -1]) metal.push(chapa(0.08, 0.13, 0.13).translate(x * (fx + 0.03), 0.73, z * 0.2));
  }
  cuerpo.add(new Mesh(mergeGeometries(metal), laton));
  return cuerpo;
}

function crearTapa(madera, oscura, laton) {
  const tapa = new Group(); // su origen es la bisagra
  const dentro = new Group();
  dentro.position.z = D / 2;
  tapa.add(dentro);

  const N = 8;
  const tablas = [];
  for (const z of [1, -1]) tablas.push(tabla(W, FALDON, 0.1).translate(0, FALDON / 2, z * (D / 2 - 0.05)));
  for (const x of [1, -1]) tablas.push(pieza(perfil(arco(-0.03), 0.08, x * (W / 2 - 0.05), 0.012), 0.5, 0.2));
  for (let i = 0; i < N; i++) {
    const punto = (n) => [Math.cos((n / N) * Math.PI) * (D / 2 - 0.045), FALDON + Math.sin((n / N) * Math.PI) * (CURVA - 0.045)];
    const [[z1, y1], [z2, y2]] = [punto(i), punto(i + 1)];
    const ancho = Math.hypot(z2 - z1, y2 - y1);
    tablas.push(tabla(W, 0.09, ancho + 0.012).rotateX(Math.atan2(y1 - y2, z2 - z1)).translate(0, (y1 + y2) / 2, (z1 + z2) / 2));
  }
  dentro.add(new Mesh(mergeGeometries(tablas), madera));
  dentro.add(new Mesh(perfil(arco(-0.08, 0.03), W - 0.16, 0), oscura));

  const metal = [];
  for (const x of [-0.82, 0.82]) metal.push(pieza(perfil(arco(0.035, 0.06), 0.15, x, 0.01), 0.5));
  for (const x of [1, -1]) metal.push(pieza(perfil(arco(0.035, 0.09), 0.1, x * (W / 2 - 0.02), 0.012), 0.5));
  for (const z of [1, -1]) metal.push(chapa(W + 0.07, 0.09, 0.05).translate(0, 0.05, z * (D / 2 + 0.012)));
  for (const x of [1, -1]) metal.push(chapa(0.05, 0.09, D + 0.07).translate(x * (W / 2 + 0.02), 0.05, 0));
  for (const x of [-0.82, 0.82, W / 2 - 0.02, -W / 2 + 0.02]) {
    for (const a of [0.1, 0.27, 0.44, 0.61, 0.78]) {
      metal.push(remache(x, FALDON + Math.sin(a * Math.PI) * (CURVA + 0.045), Math.cos(a * Math.PI) * (D / 2 + 0.045)));
    }
  }
  // Pestillo que cae sobre la cerradura y bisagras de atrás
  metal.push(chapa(0.34, 0.3, 0.06).translate(0, 0.06, D / 2 + 0.075));
  metal.push(pieza(new SphereGeometry(0.06, 20, 14), 0.2).translate(0, 0.09, D / 2 + 0.12));
  for (const x of [-0.82, 0.82]) metal.push(pieza(new CylinderGeometry(0.06, 0.06, 0.3, 16).rotateZ(Math.PI / 2), 0.4).translate(x, 0, -D / 2 - 0.05));
  dentro.add(new Mesh(mergeGeometries(metal), laton));
  return tapa;
}

/** Cerradura: escudo de latón con un ojo grande por el que sale la luz. */
function crearCerradura(laton, luz) {
  const s = new Shape();
  s.moveTo(-0.33, 0.36);
  s.lineTo(0.33, 0.36);
  s.bezierCurveTo(0.27, 0.16, 0.4, 0.06, 0.36, -0.14);
  s.bezierCurveTo(0.31, -0.33, 0.12, -0.36, 0, -0.47);
  s.bezierCurveTo(-0.12, -0.36, -0.31, -0.33, -0.36, -0.14);
  s.bezierCurveTo(-0.4, 0.06, -0.27, 0.16, -0.33, 0.36);
  const ojo = new Path();
  ojo.moveTo(-0.145, -0.25);
  ojo.lineTo(0.145, -0.25);
  ojo.lineTo(0.062, 0.01);
  ojo.absarc(0, 0.1, 0.125, -0.8, Math.PI + 0.8, false);
  ojo.closePath();
  s.holes.push(ojo);
  const escudo = new ExtrudeGeometry(s, { depth: 0.06, bevelEnabled: true, bevelSize: 0.018, bevelThickness: 0.022, bevelSegments: 3, curveSegments: 20 });
  const partes = [pieza(escudo, 0.8)];
  for (const [x, y] of [[-0.24, 0.27], [0.24, 0.27], [-0.25, -0.17], [0.25, -0.17]]) partes.push(remache(x, y, 0.085));
  const cerradura = new Group();
  cerradura.add(new Mesh(mergeGeometries(partes), laton));
  const fondo = new Mesh(new PlaneGeometry(0.4, 0.56), luz);
  fondo.position.set(0, -0.02, 0.012);
  cerradura.add(fondo);
  cerradura.position.set(0, 0.62, D / 2 + 0.03);
  return cerradura;
}

/* ---------- Escena ---------- */

export async function crearCofre() {
  const renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  let detalle = Math.min(devicePixelRatio, 2);
  const tela = renderer.domElement;
  tela.setAttribute('aria-hidden', 'true');

  const escena = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  escena.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  escena.environmentIntensity = 0.42;
  pmrem.dispose();
  const camara = new PerspectiveCamera(28, 1, 0.5, 40);

  const principal = new DirectionalLight('#ffe2cc', 2.6);
  principal.position.set(-3, 5, 4.5);
  principal.castShadow = true;
  principal.shadow.mapSize.set(1024, 1024);
  principal.shadow.radius = 5;
  principal.shadow.bias = -0.0006;
  principal.shadow.normalBias = 0.02;
  Object.assign(principal.shadow.camera, { left: -3, right: 3, top: 3.5, bottom: -2.5, near: 1, far: 14 });
  const contra = new DirectionalLight('#f7a09a', 2.4);
  contra.position.set(4, 3, -3.5);
  const interior = new PointLight(LIMA, 0, 6, 1.6);
  interior.position.set(0, H * 0.75, 0);

  const veta = vetas();
  const [mapa, relieve] = [textura(veta), textura(veta, false)];
  const golpes = textura(batido(), false);
  const madera = new MeshStandardMaterial({ color: '#a8462c', map: mapa, bumpMap: relieve, bumpScale: 1.4, roughness: 0.62, vertexColors: true });
  const oscura = new MeshStandardMaterial({ color: '#2a0d0a', roughness: 0.95 });
  const laton = new MeshStandardMaterial({
    color: '#c98a52', metalness: 1, roughness: 0.6, roughnessMap: golpes, bumpMap: golpes, bumpScale: 0.8, vertexColors: true,
  });
  const luz = new MeshBasicMaterial({ color: LIMA, toneMapped: false });
  const aditivo = (map, color = '#ffffff') => new MeshBasicMaterial({ map, color, transparent: true, blending: AdditiveBlending, depthWrite: false, toneMapped: false });

  const cofre = new Group();
  const tapa = crearTapa(madera, oscura, laton);
  tapa.position.set(0, H + 0.022, -D / 2);
  const cerradura = crearCerradura(laton, luz);
  cofre.add(crearCuerpo(madera, oscura, laton), tapa, cerradura, interior);
  cofre.traverse((o) => { if (o.isMesh && o.material !== luz) { o.castShadow = true; o.receiveShadow = true; } });

  // La luz de dentro: rendija entre el cuerpo y la tapa, y resplandor de la boca
  const rendija = new Mesh(new BoxGeometry(W - 0.1, 0.05, D - 0.1), luz);
  rendija.position.y = H - 0.005;
  cofre.add(rendija);
  const redondo = textura(mancha(LIMA));
  const boca = new Mesh(new PlaneGeometry(3.4, 1.7), aditivo(redondo));
  boca.position.set(0, H - 0.1, -0.1);
  cofre.add(boca);
  const halo = new Mesh(new PlaneGeometry(1.5, 1.7), aditivo(redondo));
  halo.position.set(0, 0.6, D / 2 + 0.16);
  cofre.add(halo);

  // Los rayos miran siempre a la cámara, no giran con el cofre
  const rayos = new Group();
  const tira = textura(haz());
  const forma = new PlaneGeometry(1.5, 4).translate(0, 2, 0);
  [[-0.62, 0.8], [-0.36, 1.1], [-0.12, 0.7], [0.08, 1.25], [0.33, 0.85], [0.6, 1.05]].forEach(([giro, ancho], i) => {
    const r = new Mesh(forma, aditivo(tira));
    r.position.set(giro * 0.9, H - 0.25, -0.25 + i * 0.03);
    r.scale.x = ancho;
    r.userData = { giro: -giro, fase: i * 1.7 };
    rayos.add(r);
  });

  const azar = crearAzar(9);
  const MOTAS = 70;
  const motas = new Points(new BufferGeometry(), new PointsMaterial({
    map: redondo, color: '#fff3b0', size: 0.085, transparent: true, depthWrite: false, blending: AdditiveBlending, toneMapped: false,
  }));
  motas.geometry.setAttribute('position', new BufferAttribute(new Float32Array(MOTAS * 3), 3));
  motas.frustumCulled = false;
  const suerte = Array.from({ length: MOTAS }, () => [azar(), azar(), azar(), azar()]);

  const suelo = new Mesh(new PlaneGeometry(14, 14).rotateX(-Math.PI / 2), new ShadowMaterial({ color: '#000000', opacity: 0.55 }));
  suelo.receiveShadow = true;
  // Reflejo de la luz en el suelo
  const charco = new Mesh(new PlaneGeometry(6, 4.4).rotateX(-Math.PI / 2), aditivo(textura(mancha('#8a2b1d'))));
  charco.position.y = 0.004;

  // El premio: funda con su portada y disco que asoma
  const premio = new Group();
  const canto = new MeshStandardMaterial({ color: '#2b0910', roughness: 0.8 });
  const portada = new MeshBasicMaterial({ toneMapped: false });
  const sobre = new Mesh(new BoxGeometry(FUNDA, FUNDA, 0.035), [canto, canto, canto, canto, portada, canto]);
  const cara = new MeshStandardMaterial({ roughness: 0.38, metalness: 0.1 });
  const disco = new Group();
  const plato = new Mesh(new CylinderGeometry(FUNDA * 0.48, FUNDA * 0.48, 0.014, 72).rotateX(Math.PI / 2), [canto, cara, cara]);
  const brillo = new Mesh(new CircleGeometry(FUNDA * 0.48, 64), aditivo(textura(reflejo())));
  brillo.position.z = 0.009;
  disco.add(plato, brillo);
  disco.position.z = -0.03;
  premio.add(sobre, disco);
  premio.visible = false;

  escena.add(principal, contra, cofre, rayos, motas, suelo, charco, premio);

  /* ---------- Movimiento ---------- */

  const quieto = sinMovimiento();
  // Lo que animan los clics; el resto del movimiento sale del reloj
  const pose = { abre: 0, golpe: 0, fuga: 0, sube: 0, saca: 0, gira: 0, encuadre: 0, vida: 1, aplasta: 0 };
  const raton = { x: 0, y: 0, vx: 0, vy: 0, gana: 0, quiere: 0 };
  let anfitrion = null;
  let visible = true;
  let cuadro = 0;
  let antes = 0;
  let reloj = 0;
  let escalaFoto = 1;

  function colocarCamara() {
    const [a, b] = [ENCUADRES.inicio, ENCUADRES.abierto];
    const t = pose.encuadre;
    const mezcla = (k) => MathUtils.lerp(a[k], b[k], t);
    const tan = Math.tan(MathUtils.degToRad(camara.fov / 2));
    const lejos = mezcla('alto') / 2 / tan + 0.8;
    // En pantallas estrechas se aleja con el zoom, sin cambiar la perspectiva: así coincide con el cartel
    camara.zoom = Math.min(1, camara.aspect / (mezcla('ancho') / mezcla('alto'))) * escalaFoto;
    camara.updateProjectionMatrix();
    const alza = 0.3 - t * 0.08 + raton.vy * 0.05;
    camara.position.set(0, mezcla('y') + Math.sin(alza) * lejos, Math.cos(alza) * lejos);
    camara.lookAt(0, mezcla('y'), 0);
  }

  function dibujar(dt) {
    reloj += dt;
    const t = reloj;
    const suaviza = quieto ? 1 : 1 - Math.exp(-dt * 6);
    raton.vx += (raton.x - raton.vx) * suaviza;
    raton.vy += (raton.y - raton.vy) * suaviza;
    raton.gana += (raton.quiere - raton.gana) * suaviza;

    // Cada pocos segundos algo empuja desde dentro
    const ciclo = t % 4.6;
    const empuje = quieto ? 0 : Math.max(0, Math.sin(MathUtils.clamp((ciclo - 2.6) / 1.3, 0, 1) * Math.PI)) * pose.vida;
    const fuerza = Math.max(empuje, pose.golpe);
    const bote = Math.abs(Math.sin(t * 17)) * fuerza;
    const gana = raton.gana * pose.vida;
    const respira = quieto ? 0 : Math.sin(t * 1.5);

    tapa.rotation.x = -(pose.abre + bote * 0.085 + gana * 0.13 + (quieto ? 0.05 * pose.vida : 0));
    cofre.position.y = bote * 0.035;
    cofre.scale.set(1 + pose.aplasta * 0.04, 1 - pose.aplasta * 0.07 + respira * 0.004, 1 + pose.aplasta * 0.04);
    cofre.rotation.set(0, GIRO + raton.vx * 0.22 + (quieto ? 0 : Math.sin(t * 0.45) * 0.05), Math.sin(t * 34) * 0.014 * fuerza);

    const arde = Math.min(1.6, 0.55 + respira * 0.12 + fuerza * 0.55 + gana * 0.5 + pose.fuga);
    luz.color.set(LIMA).multiplyScalar(0.55 + arde * 0.55);
    interior.intensity = 1.5 + arde * 5 + pose.fuga * 16;
    halo.material.opacity = 0.05 + arde * 0.13;
    // Con la tapa abierta, la luz queda al fondo y se ve el hueco
    const hondo = MathUtils.smoothstep(pose.abre, 0.05, 0.9);
    rendija.position.y = H - 0.005 - hondo * 0.62;
    boca.material.opacity = hondo * 0.8;
    charco.material.opacity = 0.35 + arde * 0.25;

    const chorro = MathUtils.clamp(pose.fuga + bote * 0.3 + gana * 0.35, 0, 1.2);
    rayos.visible = chorro > 0.01;
    rayos.children.forEach((r) => {
      const { giro, fase } = r.userData;
      r.rotation.z = giro + (quieto ? 0 : Math.sin(t * 0.6 + fase) * 0.05);
      r.scale.y = 0.35 + Math.min(1, chorro) * 0.75;
      r.material.opacity = chorro * (0.75 + 0.25 * Math.sin(t * 1.3 + fase));
    });

    motas.visible = chorro > 0.05;
    motas.material.opacity = Math.min(1, chorro);
    const p = motas.geometry.attributes.position;
    suerte.forEach(([a, b, c, d], i) => {
      const v = (a + t * (0.12 + b * 0.16)) % 1;
      p.setXYZ(i, (c - 0.5) * (1.6 + v * 2.2) + Math.sin(t + a * 9) * 0.08, H - 0.1 + v * 3, (d - 0.5) * 1.1);
    });
    p.needsUpdate = true;

    if (premio.visible) {
      const s = pose.sube;
      premio.position.set(0, MathUtils.lerp(0.55, 2.28, s) + respira * 0.03 * s, MathUtils.lerp(0, 0.95, s));
      premio.scale.setScalar(MathUtils.lerp(0.5, 1.12, Math.min(1, s)));
      premio.rotation.set(-0.05, pose.gira + raton.vx * 0.3 + (quieto ? 0 : Math.sin(t * 0.8) * 0.1 * s), 0);
      disco.position.y = pose.saca * FUNDA * 0.4;
      plato.rotation.z = quieto ? 0 : -t * 3.4;
    }
    colocarCamara();
    renderer.render(escena, camara);
  }

  /* ---------- Bucle: solo trabaja cuando se ve ---------- */

  const lentos = { n: 0, suma: 0 };
  function vigilar(ms) {
    if (lentos.n < 0) return;
    lentos.n += 1;
    if (lentos.n > 15) lentos.suma += ms; // los primeros cuadros siempre tardan
    if (lentos.n < 60) return;
    const media = lentos.suma / 45;
    lentos.n = 0;
    lentos.suma = 0;
    if (media < 26) return;
    if (detalle > 1) detalle = Math.max(1, detalle - 0.5);
    else { principal.castShadow = false; lentos.n = -1; } // último recurso para móviles justos
    medir();
  }
  function vuelta(ahora) {
    cuadro = requestAnimationFrame(vuelta);
    const ms = antes ? ahora - antes : 16;
    antes = ahora;
    vigilar(ms);
    dibujar(Math.min(ms, 60) / 1000);
  }
  function revisar() {
    const debe = !quieto && visible && !document.hidden && anfitrion;
    if (debe && !cuadro) { antes = 0; cuadro = requestAnimationFrame(vuelta); }
    if (!debe && cuadro) { cancelAnimationFrame(cuadro); cuadro = 0; }
  }
  function medir() {
    if (!anfitrion) return;
    const { clientWidth: w, clientHeight: h } = anfitrion;
    if (!w || !h) return;
    renderer.setPixelRatio(detalle);
    renderer.setSize(w, h);
    camara.aspect = w / h;
    dibujar(0);
  }

  const vigia = new IntersectionObserver((e) => { visible = e.at(-1).isIntersecting; revisar(); });
  vigia.observe(tela);
  const metro = new ResizeObserver(medir);
  document.addEventListener('visibilitychange', revisar);
  if (!quieto && matchMedia('(hover: hover)').matches) {
    addEventListener('pointermove', (e) => {
      raton.x = (e.clientX / innerWidth) * 2 - 1;
      raton.y = (e.clientY / innerHeight) * 2 - 1;
    }, { passive: true });
  }

  /** Lleva el cofre a otro sitio de la página, deslizándolo desde donde estaba. */
  function montar(destino, deslizar = false) {
    if (destino === anfitrion) return;
    const de = deslizar && !quieto && anfitrion ? tela.getBoundingClientRect() : null;
    if (anfitrion) metro.unobserve(anfitrion);
    anfitrion = destino;
    destino.append(tela);
    metro.observe(destino);
    medir();
    gsap.killTweensOf(tela);
    gsap.set(tela, { clearProps: 'transform' });
    if (de?.width) {
      const a = tela.getBoundingClientRect();
      gsap.from(tela, { x: de.x + de.width / 2 - a.x - a.width / 2, y: de.y + de.height / 2 - a.y - a.height / 2, duration: 0.8, ease: 'power3.inOut' });
    }
    revisar();
  }

  const cargador = new TextureLoader();
  function vestir(d) {
    [portada.map, cara.map].forEach((m) => m?.dispose());
    portada.color.set(d.tono || '#8c1c30');
    portada.map = null;
    cara.map = textura(surcos(d));
    canto.color.set(d.tono || '#2b0910');
    if (d.portada) {
      cargador.load(d.portada, (m) => {
        m.colorSpace = SRGBColorSpace;
        m.anisotropy = 8;
        portada.map = m;
        portada.color.set('#ffffff');
        portada.needsUpdate = true;
        if (quieto) dibujar(0);
      });
    }
    portada.needsUpdate = true;
    cara.needsUpdate = true;
  }

  /** Animación completa. `revela` es el segundo en el que ya se reconoce el disco. */
  function abrir(d) {
    gsap.killTweensOf(pose);
    if (quieto) {
      vestir(d);
      Object.assign(pose, { abre: ABIERTA, fuga: 0.7, sube: 1, saca: 1, encuadre: 1, vida: 0 });
      premio.visible = true;
      dibujar(0);
      return { linea: null, revela: 0 };
    }
    const linea = gsap.timeline();
    let i = 0;
    if (premio.visible) {
      // Ya había uno fuera: vuelve dentro y se cierra
      linea.to(pose, { saca: 0, duration: 0.25, ease: 'power2.in' }, 0)
        .to(pose, { sube: 0, duration: 0.5, ease: 'back.in(1.2)' }, 0.1)
        .to(pose, { abre: 0, fuga: 0, duration: 0.35, ease: 'power3.in' }, 0.5)
        .fromTo(pose, { aplasta: 1 }, { aplasta: 0, duration: 0.5, ease: 'elastic.out(1.2, .4)', immediateRender: false }, 0.85);
      i = 0.95;
    }
    linea.call(() => { vestir(d); premio.visible = false; }, null, i)
      .to(pose, { encuadre: 1, duration: 0.9, ease: 'power2.inOut' }, 0)
      .to(pose, { vida: 0, duration: 0.2 }, 0)
      .to(pose, { golpe: 1.5, duration: 1.1, ease: 'power2.in' }, i)
      .to(pose, { golpe: 0, aplasta: 1, duration: 0.18, ease: 'power2.out' }, i + 1.15)
      .set(premio, { visible: true }, i + 1.3)
      .set(pose, { sube: 0, saca: 0, gira: -Math.PI * 2 }, i + 1.3)
      .to(pose, { abre: ABIERTA, duration: 0.95, ease: 'back.out(1.5)' }, i + 1.33)
      .to(pose, { aplasta: 0, duration: 0.7, ease: 'elastic.out(1.3, .35)' }, i + 1.33)
      .to(pose, { fuga: 1.2, duration: 0.35, ease: 'power2.out' }, i + 1.33)
      .to(pose, { fuga: 0.7, duration: 1.4, ease: 'power1.inOut' }, i + 2)
      .to(pose, { sube: 1, duration: 1.15, ease: 'back.out(1.25)' }, i + 1.6)
      .to(pose, { gira: 0, duration: 1.25, ease: 'power3.out' }, i + 1.6)
      .to(pose, { saca: 1, duration: 0.7, ease: 'back.out(1.6)' }, i + 2.6);
    return { linea, revela: i + 2.5 };
  }

  /** Vuelve a ser la caja cerrada del inicio. */
  function cerrar() {
    gsap.killTweensOf(pose);
    Object.assign(pose, { abre: 0, golpe: 0, fuga: 0, sube: 0, saca: 0, gira: 0, encuadre: 0, vida: 1, aplasta: 0 });
    premio.visible = false;
  }

  /** Imagen fija para el cartel que se ve mientras carga el 3D (herramientas/cartel.html). */
  function foto(w, h, margen) {
    renderer.setPixelRatio(1);
    renderer.setSize(w, h);
    camara.aspect = w / h;
    escalaFoto = 1 / margen;
    dibujar(0);
    const c = lienzo(w, h, (g) => g.drawImage(tela, 0, 0));
    escalaFoto = 1;
    return c;
  }

  camara.position.set(0, 2, 10);
  await renderer.compileAsync(escena, camara);
  return { tela, montar, abrir, cerrar, foto, ganas: (si) => { raton.quiere = si ? 1 : 0; if (quieto) dibujar(0); } };
}
