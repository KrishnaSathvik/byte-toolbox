export const MAX_MATCHES = 1000;

export interface RegexMatch {
  index: number;
  text: string;
  groups: { name: string; text: string | undefined }[];
}

export type RegexResult =
  | { status: 'ok'; matches: RegexMatch[]; capped: boolean }
  | { status: 'invalid'; message: string }
  | { status: 'timeout' };

export interface RegexJob {
  id: number;
  pattern: string;
  flags: string;
  text: string;
}

export function runRegex({ pattern, flags, text }: Omit<RegexJob, 'id'>): RegexResult {
  let regex: RegExp;
  try {
    regex = new RegExp(pattern, flags);
  } catch (error) {
    // Browsers prefix this with "Invalid regular expression: /…/flags:", which the page already shows.
    const message = (error as Error).message.replace(/^Invalid regular expression:\s*/i, '');
    const reason = message.slice(message.lastIndexOf('/') + 1).replace(/^[a-z]*:\s*/i, '');
    return { status: 'invalid', message: reason || message };
  }
  const matches: RegexMatch[] = [];
  const repeat = regex.global;
  for (;;) {
    const found = regex.exec(text);
    if (!found) break;
    if (matches.length === MAX_MATCHES) return { status: 'ok', matches, capped: true };
    const names = nameGroups(pattern, found.length - 1);
    matches.push({
      index: found.index,
      text: found[0],
      groups: found.slice(1).map((value, i) => ({ name: names[i], text: value })),
    });
    if (!repeat) break;
    if (found[0] === '') {
      // Step past an empty match, by a whole character when u is on.
      const step = regex.unicode && (text.codePointAt(regex.lastIndex) ?? 0) > 0xffff ? 2 : 1;
      regex.lastIndex += step;
    }
  }
  return { status: 'ok', matches, capped: false };
}

/** Labels for each capture group: its name when it has one, its number otherwise. */
function nameGroups(pattern: string, count: number): string[] {
  const names: string[] = [];
  let inClass = false;
  for (let i = 0; i < pattern.length && names.length < count; i++) {
    const c = pattern[i];
    if (c === '\\') i++;
    else if (c === '[') inClass = true;
    else if (c === ']') inClass = false;
    else if (c === '(' && !inClass) {
      if (pattern[i + 1] !== '?') names.push(String(names.length + 1));
      else {
        const name = /^\(\?<([^=!>][^>]*)>/.exec(pattern.slice(i));
        if (name) names.push(name[1]);
      }
    }
  }
  while (names.length < count) names.push(String(names.length + 1));
  return names;
}
