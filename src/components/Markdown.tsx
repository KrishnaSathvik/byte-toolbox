import { isValidElement, type ReactNode } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { highlight } from '@/lib/highlight';

const textOf = (node: ReactNode): string => {
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(textOf).join('');
  if (isValidElement<{ children?: ReactNode }>(node)) return textOf(node.props.children);
  return '';
};

export const slugify = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

/** Only used while the site is being built, so none of the Markdown code reaches visitors. */
export function Markdown({ children }: { children: string }) {
  return (
    <ReactMarkdown
      remarkPlugins={[remarkGfm]}
      components={{
        h2: ({ children }) => <h2 id={slugify(textOf(children))}>{children}</h2>,
        pre: ({ children }) => {
          const code = isValidElement<{ className?: string; children?: ReactNode }>(children) ? children.props : {};
          const language = /language-(\S+)/.exec(code.className ?? '')?.[1] ?? '';
          return (
            <div className="snippet-box">
              <pre tabIndex={0}>
                <code>{highlight(textOf(code.children).replace(/\n$/, ''), language)}</code>
              </pre>
            </div>
          );
        },
        table: ({ children }) => (
          <div className="table-box" tabIndex={0} role="group" aria-label="Table">
            <table>{children}</table>
          </div>
        ),
      }}
    >
      {children}
    </ReactMarkdown>
  );
}
