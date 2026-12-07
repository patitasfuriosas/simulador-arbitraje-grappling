import {defineConfig} from 'astro/config';

// En GitHub Pages el sitio vive en https://USUARIO.github.io/REPO/. El workflow define SITE y BASE_PATH.
export default defineConfig({
  site: process.env.SITE || undefined,
  base: process.env.BASE_PATH || '/',
});
