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
| Carátulas | `public/portadas/` |
| Colores y diseño | `src/estilos.css` |

## Añadir un disco

Copia un bloque de `vinilos.json` y cambia sus datos:

- `id`: único, en minúsculas y con guiones. Es el enlace directo al disco: `tuweb/#id`.
- `portada`: `"./portadas/id.jpg"`, o `null` para usar la funda provisional.
- `colorVinilo`: color CSS, o `null` para negro.
- `caras`: una entrada por cara. Si no sabes el reparto, una sola con `"lado": null`.
- `agotado`: `true` cambia el botón de compra.
- `busqueda` (opcional): texto para buscar en Spotify, YouTube y Apple Music en lugar del artista.

## Tally

El formulario debe tener dos campos ocultos, `cancion` y `artista`, puestos como respuesta por defecto de sus preguntas. Así se rellena solo al pedir una canción desde un disco.
