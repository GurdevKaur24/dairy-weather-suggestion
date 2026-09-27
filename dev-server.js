// Local test server: runs /api and /public the same way Vercel does.
// Start it with:  npm run local
// Then open:      http://localhost:3002
//
// Only for testing on your computer. Vercel doesn't use this file.

import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';

const PORT = 3002;
const PUBLIC_DIR = join(import.meta.dirname, 'public');
const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript' };

const server = http.createServer(async (req, res) => {
  // Add Vercel-style helpers: res.status() and res.json()
  res.status = (code) => { res.statusCode = code; return res; };
  res.json = (body) => { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(body, null, 2)); return res; };

  const path = new URL(req.url, `http://${req.headers.host}`).pathname;
  const api = path.match(/^\/api\/([a-z0-9-]+)\/?$/i);

  try {
    if (api) {
      const { default: handler } = await import(`./api/${api[1]}.js`);
      return await handler(req, res);
    }
    // Otherwise serve a file from /public
    const file = normalize(join(PUBLIC_DIR, path === '/' ? 'index.html' : path));
    if (!file.startsWith(PUBLIC_DIR)) return res.status(403).json({ error: 'Forbidden' });
    const body = await readFile(file);
    res.setHeader('Content-Type', (TYPES[extname(file)] || 'application/octet-stream') + '; charset=utf-8');
    res.end(body);
  } catch (err) {
    if (err.code === 'ENOENT' || err.code === 'ERR_MODULE_NOT_FOUND') return res.status(404).json({ error: 'Not found' });
    console.error(err);
    res.status(500).json({ error: 'Server crashed. See the terminal.' });
  }
});

server.listen(PORT, () => console.log(`Open http://localhost:${PORT}  (Ctrl + C to stop)`));
