import { build } from 'esbuild';
import { mkdir, readFile, writeFile } from 'node:fs/promises';

// Bundles everything into one HTML file that also runs by double click, without a server.
const root = new URL('../', import.meta.url);
const out = await build({ entryPoints: ['src/main.js'], absWorkingDir: (await import('node:url')).fileURLToPath(root), bundle: true, minify: true, format: 'iife', target: 'es2021', write: false });
const code = out.outputFiles[0].text.replaceAll('</script', '<\\/script');
const html = (await readFile(new URL('index.html', root), 'utf8')).replace('<script type="module" src="./src/main.js"></script>', () => `<script>${code}</script>`);
if (!html.includes(code)) throw new Error('index.html no longer references src/main.js');
await mkdir(new URL('dist/', root), { recursive: true });
await writeFile(new URL('dist/index.html', root), html);
console.log(`dist/index.html ${(html.length / 1024).toFixed(0)} KB`);
