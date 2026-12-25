/**
 * A strict JSON parser that keeps every key, string and number exactly as written.
 *
 * JSON.parse + JSON.stringify would drop duplicate keys, move integer-like keys to the front
 * and round long numbers. Working from the original text avoids all three, and it lets every
 * browser report the same line and column for an error.
 */

export type JsonNode =
  | { type: 'value'; raw: string }
  | { type: 'array'; items: JsonNode[] }
  | { type: 'object'; members: { key: string; value: JsonNode }[] };

export class JsonError extends Error {
  constructor(
    message: string,
    readonly position: number
  ) {
    super(message);
  }
}

const NUMBER = /-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/y;
const LITERAL = /true|false|null/y;
const WORD = /[\w$-]+/y;

export function parseJson(text: string): JsonNode {
  let i = 0;

  const fail = (message: string, position = i): never => {
    throw new JsonError(message, position);
  };

  const skipSpace = () => {
    for (;;) {
      const c = text.charCodeAt(i);
      if (c === 32 || c === 10 || c === 13 || c === 9) i++;
      else break;
    }
    if (text[i] === '/' && (text[i + 1] === '/' || text[i + 1] === '*')) fail('JSON does not allow comments');
  };

  const take = (re: RegExp) => {
    re.lastIndex = i;
    const match = re.exec(text);
    if (match) i += match[0].length;
    return match?.[0];
  };

  const readString = (): string => {
    const start = i;
    i++;
    for (;;) {
      if (i >= text.length) fail('This string never closes', start);
      const c = text.charCodeAt(i);
      if (c === 34) {
        i++;
        return text.slice(start, i);
      }
      if (c === 92) {
        const next = text[i + 1];
        if (next === 'u') {
          if (!/^[0-9a-fA-F]{4}$/.test(text.slice(i + 2, i + 6))) fail('\\u needs four hex digits');
          i += 6;
        } else if (next !== undefined && '"\\/bfnrt'.includes(next)) {
          i += 2;
        } else {
          fail(next === undefined ? 'This string never closes' : `\\${next} is not a valid escape in JSON`);
        }
      } else if (c === 10 || c === 13) {
        fail('This string is not closed before the end of the line', start);
      } else if (c < 32) {
        fail('Control characters such as tabs must be escaped inside a string');
      } else {
        i++;
      }
    }
  };

  const readValue = (): JsonNode => {
    skipSpace();
    const c = text[i];
    if (c === undefined) return fail('The JSON ends too early: a value is missing');
    if (c === '{') return readObject();
    if (c === '[') return readArray();
    if (c === '"') return { type: 'value', raw: readString() };
    if (c === "'") return fail('Strings need double quotes, not single quotes');
    if (c === ',') return fail('There is a comma where a value should be');
    if (c === '}' || c === ']') return fail(`There is a ${c} where a value should be`);

    const start = i;
    const number = take(NUMBER);
    if (number !== undefined) {
      if (/[\w.+-]/.test(text[i] ?? '')) {
        if (/^-?0$/.test(number) && /\d/.test(text[i])) fail('Numbers cannot start with 0', start);
        fail('This number is not written the way JSON allows', start);
      }
      return { type: 'value', raw: number };
    }
    const literal = take(LITERAL);
    if (literal !== undefined && !/[\w$]/.test(text[i] ?? '')) return { type: 'value', raw: literal };
    i = start;
    const word = take(WORD);
    if (word) {
      if (/^(True|False|None)$/.test(word)) fail(`${word} is Python. JSON uses true, false and null`, start);
      if (/^-?(NaN|Infinity|undefined)$/.test(word)) fail(`${word} does not exist in JSON. Use null`, start);
      fail(`"${word.slice(0, 30)}" is not a JSON value. Text needs double quotes`, start);
    }
    return fail(`${c} is not expected here`, start);
  };

  const readArray = (): JsonNode => {
    const open = i;
    const items: JsonNode[] = [];
    i++;
    skipSpace();
    if (text[i] === ']') {
      i++;
      return { type: 'array', items };
    }
    for (;;) {
      items.push(readValue());
      skipSpace();
      const c = text[i];
      if (c === ',') {
        const comma = i;
        i++;
        skipSpace();
        if (text[i] === ']') fail('Remove this trailing comma', comma);
      } else if (c === ']') {
        i++;
        return { type: 'array', items };
      } else if (c === undefined) {
        fail('This [ never closes', open);
      } else {
        fail('A comma or ] is missing before this');
      }
    }
  };

  const readObject = (): JsonNode => {
    const open = i;
    const members: { key: string; value: JsonNode }[] = [];
    i++;
    skipSpace();
    if (text[i] === '}') {
      i++;
      return { type: 'object', members };
    }
    for (;;) {
      skipSpace();
      if (text[i] === undefined) fail('This { never closes', open);
      if (text[i] === "'") fail('Keys need double quotes, not single quotes');
      if (text[i] !== '"') fail('Keys need double quotes');
      const key = readString();
      skipSpace();
      if (text[i] !== ':') fail('A colon is missing after this key');
      i++;
      members.push({ key, value: readValue() });
      skipSpace();
      const c = text[i];
      if (c === ',') {
        const comma = i;
        i++;
        skipSpace();
        if (text[i] === '}') fail('Remove this trailing comma', comma);
      } else if (c === '}') {
        i++;
        return { type: 'object', members };
      } else if (c === undefined) {
        fail('This { never closes', open);
      } else {
        fail('A comma or } is missing before this');
      }
    }
  };

  if (text.charCodeAt(0) === 0xfeff) i = 1;
  const root = readValue();
  skipSpace();
  if (i < text.length) fail('There is extra text after the JSON ends');
  return root;
}

