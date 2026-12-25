import { describe, expect, it } from 'vitest';
import { formatJson, parseJson } from '../json';

const problem = (text: string) => {
  const result = formatJson(text, '  ');
  if (result.ok) throw new Error(`expected an error for ${text}`);
  return result.problem;
};
const output = (text: string, indent = '  ', sort = false) => {
  const result = formatJson(text, indent, sort);
  if (!result.ok) throw new Error(result.problem.message);
  return result.output;
};

describe('formatJson', () => {
  it('prints the same layout as JSON.stringify', () => {
    const value = { a: [1, { b: [] }, 'x\n"y"'], c: {}, d: null, e: -1.5, f: [[true], [false]] };
    const text = JSON.stringify(value);
    for (const indent of ['  ', '    ', '\t']) expect(output(text, indent)).toBe(JSON.stringify(value, null, indent));
    expect(output(JSON.stringify(value, null, 4), '')).toBe(text);
  });

  it('keeps long numbers, number formats, repeated keys and key order', () => {
    const text = '{"b":9007199254740993,"10":1.0,"2":1e3,"b":2}';
    expect(output(text, '')).toBe(text);
  });

  it('warns about integers JavaScript would change', () => {
    const result = formatJson('{"id":[1,9007199254740993]}', '');
    expect(result).toMatchObject({ unsafeNumber: { written: '9007199254740993', read: '9007199254740992' } });
    expect(formatJson('{"id":9007199254740992}', '')).toMatchObject({ unsafeNumber: undefined });
  });

  it('sorts keys at every level only when asked', () => {
    expect(output('{"b":{"d":1,"c":2},"a":3}', '', true)).toBe('{"a":3,"b":{"c":2,"d":1}}');
  });

  it.each([
    ['{\n  "a": 1,\n}', 2, 9, 'trailing comma'],
    ['[1, 2,]', 1, 6, 'trailing comma'],
    ["{'a': 1}", 1, 2, 'double quotes'],
    ['{a: 1}', 1, 2, 'double quotes'],
    ['{\n  "host": "x"\n  "port": 1\n}', 3, 3, 'comma'],
    ['{"a" 1}', 1, 6, 'colon'],
    ['{"a": True}', 1, 7, 'Python'],
    ['{"a": NaN}', 1, 7, 'null'],
    ['{"a": 007}', 1, 7, 'start with 0'],
    ['{"a": 1.}', 1, 7, 'number'],
    ['{"a": "C:\\d"}', 1, 10, 'not a valid escape'],
    ['{"a": "one\ntwo"}', 1, 7, 'end of the line'],
    ['// hi\n{}', 1, 1, 'comments'],
    ['{"a": [1, 2}', 1, 12, ']'],
    ['{"a": 1', 1, 1, 'never closes'],
    ['{} {}', 1, 4, 'extra text'],
    ['', 1, 1, 'too early'],
  ])('explains %j', (text, line, column, words) => {
    const found = problem(text);
    expect(found.message).toContain(words);
    expect([found.line, found.column]).toEqual([line, column]);
  });

  it('points the caret at the error in a long line', () => {
    const found = problem(`{"a": "${'x'.repeat(200)}", b: 1}`);
    expect(found.snippet[found.caret]).toBe('b');
    expect(found.snippet.length).toBeLessThan(70);
  });

  it('says so when the nesting is too deep', () => {
    expect(problem('['.repeat(200_000)).message).toContain('nested too deeply');
  });

  it('accepts and rejects exactly what JSON.parse does', () => {
    const pieces = ['{', '}', '[', ']', ',', ':', '"a"', '1', '-', '0', '.5', 'e1', 'true', 'null', ' ', '\n', '"\\u00e9"', '\\', '"', '\t', 'x'];
    let seed = 7;
    const random = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
    const accepts = (read: (text: string) => unknown, text: string) => {
      try {
        read(text);
        return true;
      } catch {
        return false;
      }
    };
    let valid = 0;
    for (let n = 0; n < 60_000; n++) {
      const text = Array.from({ length: 1 + Math.floor(random() * 7) }, () => pieces[Math.floor(random() * pieces.length)]).join('');
      const expected = accepts(JSON.parse, text);
      if (accepts(parseJson, text) !== expected) throw new Error(`disagrees with JSON.parse on ${JSON.stringify(text)}`);
      if (expected) {
        valid++;
        expect(JSON.parse(output(text))).toEqual(JSON.parse(text));
      }
    }
    expect(valid).toBeGreaterThan(500);
  });
});
