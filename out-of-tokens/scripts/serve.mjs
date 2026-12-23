import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';

// Local development server. Only plain relative paths inside the project are served.
const base = new URL('../', import.meta.url), port = Number(process.env.PORT) || 5173;
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.png': 'image/png' };

createServer(async (req, res) => {
  const path = req.url.split('?')[0].slice(1) || 'index.html';
  if (!/^[\w./-]+$/.test(path) || path.includes('..')) { res.writeHead(400).end(); return; }
  try {
    const data = await readFile(new URL(path, base));
    res.writeHead(200, { 'content-type': types[extname(path)] || 'application/octet-stream', 'cache-control': 'no-store' }).end(data);
  } catch { res.writeHead(404).end('Not found'); }
}).listen(port, '127.0.0.1', () => console.log(`OUT OF TOKENS: http://localhost:${port}/`));
