// Dev server: static files, plus POST /shot?name=x to store a canvas capture in .shots/
import { createServer } from 'node:http';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve, extname, basename, sep } from 'node:path';
const root = resolve(import.meta.dirname, '..'), port = Number(process.argv[2] ?? 8124);
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.png': 'image/png' };
createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  try {
    if (req.method === 'POST' && url.pathname === '/shot') {
      const parts = []; for await (const p of req) parts.push(p);
      await writeFile(resolve(root, '.shots', basename(url.searchParams.get('name') ?? 'shot') + '.png'), Buffer.concat(parts)); res.end('ok'); return;
    }
    const file = resolve(root, '.' + (url.pathname === '/' ? '/index.html' : decodeURIComponent(url.pathname)));
    if (!file.startsWith(root + sep)) throw new Error('outside root');
    const body = await readFile(file);
    res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream', 'cache-control': 'no-store' }); res.end(body);
  } catch { res.writeHead(404); res.end('not found'); }
}).listen(port, '127.0.0.1', () => console.log('http://localhost:' + port));
