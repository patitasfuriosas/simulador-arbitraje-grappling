import {defineConfig} from 'astro/config';
import {readdirSync, readFileSync, writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {join, relative, sep} from 'node:path';

// Genera dist/sw.js con la lista de ficheros de la build para que la app funcione sin conexión.
function swOffline() {
  return {
    name: 'sw-offline',
    hooks: {
      'astro:build:done': ({dir}) => {
        const raiz = fileURLToPath(dir);
        const files = [];
        (function walk(d) {
          for (const f of readdirSync(d, {withFileTypes: true})) {
            const p = join(d, f.name);
            if (f.isDirectory()) walk(p);
            else files.push(p);
          }
        })(raiz);
        const rutas = files.map((p) => relative(raiz, p).split(sep).join('/'))
          .filter((r) => r !== 'sw.js' && !r.endsWith('.map'))
          .sort();
        const h = createHash('sha1');
        for (const r of rutas) { h.update(r); h.update(readFileSync(join(raiz, r))); }
        const lista = rutas.map((r) => (r === 'index.html' ? './' : r));
        const plantilla = readFileSync(new URL('./sw-template.js', import.meta.url), 'utf8');
        writeFileSync(join(raiz, 'sw.js'), plantilla
          .replace('__VERSION__', h.digest('hex').slice(0, 12))
          .replace('__PRECACHE__', JSON.stringify(lista)));
      },
    },
  };
}

// En GitHub Pages el sitio vive en https://USUARIO.github.io/REPO/. El workflow define SITE y BASE_PATH.
export default defineConfig({
  site: process.env.SITE || undefined,
  base: process.env.BASE_PATH || '/',
  integrations: [swOffline()],
});
