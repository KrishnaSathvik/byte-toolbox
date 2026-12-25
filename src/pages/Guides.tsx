import { Layout } from '@/components/Layout';
import { Markdown } from '@/components/Markdown';
import { GUIDES, getGuide, type Guide } from '@/lib/guides';
import { getTool } from '@/lib/tools';

const longDate = (iso: string) =>
  new Intl.DateTimeFormat('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' }).format(new Date(iso));

/** Keeps names such as SHA-256 on one line. */
export const guideTitle = (text: string) =>
  text.split(/(SHA-\d+|UTF-8|ISO 8601)/).map((part, i) => (i % 2 ? <span key={i} className="keep">{part}</span> : part));

export function GuideList({ guides, summaries = false }: { guides: Guide[]; summaries?: boolean }) {
  return (
    <ul className={summaries ? 'guide-list guide-list-full' : 'guide-list'}>
      {guides.map((guide) => (
        <li key={guide.slug}>
          <a href={guide.path}>
            <span className="guide-topic">{guide.topic}</span>
            <span className="guide-title">{guideTitle(guide.title)}</span>
            {summaries && <span className="guide-text">{guide.summary}</span>}
          </a>
        </li>
      ))}
    </ul>
  );
}

export function GuidesPage() {
  return (
    <Layout path="/blog">
      <div className="wrap page-head">
        <h1>Guides</h1>
        <p>Short answers to the problems behind the tools, with code you can copy.</p>
      </div>
      <div className="wrap">
        <GuideList guides={GUIDES} summaries />
      </div>
    </Layout>
  );
}

export function GuidePage({ guide }: { guide: Guide }) {
  const tool = getTool(guide.tool)!;
  return (
    <Layout path={guide.path}>
      <article className="wrap guide">
        <header className="guide-head">
          <p className="crumb">
            <a href="/blog">Guides</a> <span aria-hidden="true">/</span> {guide.topic}
          </p>
          <h1>{guideTitle(guide.title)}</h1>
          <p className="guide-date">
            Updated <time dateTime={guide.updated}>{longDate(guide.updated)}</time>
          </p>
        </header>
        <div className="prose">
          <Markdown>{guide.body}</Markdown>
        </div>
        <aside className="guide-side">
          <a className="tool-card" href={tool.path}>
            <span>Open the tool</span>
            <strong>{tool.name}</strong>
            <p>{tool.summary}</p>
          </a>
          <h2>Read next</h2>
          <GuideList guides={guide.related.map((slug) => getGuide(slug)!)} />
        </aside>
      </article>
    </Layout>
  );
}
