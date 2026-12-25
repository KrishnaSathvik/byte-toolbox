/**
 * Serves dist/ the way Vercel does: the redirects, headers and clean addresses in vercel.json,
 * and 404.html with a real 404 status. `npm run build && npm run preview`, then open the printed address.
 */
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.resolve(process.env.DIST ?? path.join(root, 'dist'));
const port = Number(process.env.PORT ?? 4173);
const config = JSON.parse(await readFile(path.join(root, 'vercel.json'), 'utf8'));

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.xml': 'application/xml',
  '.txt': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
};

const read = (file) => readFile(file).catch(() => null);

createServer(async (request, response) => {
  const url = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
  const redirect = config.redirects.find((rule) => rule.source === url);
  const clean = url.endsWith('.html') ? url.slice(0, -5).replace(/\/index$/, '/') : url.length > 1 ? url.replace(/\/$/, '') : url;
  if (redirect || clean !== url) {
    response.writeHead(308, { Location: redirect ? redirect.destination : clean }).end();
    return;
  }
  for (const rule of config.headers) {
    if (new RegExp(`^${rule.source}$`).test(url)) rule.headers.forEach(({ key, value }) => response.setHeader(key, value));
  }
  const file = path.join(dist, url === '/' ? 'index.html' : url);
  if (!file.startsWith(dist)) {
    response.writeHead(400).end();
    return;
  }
  const found = path.extname(file) ? [file] : [file, `${file}.html`];
  for (const candidate of found) {
    const body = await read(candidate);
    if (body) {
      response.writeHead(200, { 'Content-Type': TYPES[path.extname(candidate)] ?? 'application/octet-stream' }).end(body);
      return;
    }
  }
  response.writeHead(404, { 'Content-Type': TYPES['.html'] }).end(await read(path.join(dist, '404.html')));
}).listen(port, () => console.log(`http://localhost:${port}`));
