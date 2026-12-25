// @vitest-environment node
import vm from 'node:vm';
import { describe, expect, it } from 'vitest';
import { GUIDES } from '@/lib/guides';
import { TOOL_HELP } from '@/lib/toolHelp';

/** Runs every sample line that shows its result, as in `btoa('Hi'); // "SGk="`, and compares the two. */
function checkSamples(markdown: string): number {
  const context = vm.createContext({ Buffer, btoa, atob, TextEncoder, TextDecoder, URL });
  let checked = 0;
  for (const [, code] of markdown.matchAll(/```javascript\n([\s\S]*?)```/g)) {
    if (/^import |await |^return /m.test(code)) continue;
    let pending = '';
    for (const line of code.split('\n')) {
      const claim = /^(.*;) \/\/ (true|false|\d+|"[^"]*"|\[.*\]|\w+Error)$/.exec(line);
      if (claim) {
        let result: unknown;
        try {
          result = vm.runInContext(claim[1], context);
        } catch (error) {
          result = (error as Error).name;
        }
        const shown = typeof result === 'string' && !claim[2].startsWith('"') ? result : JSON.stringify(result);
        expect(shown, line).toBe(claim[2]);
        checked++;
        continue;
      }
      pending += `${line}\n`;
      try {
        new vm.Script(pending);
      } catch {
        continue; // The statement goes on in the next line.
      }
      if (!pending.includes('(a+)+')) {
        try {
          vm.runInContext(pending, context);
        } catch (error) {
          // Lines such as "crypto.randomUUID()" or "body" need things this sandbox leaves out.
          if ((error as Error).name !== 'ReferenceError') throw error;
        }
      }
      pending = '';
    }
    expect(pending.trim(), 'unfinished sample').toBe('');
  }
  return checked;
}

describe('code samples', () => {
  it('give the results they show', () => {
    const total = [...GUIDES.map((guide) => guide.body), ...Object.values(TOOL_HELP)].reduce((sum, text) => sum + checkSamples(text), 0);
    expect(total).toBeGreaterThan(35);
  });
});

describe('guide details', () => {
  it.each(GUIDES.map((guide) => [guide.slug, guide] as const))('%s', (_slug, guide) => {
    expect(guide.related.map((slug) => GUIDES.some((other) => other.slug === slug))).not.toContain(false);
    expect(guide.related).not.toContain(guide.slug);
    expect(guide.updated >= guide.date).toBe(true);
    expect(guide.body.replace(/```[\s\S]*?```/g, '')).not.toMatch(/^# /m);
    expect(guide.body.match(/```/g)?.length ?? 0).toSatisfy((n: number) => n % 2 === 0);
  });
});
