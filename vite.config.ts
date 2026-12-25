import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import tailwind from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';

const api = process.env.API ?? 'http://localhost:8080';
// Tell the service worker which files make up this version. Models and other large files are fetched when they are first needed.
const shell = (): Plugin => ({
  name: 'dresser-shell',
  apply: 'build',
  writeBundle({ dir }, bundle) {
    const f = join(dir!, 'sw.js');
    const sw = readFileSync(f, 'utf8');
    const built = Object.values(bundle)
      .filter(b =>
        b.type === 'chunk'
          ? b.code.length < 1.5e6
          : /\.(css|html|webp)$|latin.*\.woff2$/.test(b.fileName),
      )
      .map(b => '/' + b.fileName);
    const own = readdirSync(join(import.meta.dirname, 'web/public'))
      .filter(n => /^(icon|manifest)/.test(n))
      .map(n => '/' + n);
    const files = [...new Set([...built, ...own])].sort();
    const h = createHash('sha256').update(sw);
    for (const n of files) {
      h.update(n).update(readFileSync(join(dir!, n)));
    }
    const out = sw.replace(
      "const VERSION = 'dev', FILES = [];",
      `const VERSION = '${h.digest('hex').slice(0, 12)}', FILES = ${JSON.stringify(files)};`,
    );
    if (out === sw) {
      this.error('sw.js has no place for the file list');
    }
    writeFileSync(f, out);
  },
});
export default defineConfig({
  root: 'web',
  publicDir: 'public',
  cacheDir: process.env.VITE_CACHE ?? '../node_modules/.vite', // a second dev server needs its own
  plugins: [react(), tailwind(), shell()],
  build: { outDir: '../dist', emptyOutDir: true, target: 'es2022', assetsInlineLimit: 0 }, // nothing inline: the server's content policy refuses data: fonts
  server: { port: 5173, proxy: { '/api': api, '/media': api, '/looks': api, '/healthz': api } },
});
