import { Layout } from '@/components/Layout';
import { Markdown } from '@/components/Markdown';
import { guidesForTool } from '@/lib/guides';
import { TOOL_HELP } from '@/lib/toolHelp';
import type { Tool } from '@/lib/tools';
import { GuideList } from './Guides';

/** toolHtml comes from renderToString, because it has to match what the browser takes over. */
export function ToolPage({ tool, toolHtml }: { tool: Tool; toolHtml: string }) {
  return (
    <Layout path={tool.path}>
      <div className="wrap tool-head">
        <nav className="crumb" aria-label="Breadcrumb">
          <a href="/">All tools</a> <span aria-hidden="true">/</span> {tool.name}
        </nav>
        <h1>{tool.name}</h1>
        <p>{tool.summary}</p>
      </div>
      <div className="wrap tool" id="tool" data-tool={tool.path} dangerouslySetInnerHTML={{ __html: toolHtml }} />
      <div className="wrap help">
        <div className="prose">
          <Markdown>{TOOL_HELP[tool.path]}</Markdown>
        </div>
        <section className="faq">
          <h2>Questions</h2>
          {tool.faqs.map((faq) => (
            <div key={faq.question}>
              <h3>{faq.question}</h3>
              <p>{faq.answer}</p>
            </div>
          ))}
        </section>
        <section className="more">
          <h2>Guides</h2>
          <GuideList guides={guidesForTool(tool.path)} />
        </section>
      </div>
    </Layout>
  );
}
