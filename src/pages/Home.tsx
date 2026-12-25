import { Layout } from '@/components/Layout';
import { GUIDES } from '@/lib/guides';
import { TOOLS } from '@/lib/tools';
import { GuideList } from './Guides';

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
              <div className="sample" aria-hidden="true">
                <code className="sample-in">{tool.sample.input}</code>
                <code className="sample-out">{tool.sample.output}</code>
              </div>
            </a>
          </li>
        ))}
        </ul>
      </div>
      <section className="wrap home-guides">
        <h2>Guides</h2>
        <GuideList guides={GUIDES} />
      </section>
    </Layout>
  );
}
