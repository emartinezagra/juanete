import { existsSync } from 'node:fs';
import { defineConfig, loadEnv } from 'vite';

export default defineConfig(({ mode }) => {
  // SITE_URL (p. ej. https://juanete.es/) solo hace falta para la miniatura de WhatsApp:
  // og:image exige una URL absoluta. Los enlaces de reto usan la dirección real de la página.
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  const site = (process.env.SITE_URL ?? (vercel && `https://${vercel}`) ?? loadEnv(mode, process.cwd(), 'SITE_').SITE_URL ?? '').replace(/\/?$/, '/');
  const local = JSON.stringify(site === '/' ? '' : site);
  return {
    define: { __API_URL__: JSON.stringify(process.env.API_URL ?? ''), __SITE_URL__: local, __HAS_MUSIC_FILE__: JSON.stringify(existsSync('public/musica.mp3')) },
    base: './', // rutas relativas: funciona en la raíz de un dominio o en una subcarpeta
    build: { target: ['es2020', 'safari14'], assetsInlineLimit: 0 },
    plugins: [{ name: 'site-url', transformIndexHtml: (html) => html.replaceAll('%SITE_URL%', site === '/' ? './' : site) }],
  };
});
