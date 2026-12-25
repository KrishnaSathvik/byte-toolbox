/**
 * Runs after `vite build` and `vite build --ssr`. Writes one finished HTML file per page,
 * plus 404.html, sitemap.xml, robots.txt and llms.txt, into dist/.
 */
import { mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const server = path.join(root, 'dist-server');

const { PAGES, NOT_FOUND, renderPage, sitemap, robots, llms } = await import(pathToFileURL(path.join(server, 'render.js')).href);
const template = await readFile(path.join(dist, 'index.html'), 'utf8');
const manifest = JSON.parse(await readFile(path.join(dist, '.vite/manifest.json'), 'utf8'));

const font = (await readdir(path.join(dist, 'assets'))).find((file) => file.startsWith('geist-latin-wght-normal'));
if (!font) throw new Error('The main font is missing from dist/assets');
const fontPreload = `\n    <link rel="preload" href="/assets/${font}" as="font" type="font/woff2" crossorigin>`;

for (const marker of ['<!--head-->', '<!--body-->']) {
  if (!template.includes(marker)) throw new Error(`index.html lost its ${marker} marker`);
}

/** Tell the browser about the tool's code up front, so the tool is ready sooner. */
const TOOL_FILES = {
  '/json-formatter': 'JsonFormatter',
  '/base64': 'Base64Tool',
  '/hash': 'HashGenerator',
  '/uuid': 'UuidGenerator',
  '/regex': 'RegexTester',
  '/timestamp': 'TimestampConverter',
};
function preloads(pagePath) {
  const name = TOOL_FILES[pagePath];
  if (!name) return '';
  const files = new Set();
  const visit = (key) => {
    const chunk = manifest[key];
    if (!chunk || files.has(chunk.file)) return;
    files.add(chunk.file);
    chunk.imports?.forEach(visit);
  };
  visit(`src/tools/${name}.tsx`);
  if (!files.size) throw new Error(`No built file found for ${pagePath}`);
  return [...files].map((file) => `\n    <link rel="modulepreload" crossorigin href="/${file}">`).join('');
}

async function writePage(pagePath, file) {
  const page = renderPage(pagePath);
  const html = template
    .replace('<!--head-->', () => page.head + fontPreload + preloads(pagePath))
    .replace('<!--body-->', () => page.body);
  const target = path.join(dist, file);
  await mkdir(path.dirname(target), { recursive: true });
  await writeFile(target, html);
}

for (const page of PAGES) await writePage(page.path, page.path === '/' ? 'index.html' : `${page.path.slice(1)}.html`);
await writePage(NOT_FOUND.path, '404.html');
await writeFile(path.join(dist, 'sitemap.xml'), sitemap());
await writeFile(path.join(dist, 'robots.txt'), robots());
await writeFile(path.join(dist, 'llms.txt'), llms());
await rm(path.join(dist, '.vite'), { recursive: true, force: true });
await rm(server, { recursive: true, force: true });

console.log(`Wrote ${PAGES.length} pages and 404.html`);

// Tell Bing, Yandex and others that the pages changed. Only from the live site, and never fail the build over it.
if (process.env.VERCEL_ENV === 'production') {
  const site = new URL(PAGES[0].head.path, 'https://www.bytetoolbox.com');
  const key = 'a7f3c91e4b6d28e05c1a9f47d3e8b260';
  try {
    const response = await fetch('https://api.indexnow.org/indexnow', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify({
        host: site.host,
        key,
        keyLocation: `${site.origin}/${key}.txt`,
        urlList: PAGES.map((page) => new URL(page.path, site).href),
      }),
    });
    console.log(`IndexNow answered ${response.status}`);
  } catch (error) {
    console.warn(`IndexNow could not be reached: ${error.message}`);
  }
}