export function printJson(root: JsonNode, indent: string, sortKeys = false): string {
  const out: string[] = [];
  const newline = (depth: number) => {
    if (indent) out.push('\n', indent.repeat(depth));
  };
  const write = (node: JsonNode, depth: number) => {
    if (node.type === 'value') {
      out.push(node.raw);
    } else if (node.type === 'array') {
      if (!node.items.length) {
        out.push('[]');
        return;
      }
      out.push('[');
      node.items.forEach((item, n) => {
        if (n) out.push(',');
        newline(depth + 1);
        write(item, depth + 1);
      });
      newline(depth);
      out.push(']');
    } else {
      if (!node.members.length) {
        out.push('{}');
        return;
      }
      const members = sortKeys
        ? node.members
            .map((member) => ({ ...member, name: JSON.parse(member.key) as string }))
            .sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0))
        : node.members;
      out.push('{');
      members.forEach((member, n) => {
        if (n) out.push(',');
        newline(depth + 1);
        out.push(member.key, indent ? ': ' : ':');
        write(member.value, depth + 1);
      });
      newline(depth);
      out.push('}');
    }
  };
  write(root, 0);
  return out.join('');
}

export interface JsonProblem {
  message: string;
  position: number;
  line: number;
  column: number;
  /** The line the error is on, shortened around the error, and where in it the error sits */
  snippet: string;
  caret: number;
}

export function describeProblem(text: string, error: JsonError): JsonProblem {
  const position = Math.min(error.position, text.length);
  const lineStart = text.lastIndexOf('\n', position - 1) + 1;
  const nextBreak = text.indexOf('\n', position);
  const lineEnd = nextBreak === -1 ? text.length : nextBreak;
  const from = Math.max(lineStart, position - 30);
  return {
    message: error.message,
    position,
    line: text.slice(0, lineStart).split('\n').length,
    column: position - lineStart + 1,
    snippet: text.slice(from, Math.min(lineEnd, position + 30)).replace(/\t/g, ' ').replace(/\r$/, ''),
    caret: position - from,
  };
}

export type JsonResult =
  | { ok: true; output: string; unsafeNumber?: { written: string; read: string } }
  | { ok: false; problem: JsonProblem };

export function formatJson(text: string, indent: string, sortKeys = false): JsonResult {
  try {
    const root = parseJson(text);
    return { ok: true, output: printJson(root, indent, sortKeys), unsafeNumber: findUnsafeInteger(root) };
  } catch (error) {
    if (error instanceof JsonError) return { ok: false, problem: describeProblem(text, error) };
    if (error instanceof RangeError) {
      return { ok: false, problem: describeProblem(text, new JsonError('This JSON is nested too deeply to format', 0)) };
    }
    throw error;
  }
}

/** The first integer that JavaScript would read as a different number. */
export function findUnsafeInteger(root: JsonNode): { written: string; read: string } | undefined {
  const stack: JsonNode[] = [root];
  while (stack.length) {
    const node = stack.pop()!;
    if (node.type === 'array') for (let n = node.items.length - 1; n >= 0; n--) stack.push(node.items[n]);
    else if (node.type === 'object') for (let n = node.members.length - 1; n >= 0; n--) stack.push(node.members[n].value);
    else if (/^-?\d{16,}$/.test(node.raw) && BigInt(Number(node.raw)) !== BigInt(node.raw)) {
      return { written: node.raw, read: BigInt(Number(node.raw)).toString() };
    }
  }
  return undefined;
}
