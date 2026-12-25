import type { ReactNode } from 'react';

const STRING = `"(?:[^"\\\\\\n]|\\\\.)*"`;
const CODE = new RegExp(
  [
    `(?<comment>\\/\\/[^\\n]*|\\/\\*[\\s\\S]*?\\*\\/)`,
    `(?<string>${STRING}|'(?:[^'\\\\\\n]|\\\\.)*'|\`(?:[^\`\\\\]|\\\\.)*\`)`,
    `(?<word>\\b(?:const|let|var|function|return|if|else|for|of|in|new|await|async|import|from|export|throw|try|catch|class|typeof|true|false|null|undefined)\\b)`,
    `(?<number>\\b\\d[\\d_]*(?:\\.\\d+)?n?\\b)`,
  ].join('|'),
  'g'
);
const SHELL = new RegExp(`(?<comment>(?:^|(?<=\\s))#[^\\n]*)|(?<string>${STRING}|'[^'\\n]*')`, 'gm');
const SQL = /(?<comment>--[^\n]*)|(?<string>'[^'\n]*')|(?<word>\b(?:SELECT|FROM|WHERE|CREATE|TABLE|INDEX|PRIMARY|KEY|DEFAULT|INSERT|INTO|VALUES|ON|NOT|NULL|UNIQUE|ALTER|ADD|COLUMN|UPDATE|SET|AND|OR|ORDER|BY|LIMIT)\b)/g;
const JSON_TOKENS = new RegExp(`(?<key>${STRING}(?=\\s*:))|(?<string>${STRING})|(?<word>\\b(?:true|false|null)\\b)|(?<number>-?\\b\\d[\\d.eE+-]*)`, 'g');

const GRAMMARS: Record<string, RegExp> = {
  json: JSON_TOKENS,
  javascript: CODE,
  typescript: CODE,
  js: CODE,
  ts: CODE,
  bash: SHELL,
  sh: SHELL,
  python: new RegExp(`(?<comment>#[^\\n]*)|(?<string>${STRING}|'[^'\\n]*')|(?<word>\\b(?:import|from|def|return|with|as|for|in|if|else|while|print|True|False|None)\\b)`, 'g'),
  sql: SQL,
};

/** Splits code into colored spans. Good enough for short snippets and JSON, and small enough to ship. */
export function highlight(code: string, language = ''): ReactNode {
  const grammar = GRAMMARS[language.toLowerCase()];
  if (!grammar) return code;
  const nodes: ReactNode[] = [];
  let last = 0;
  for (const match of code.matchAll(grammar)) {
    const kind = Object.entries(match.groups ?? {}).find(([, value]) => value !== undefined)?.[0];
    if (!match[0]) continue;
    if (match.index > last) nodes.push(code.slice(last, match.index));
    nodes.push(
      <span key={match.index} className={`t-${kind}`}>
        {match[0]}
      </span>
    );
    last = match.index + match[0].length;
  }
  nodes.push(code.slice(last));
  return nodes;
}
