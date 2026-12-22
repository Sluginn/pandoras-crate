# Pandora's Crate

Catálogo interactivo de vinilos. Hecho con [Vite](https://vite.dev) y [GSAP](https://gsap.com).

## Uso

```bash
npm install
npm run dev      # desarrollo
npm run build    # genera la web final en dist/
```

## Qué tocar

| Quiero cambiar | Archivo |
| --- | --- |
| TikTok, Tally, Amazon, datos legales | `src/config.js` |
| Discos | `src/datos/vinilos.json` |
| Vídeos de TikTok | `src/datos/videos.json` |
| Futuras compras | `src/datos/deseos.json` |
| Carátulas | `public/portadas/` |
| Colores y diseño | `src/estilos.css` |

## Añadir un disco

Copia un bloque de `vinilos.json` y cambia sus datos:

- `id`: único, en minúsculas y con guiones. Es el enlace directo al disco: `tuweb/#id`.
- `portada`: `"./portadas/id.jpg"`, o `null` para usar la funda provisional.
- `colorVinilo`: color CSS, o `null` para negro.
- `fotoVinilo` (opcional): foto del disco de frente, recortada en cuadrado, en `public/discos/`.
- `trasera` (opcional): foto de la contraportada, `"./portadas/id-detras.jpg"`. Sin ella se dibuja una con el tracklist.
- `interior` (opcional): foto de la funda abierta (el doble de ancha que de alta). Añade el botón «Abrir la funda».
- `interiorPlateado` (opcional): `true` si el interior es papel plateado, como en Paraíso. Le añade un brillo que se mueve.
- Las fotos `id-detras-grande.jpg` (1800 px) e `id-interior-grande.jpg` (2800 px) solo se cargan al ampliar. Si faltan, se amplía la normal.
- `cuaderno` (opcional): lista con una imagen por página, en orden y del mismo tamaño, por ejemplo `["./cuadernos/id/01.jpg", ...]`. Añade el botón «Hojear el cuaderno».
- `fotoViniloB` (opcional): foto de la otra cara del disco.
- `tono`: color del lomo y de la contraportada provisional.
- `numCaras` (opcional): cuántas caras tiene, mientras no se sepa qué canciones van en cada una.
- `caras`: una entrada por cara. Si no sabes el reparto, una sola con `"lado": null`.
- `agotado`: `true` cambia el botón de compra.
- `busqueda` (opcional): texto para buscar en Spotify, YouTube y Apple Music en lugar del artista.

## Apuntar un vídeo de TikTok

Añade un bloque a `src/datos/videos.json`:

```json
[
  {
    "disco": "lo-mismo-de-siempre",
    "cancion": "BANDIDA",
    "enlace": "https://www.tiktok.com/@pandorascrate/video/123",
    "fecha": "2026-12-22"
  }
]
```

`disco` es el `id` del vinilo y `cancion` el título tal como sale en `vinilos.json`. La canción enlaza a su vídeo y no se
puede volver a pedir hasta pasados `diasSinRepetir` días (`src/config.js`). Si hay un error, la web no se publica y se queda
la versión anterior; el motivo sale en la pestaña Actions.

## Futuras compras

Se ven en una ventana aparte, con el enlace `#deseos`.

Salen en el orden de `src/datos/deseos.json`: para reordenarlos, mueve los bloques. Cada uno lleva:

- `id`: único, en minúsculas y con guiones. No lo cambies: los likes se guardan con él.
- `titulo`, `artista` y `portada` (`"./deseos/id.jpg"`).
- `estado`: `disponible`, `preventa`, `agotado`, `sin-confirmar`, `no-oficial` o `null` si está sin mirar.
- `tiendas`: lista de `{ "nombre", "enlace", "precio", "stock", "comprobado" }`. `stock` es `si`, `no` o `sin-confirmar`, y
  `comprobado`, la fecha (AAAA-MM-DD). En Amazon el precio no se muestra y el ID de afiliado se añade solo.
- `nota` (opcional): un detalle corto.

Con la lista vacía, la sección no sale. La de recomendar vinilos tampoco, hasta poner `formularioVinilos` en `src/config.js`.

## Likes y tier list

Funcionan con Firestore, el plan gratuito de Firebase, sin tarjeta ni cuentas de usuario. Se activan poniendo el ID del
proyecto en `firebase` (`src/config.js`) y publicando las reglas de `firestore.rules`. `ranking` elige entre barras (`'barras'`) y la
tier list S/A/B/C (`'niveles'`). Se guarda un único documento,
`likes/totales`, con un contador por vinilo (`d_`), canción (`c_`) y futura compra (`f_`). No se guarda quién vota, así que
el ranking es orientativo: alguien puede votar otra vez desde otro navegador.

## Sonido

`src/datos/fragmentos.json` enlaza cada canción con su fragmento oficial de iTunes. Se actualiza con
`node herramientas/fragmentos.js`, a partir del campo `itunes` (ID del álbum) de cada vinilo. `inicio` es el segundo del
fragmento en el que empieza a sonar (de 0 a 20): cámbialo a mano y se conservará. La duración está en `segundosFragmento`
(`src/config.js`). Condiciones de Apple: no descargar el audio, no usarlo en vídeos y dejar al lado el enlace a la canción.

## Tally

El formulario debe tener dos campos ocultos, `cancion` y `artista`, puestos como respuesta por defecto de sus preguntas. Así se rellena solo al pedir una canción desde un disco.

## Cofre de la Caja de Pandora

- `src/cofre.js` dibuja el cofre en 3D con Three.js. Todo está hecho con código, sin modelos ni texturas externas, y se descarga aparte para no frenar la web.
- Solo hay un cofre: `montar()` lo mueve del inicio a la ventana de la Caja de Pandora y al revés.
- Si el móvil va justo, baja solo la resolución y después las sombras. Con las animaciones reducidas se queda quieto.
- La caja plana de antes sigue guardada: sale si el navegador no tiene WebGL, o con `cofre: 'plano'` en `src/config.js`. Para compararlas: `?cofre=plano`.
- Mientras carga se ve `public/cofre.webp`, una foto del propio cofre en la misma postura. Si cambias el cofre, repítela: `npx vite` y abre `/herramientas/cartel.html`, que la descarga.
- `volumen` en `src/config.js` es el volumen inicial de los fragmentos. Cada persona lo cambia con el control y el navegador lo recuerda; en iPhone no sale porque Apple no deja.

## Próximas compras: fichas y canciones

- Cada vinilo de `src/datos/deseos.json` tiene su ficha y su enlace (`#su-id`). Las canciones salen del campo `itunes` (el número del álbum en Apple Music): después de añadir uno, ejecuta `node herramientas/fragmentos.js`. Si el vinilo trae canciones que no están en el álbum digital, van en `extras`, y `caras` dice cuántas lleva cada lado.
- Cuando lo compres, pásalo a `vinilos.json` con el mismo `id` y quítalo de `deseos.json`: el enlace seguirá siendo el mismo.

## Sonido del cofre

`src/efectos.js` lo genera con Web Audio (golpes, cerradura, bisagra y campanas), sin grabaciones de nadie. Sigue al control de volumen y a «Quitar sonido».

## Música mientras navegas (prueba)

- `src/reproductor.js` usa el reproductor oficial de Spotify. Se quita entero con `musica: false` en `src/config.js`.
- El campo `spotify` de cada disco es su álbum (o álbumes) en Spotify; en una canción, su tema suelto. Después de cambiarlo: `node herramientas/spotify.js`. Manda el tracklist del vinilo: lo que no esté en Spotify se salta.
- Spotify no deja controlar el volumen desde la web ni quitar su reproductor de la vista, y sin iniciar sesión solo suena un trozo de cada canción.
