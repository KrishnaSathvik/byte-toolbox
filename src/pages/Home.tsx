import { Layout } from '@/components/Layout';
import { GUIDES, getGuide } from '@/lib/guides';
import { TOOLS } from '@/lib/tools';
import { guideTitle } from './Guides';

const HOME_GUIDES = [
  'find-and-fix-invalid-json-examples',
  'sha-256-vs-sha-512-which-hash-should-you-use',
  'unix-timestamp-to-date-developer-cheat-sheet',
  'regex-flags-javascript-developer-reference',
].map((slug) => getGuide(slug)!);

const Arrow = () => (
  <svg className="arrow" viewBox="0 0 16 16" aria-hidden="true">
    <path d="M2.5 8h11M9 3.5 13.5 8 9 12.5" />
  </svg>
);

export function Home() {
  return (
    <Layout path="/">
      <div className="wrap home-head">
        <h1>Six developer tools, ready to use</h1>
        <p>Pick one, paste, done. Everything runs in your browser and nothing you enter is uploaded.</p>
      </div>
      <div className="wrap">
        <ul className="toolbox">
        {TOOLS.map((tool) => (
          <li key={tool.path}>
            <a href={tool.path} className="drawer">
              <h2>{tool.name}</h2>
              <p>{tool.summary}</p>
              <Arrow />
            </a>
          </li>
        ))}
        </ul>
      </div>
      <section className="wrap home-guides">
        <div className="home-guides-head">
          <h2>Guides</h2>
          <a href="/blog">All {GUIDES.length} guides</a>
        </div>
        <ul className="guide-cards">
          {HOME_GUIDES.map((guide) => (
            <li key={guide.slug}>
              <a href={guide.path}>
                <h3>{guideTitle(guide.title)}</h3>
                <p>{guide.summary}</p>
                <Arrow />
              </a>
            </li>
          ))}
        </ul>
      </section>
    </Layout>
  );
}
