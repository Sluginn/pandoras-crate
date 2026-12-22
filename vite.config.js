import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';

/** Revisa videos.json antes de publicar, para que un despiste no llegue a la web. */
function revisarVideos() {
  const leer = (nombre) => JSON.parse(readFileSync(new URL(`./src/datos/${nombre}`, import.meta.url), 'utf8'));
  return {
    name: 'revisar-videos',
    buildStart() {
      const discos = leer('vinilos.json');
      for (const v of leer('videos.json')) {
        const pistas = discos.find((d) => d.id === v.disco)?.caras.flatMap((c) => c.pistas);
        const titulo = String(v.cancion).trim().toLowerCase();
        if (!pistas) this.error(`videos.json: no existe el disco "${v.disco}"`);
        if (!pistas.some((p) => p.titulo.toLowerCase() === titulo)) this.error(`videos.json: "${v.cancion}" no está en "${v.disco}"`);
        if (!/^\d{4}-\d{2}-\d{2}$/.test(v.fecha)) this.error(`videos.json: la fecha de "${v.cancion}" debe ser AAAA-MM-DD`);
        if (!/^https:\/\/([a-z]+\.)?tiktok\.com\//.test(v.enlace)) this.error(`videos.json: el enlace de "${v.cancion}" no es de TikTok`);
      }
    },
  };
}

/** El cofre 3D empieza a bajar a la vez que el resto, sin esperar a que arranque la web. */
const adelantarCofre = {
  name: 'adelantar-cofre',
  transformIndexHtml: {
    order: 'post',
    handler(html, { bundle }) {
      const trozo = Object.values(bundle ?? {}).find((f) => f.type === 'chunk' && f.name === 'cofre');
      return trozo ? [{ tag: 'link', attrs: { rel: 'modulepreload', crossorigin: true, href: `./${trozo.fileName}` }, injectTo: 'head' }] : [];
    },
  },
};

// base relativa: funciona igual en usuario.github.io/pandoras-crate/ que en un dominio propio
export default defineConfig({ base: './', plugins: [revisarVideos(), adelantarCofre] });
