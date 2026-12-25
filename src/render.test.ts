// @vitest-environment node
import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { GUIDES } from './lib/guides';
import { TOOLS } from './lib/tools';
import { PAGES, llms, renderPage, robots, sitemap } from './render';

const vercel = JSON.parse(readFileSync('vercel.json', 'utf8')) as { redirects: { source: string; destination: string; permanent: boolean }[]; rewrites?: unknown };
const paths = PAGES.map((page) => page.path);
const words = (html: string) => html.replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length;
const links = (html: string) => [...html.matchAll(/<a [^>]*href="([^"]+)"/g)].map((match) => match[1]);

describe('every page', () => {
  it('has its own title, description and address', () => {
    for (const pick of ['title', 'description'] as const) {
      const values = PAGES.map((page) => page.head[pick]);
      expect(new Set(values).size).toBe(values.length);
    }
    for (const page of PAGES) {
      expect(page.head.path).toBe(page.path);
      expect(page.head.title.length, page.head.title).toBeLessThanOrEqual(70);
      expect(page.head.description.length, page.path).toBeGreaterThanOrEqual(110);
      expect(page.head.description.length, page.path).toBeLessThanOrEqual(160);
      expect(existsSync(`public${page.head.image}`), page.head.image).toBe(true);
    }
  });

  it.each(paths)('%s is complete in its HTML', (path) => {
    const { status, head, body } = renderPage(path);
    expect(status).toBe(200);
    expect(body.match(/<h1/g)).toHaveLength(1);
    expect(head).toContain(`<link rel="canonical" href="https://www.bytetoolbox.com${path}">`);
    expect(head).not.toContain('noindex');
    for (const [, json] of head.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)) JSON.parse(json);
    if (path !== '/' && path !== '/blog') expect(words(body)).toBeGreaterThan(400);
  });

  it('only links to pages that exist', () => {
    for (const path of [...paths, '/nothing-here']) {
      for (const href of links(renderPage(path).body)) {
        if (href.startsWith('/')) expect(paths, `${path} links to ${href}`).toContain(href);
        else expect(href).toMatch(/^(https:\/\/|#main$)/);
      }
    }
  });

  it('does not mention the pages that were removed', () => {
    for (const path of paths) expect(renderPage(path).body).not.toMatch(/href="\/(about|privacy|terms|faq|comparisons)"/);
  });
});

it('the home page opens every tool, four guides and the full list', () => {
  const { body } = renderPage('/');
  const home = links(body);
  for (const tool of TOOLS) expect(home).toContain(tool.path);
  expect(home.filter((href) => href.startsWith('/blog/'))).toHaveLength(4);
  expect(body.replace(/<[^>]+>|<!-- -->/g, '')).toContain(`All ${GUIDES.length} guides`);
});

it('the guides page opens every guide', () => {
  const list = links(renderPage('/blog').body);
  for (const guide of GUIDES) expect(list).toContain(guide.path);
});

it('every page links the two other sites in the footer', () => {
  for (const path of paths) expect(links(renderPage(path).body)).toEqual(expect.arrayContaining(['https://www.textcraft.dev/', 'https://www.securetools.dev/']));
});

it('tool pages include the working tool and its answers', () => {
  for (const tool of TOOLS) {
    const { body } = renderPage(tool.path);
    expect(body).toContain(`data-tool="${tool.path}"`);
    expect(body).toMatch(/<(textarea|input|button)/);
    expect(body).toContain('<a href="/">All tools</a>');
    for (const faq of tool.faqs) expect(body).toContain('<h3>' + faq.question.replace(/"/g, '&quot;') + '</h3>');
  }
});

it('unknown addresses get a real 404 that search engines skip', () => {
  const page = renderPage('/nothing-here');
  expect(page.status).toBe(404);
  expect(page.head).toContain('noindex');
  expect(page.head).not.toContain('canonical');
  expect(vercel.rewrites).toBeUndefined();
});

describe('redirects', () => {
  it('sends every removed address to a live page in one step', () => {
    const removed = [
      '/about', '/privacy', '/terms', '/faq', '/comparisons',
      '/blog/json-performance-large-applications', '/blog/base64-unicode-utf8-encoding-pitfalls',
      '/blog/timestamp-management-distributed-systems', '/blog/md5-sha1-password-hashing-security',
      '/blog/mastering-regular-expressions-guide', '/blog/modern-javascript-es6-features', '/blog/privacy-first-developer-tools',
    ];
    const sources = vercel.redirects.map((rule) => rule.source);
    for (const path of removed) expect(sources).toContain(path);
    for (const rule of vercel.redirects) {
      expect(rule.permanent).toBe(true);
      expect(paths).not.toContain(rule.source);
      expect(paths).toContain(rule.destination);
    }
  });
});

describe('files for search engines', () => {
  it('lists each page once in the sitemap, with its real date', () => {
    const xml = sitemap();
    expect([...xml.matchAll(/<loc>https:\/\/www\.bytetoolbox\.com(.*?)<\/loc>/g)].map((match) => match[1])).toEqual(paths);
    for (const guide of GUIDES) expect(xml).toContain(`${guide.slug}</loc>\n    <lastmod>${guide.updated}</lastmod>`);
  });

  it('allows crawling and points to the sitemap', () => {
    expect(robots()).toContain('Allow: /');
    expect(robots()).toContain('Sitemap: https://www.bytetoolbox.com/sitemap.xml');
    for (const item of [...TOOLS, ...GUIDES]) expect(llms()).toContain(item.path);
  });
});
