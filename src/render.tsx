import type { ReactElement } from 'react';
import { renderToStaticMarkup, renderToString } from 'react-dom/server';
import { GUIDES, type Guide } from '@/lib/guides';
import { absolute, renderHead, type PageHead } from '@/lib/head';
import { SITE_NAME, SITE_URL } from '@/lib/site';
import { TOOLS, type Tool } from '@/lib/tools';
import { GuidePage, GuidesPage } from '@/pages/Guides';
import { Home } from '@/pages/Home';
import { NotFound } from '@/pages/NotFound';
import { ToolPage } from '@/pages/ToolPage';
import { TOOL_COMPONENTS } from '@/tools';

export interface Page {
  path: string;
  /** Set for pages that belong in the sitemap */
  updated?: string;
  head: PageHead;
  element: () => ReactElement;
}

const crumbs = (...items: [name: string, path: string][]) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: items.map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: absolute(path) })),
});

const latest = (dates: string[]) => dates.reduce((a, b) => (a > b ? a : b));

const toolPage = (tool: Tool): Page => ({
  path: tool.path,
  updated: tool.updated,
  head: {
    path: tool.path,
    title: tool.metaTitle,
    description: tool.metaDescription,
    image: tool.ogImage,
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'WebApplication',
        name: `${SITE_NAME} ${tool.name}`,
        url: absolute(tool.path),
        description: tool.metaDescription,
        applicationCategory: 'DeveloperApplication',
        operatingSystem: 'Any',
        browserRequirements: 'Requires JavaScript',
        isAccessibleForFree: true,
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
        featureList: tool.features,
        dateModified: tool.updated,
      },
      crumbs([SITE_NAME, '/'], [tool.name, tool.path]),
    ],
  },
  element: () => {
    const Component = TOOL_COMPONENTS[tool.path];
    return <ToolPage tool={tool} toolHtml={renderToString(<Component />)} />;
  },
});

const guidePage = (guide: Guide): Page => ({
  path: guide.path,
  updated: guide.updated,
  head: {
    path: guide.path,
    title: guide.metaTitle,
    description: guide.description,
    image: TOOLS.find((tool) => tool.path === guide.tool)!.ogImage,
    type: 'article',
    published: guide.date,
    modified: guide.updated,
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'TechArticle',
        headline: guide.title,
        description: guide.description,
        datePublished: guide.date,
        dateModified: guide.updated,
        mainEntityOfPage: absolute(guide.path),
        image: absolute(TOOLS.find((tool) => tool.path === guide.tool)!.ogImage),
        author: { '@type': 'Organization', name: SITE_NAME, url: absolute('/') },
        publisher: { '@type': 'Organization', name: SITE_NAME, url: absolute('/') },
      },
      crumbs([SITE_NAME, '/'], ['Guides', '/blog'], [guide.title, guide.path]),
    ],
  },
  element: () => <GuidePage guide={guide} />,
});

export const PAGES: Page[] = [
  {
    path: '/',
    updated: latest(TOOLS.map((tool) => tool.updated)),
    head: {
      path: '/',
      title: 'ByteToolBox: JSON, Base64, Hash, UUID, Regex & Time Tools',
      description:
        'Six developer tools that run in your browser: format JSON, encode Base64, hash text and files, generate UUIDs, test regex and convert timestamps.',
      image: '/og-image.png',
      jsonLd: [
        { '@context': 'https://schema.org', '@type': 'WebSite', name: SITE_NAME, url: absolute('/') },
        {
          '@context': 'https://schema.org',
          '@type': 'ItemList',
          itemListElement: TOOLS.map((tool, i) => ({ '@type': 'ListItem', position: i + 1, name: tool.name, url: absolute(tool.path) })),
        },
      ],
    },
    element: () => <Home />,
  },
  ...TOOLS.map(toolPage),
  {
    path: '/blog',
    updated: latest(GUIDES.map((guide) => guide.updated)),
    head: {
      path: '/blog',
      title: 'Guides to JSON, Base64, Hashing, UUIDs, Regex & Dates | ByteToolBox',
      description:
        'Practical guides for developers: fix invalid JSON, pick a hash, choose a primary key, get regex flags right, and stop date bugs in APIs.',
      image: '/og-image.png',
      jsonLd: [crumbs([SITE_NAME, '/'], ['Guides', '/blog'])],
    },
    element: () => <GuidesPage />,
  },
  ...GUIDES.map(guidePage),
];

export const NOT_FOUND: Page = {
  path: '/404',
  head: {
    path: '/404',
    title: 'Page not found | ByteToolBox',
    description: 'There is nothing at this address. Find all six developer tools and the guides here.',
    image: '/og-image.png',
    noindex: true,
  },
  element: () => <NotFound />,
};

export function renderPage(path: string) {
  const page = PAGES.find((item) => item.path === path) ?? NOT_FOUND;
  return { status: page === NOT_FOUND ? 404 : 200, head: renderHead(page.head), body: renderToStaticMarkup(page.element()) };
}

export function sitemap(): string {
  const urls = PAGES.map(
    (page) => `  <url>\n    <loc>${absolute(page.path)}</loc>\n    <lastmod>${page.updated}</lastmod>\n  </url>`
  );
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`;
}

export const robots = () => `User-agent: *\nAllow: /\n\nSitemap: ${SITE_URL}/sitemap.xml\n`;

export const llms = () =>
  [
    `# ${SITE_NAME}`,
    '',
    '> Six free developer tools that run in the browser. Input is never uploaded.',
    '',
    '## Tools',
    '',
    ...TOOLS.map((tool) => `- [${tool.name}](${absolute(tool.path)}): ${tool.summary}`),
    '',
    '## Guides',
    '',
    ...GUIDES.map((guide) => `- [${guide.title}](${absolute(guide.path)}): ${guide.description}`),
    '',
  ].join('\n');
