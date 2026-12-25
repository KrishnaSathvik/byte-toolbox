import { describe, expect, it } from 'vitest';
import { MAX_MATCHES, runRegex } from '../regex';

const matches = (pattern: string, flags: string, text: string) => {
  const result = runRegex({ pattern, flags, text });
  if (result.status !== 'ok') throw new Error(result.status);
  return result.matches;
};

describe('runRegex', () => {
  it('finds one match without g and all with it', () => {
    expect(matches('\\d', '', '1 2 3')).toHaveLength(1);
    expect(matches('\\d', 'g', '1 2 3').map((m) => m.index)).toEqual([0, 2, 4]);
  });

  it('labels named and numbered groups, skipping lookarounds and classes', () => {
    const [match] = matches('(?<=v)(\\d+)[(](?:x)(?<name>\\w)(\\()?', '', 'v12(xy');
    expect(match.groups).toEqual([
      { name: '1', text: '12' },
      { name: 'name', text: 'y' },
      { name: '3', text: undefined },
    ]);
  });

  it('gets past empty matches, emoji included', () => {
    expect(matches('x*', 'gu', 'a👋').map((m) => m.index)).toEqual([0, 1, 3]);
    expect(matches('^', 'gm', 'a\nb').map((m) => m.index)).toEqual([0, 2]);
  });

  it('stops counting at the limit', () => {
    const result = runRegex({ pattern: 'a', flags: 'g', text: 'a'.repeat(MAX_MATCHES + 5) });
    expect(result).toMatchObject({ status: 'ok', capped: true });
    expect(runRegex({ pattern: 'a', flags: 'g', text: 'a'.repeat(MAX_MATCHES) })).toMatchObject({ capped: false });
  });

  it('reports a bad pattern without repeating it', () => {
    const result = runRegex({ pattern: '(', flags: 'g', text: '' });
    expect(result.status).toBe('invalid');
    if (result.status === 'invalid') expect(result.message).toMatch(/^Unterminated/i);
  });
});
