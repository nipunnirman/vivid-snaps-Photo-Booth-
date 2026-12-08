// Local dev server: `npm run dev` → http://localhost:3000
// (Vercel does not use this file; it serves /public and runs /api/*.js itself.)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

// Load .env (MONGODB_URI, ADMIN_PIN…) before the API modules read process.env
try {
  for (const line of fs.readFileSync('.env', 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
    if (m && !(m[1] in process.env)) process.env[m[1]] = m[2].replace(/^(['"])(.*)\1$/, '$2');
  }
} catch { /* no .env file: fine */ }

const { default: people } = await import('./api/people.js');
const { default: claim } = await import('./api/claim.js');
const { default: admin } = await import('./api/admin.js');

const routes = { '/api/people': people, '/api/claim': claim, '/api/admin': admin };
const PUBLIC = path.join(process.cwd(), 'public');
const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon' };
const PORT = process.env.PORT || 3000;

http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  const handler = routes[url.pathname];
  if (handler) return handler(req, res);

  let file = path.join(PUBLIC, path.normalize(url.pathname));
  if (!file.startsWith(PUBLIC)) { res.statusCode = 403; return res.end(); }
  if (url.pathname === '/') file = path.join(PUBLIC, 'index.html');
  else if (!path.extname(file)) file += '.html'; // clean URLs: /admin → admin.html
  fs.readFile(file, (err, data) => {
    if (err) { res.statusCode = 404; return res.end('Not found'); }
    res.setHeader('Content-Type', (TYPES[path.extname(file)] || 'application/octet-stream') + '; charset=utf-8');
    res.end(data);
  });
}).listen(PORT, () => console.log(`Photo booth running → http://localhost:${PORT}  (admin: /admin)  storage: ${process.env.MONGODB_URI ? 'MongoDB' : 'local JSON file'}`));
