import { Layout } from '@/components/Layout';
import { TOOLS } from '@/lib/tools';

export function NotFound() {
  return (
    <Layout path="/404">
      <div className="wrap missing">
        <p className="missing-code">404</p>
        <h1>There is nothing at this address</h1>
        <p>The page may have moved. The tools are all here:</p>
        <ul>
          {TOOLS.map((tool) => (
            <li key={tool.path}>
              <a href={tool.path}>{tool.name}</a>
            </li>
          ))}
          <li>
            <a href="/blog">Guides</a>
          </li>
        </ul>
      </div>
    </Layout>
  );
}
