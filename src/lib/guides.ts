export interface Guide {
  slug: string;
  path: string;
  title: string;
  /** One short line for lists */
  summary: string;
  metaTitle: string;
  description: string;
  topic: string;
  tool: string;
  date: string;
  updated: string;
  related: string[];
  body: string;
}

/** Reads a guide file: "key: value" lines, a line with ---, then Markdown. */
export function parseGuide(slug: string, source: string): Guide {
  const split = source.indexOf('\n---\n');
  if (split === -1) throw new Error(`${slug}: the --- line after the details is missing`);
  const fields = Object.fromEntries(
    source
      .slice(0, split)
      .split('\n')
      .map((line) => {
        const colon = line.indexOf(': ');
        return [line.slice(0, colon), line.slice(colon + 2).trim()];
      })
  );
  const need = (key: string) => {
    if (!fields[key]) throw new Error(`${slug}: "${key}" is missing`);
    return fields[key] as string;
  };
  return {
    slug,
    path: `/blog/${slug}`,
    title: need('title'),
    summary: need('summary'),
    metaTitle: need('metaTitle'),
    description: need('description'),
    topic: need('topic'),
    tool: need('tool'),
    date: need('date'),
    updated: need('updated'),
    related: need('related').split(',').map((item) => item.trim()),
    body: source.slice(split + 5).trim(),
  };
}

const files = import.meta.glob('../guides/*.md', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;

/** Same order as the tools on the home page. */
const TOPICS = ['JSON', 'Base64', 'Hashing', 'UUID', 'Regex', 'Time'];

export const GUIDES: Guide[] = Object.entries(files)
  .map(([file, source]) => parseGuide(file.slice(file.lastIndexOf('/') + 1, -3), source))
  .sort((a, b) => TOPICS.indexOf(a.topic) - TOPICS.indexOf(b.topic) || a.title.localeCompare(b.title));

export const getGuide = (slug: string) => GUIDES.find((guide) => guide.slug === slug);
export const guidesForTool = (path: string) => GUIDES.filter((guide) => guide.tool === path);
