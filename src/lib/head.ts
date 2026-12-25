import { SITE_NAME, SITE_URL } from './site';

export interface PageHead {
  path: string;
  title: string;
  description: string;
  image: string;
  type?: 'website' | 'article';
  published?: string;
  modified?: string;
  noindex?: boolean;
  jsonLd?: object[];
}

const escapeHtml = (text: string) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export const absolute = (path: string) => (path === '/' ? `${SITE_URL}/` : `${SITE_URL}${path}`);

/** The only place that writes titles, descriptions, canonical links and share cards. */
export function renderHead(page: PageHead): string {
  const meta = (key: 'name' | 'property', name: string, content: string) =>
    `<meta ${key}="${name}" content="${escapeHtml(content)}">`;
  const url = absolute(page.path);
  const tags = [
    `<title>${escapeHtml(page.title)}</title>`,
    meta('name', 'description', page.description),
    ...(page.noindex ? [meta('name', 'robots', 'noindex')] : [`<link rel="canonical" href="${url}">`, meta('property', 'og:url', url)]),
    meta('property', 'og:site_name', SITE_NAME),
    meta('property', 'og:type', page.type ?? 'website'),
    meta('property', 'og:title', page.title),
    meta('property', 'og:description', page.description),
    meta('property', 'og:image', absolute(page.image)),
    meta('property', 'og:image:width', '1200'),
    meta('property', 'og:image:height', '630'),
    meta('name', 'twitter:card', 'summary_large_image'),
    ...(page.published ? [meta('property', 'article:published_time', page.published)] : []),
    ...(page.modified ? [meta('property', 'article:modified_time', page.modified)] : []),
    ...(page.jsonLd ?? []).map(
      (data) => `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`
    ),
  ];
  return tags.join('\n    ');
}
