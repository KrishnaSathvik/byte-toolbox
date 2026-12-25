title: JavaScript regex: flags, syntax and patterns that work
summary: A cheat sheet, tested patterns and common mistakes.
metaTitle: JavaScript Regex Flags and Syntax Cheat Sheet | ByteToolBox
description: What the g, i, m, s, u, y, d and v regex flags do in JavaScript, a syntax cheat sheet, tested patterns, and the mistakes behind slow or missing matches.
topic: Regex
tool: /regex
date: 2026-06-24
updated: 2026-12-25
related: find-and-fix-invalid-json-examples, generate-uuid-v4-api-database-keys
---
A flag changes how the whole pattern behaves, and a missing one is behind many patterns that "don't work". Try the examples in the [Regex Tester](/regex), where you can switch flags on and off and watch the matches change.

## The flags

| Flag | Name | What it does |
|---|---|---|
| `g` | global | Finds every match, not only the first |
| `i` | ignore case | `a` also matches `A` |
| `m` | multiline | `^` and `$` match at every line |
| `s` | dot all | `.` also matches line breaks |
| `u` | unicode | Treats emoji as one character and allows `\p{…}` |
| `y` | sticky | Matches only at `lastIndex` |
| `d` | indices | Adds the start and end of each group |
| `v` | unicode sets | Like `u`, with set operations inside `[…]` |

You can combine them, except `u` and `v`.

```javascript
'id-1 id-2'.match(/id-\d/)[0]; // "id-1"
'id-1 id-2'.match(/id-\d/g); // ["id-1","id-2"]
/^error/m.test('ok\nerror'); // true
/a.c/.test('a\nc'); // false
/a.c/s.test('a\nc'); // true
/^.$/.test('👋'); // false
/^.$/u.test('👋'); // true
```

## The g flag remembers where it was

A regex with `g` or `y` keeps a `lastIndex`. Call `test` twice on the same one and it carries on from there.

```javascript
const re = /cat/g;
re.test('cat'); // true
re.test('cat'); // false
```

Leave `g` off when you only want a yes or no.

## Syntax in one table

| Pattern | Matches |
|---|---|
| `\d` `\w` `\s` | A digit, a letter, digit or underscore, any whitespace |
| `\D` `\W` `\S` | The opposite of each |
| `[abc]` `[^abc]` | One of these, anything but these |
| `a*` `a+` `a?` | Zero or more, one or more, zero or one |
| `a{2}` `a{2,4}` | Exactly two, two to four |
| `a+?` | As few as possible |
| `^` `$` `\b` | Start, end, edge of a word |
| `(ab)` `(?:ab)` | A group you can read, a group you can't |
| `(?<year>\d{4})` | A group with a name |
| `a(?=b)` `a(?!b)` | `a` before `b`, `a` not before `b` |
| `(?<=b)a` `(?<!b)a` | `a` after `b`, `a` not after `b` |

A quantifier counts anywhere in the text. To test the whole string, add `^` and `$`.

```javascript
/a{2,4}/.test('aaaaa'); // true
/^a{2,4}$/.test('aaaaa'); // false
```

## Reading groups

Use `matchAll` when you want every match and its groups. `match` with `g` drops the groups.

```javascript
const text = 'Released 2026-03-14, patched 2026-04-02';
const date = /(?<year>\d{4})-(?<month>\d{2})-(?<day>\d{2})/g;
[...text.matchAll(date)].map((m) => m.groups.month); // ["03","04"]
```

In a replacement, refer to a group by name or number.

```javascript
'2026-03-14'.replace(/(\d+)-(\d+)-(\d+)/, '$3/$2/$1'); // "14/03/2026"
```

## Greedy or lazy

By default, a repeat takes as much as it can. Add `?` to take as little as it can.

```javascript
'<b>one</b> <b>two</b>'.match(/<b>.*<\/b>/)[0]; // "<b>one</b> <b>two</b>"
'<b>one</b> <b>two</b>'.match(/<b>.*?<\/b>/)[0]; // "<b>one</b>"
```

Don't go further than this with HTML. Use `DOMParser`.

## Patterns you can use

```javascript
const slug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const isoDate = /^\d{4}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])$/;
const hexColor = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;
const simpleEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

slug.test('regex-flags'); // true
isoDate.test('2026-13-01'); // false
hexColor.test('#0A4DFF'); // true
simpleEmail.test('ada@example.com'); // true
```

The email pattern is loose on purpose. No regex can tell you an address exists, so send a message to it. The date pattern still accepts 30 February, so build a date when that matters. For URLs, `URL.canParse(value)` beats any pattern.

## Patterns that freeze

Some patterns get twice as slow with every extra character. The usual cause is a repeat inside a repeat.

```javascript
/^(a+)+$/.test('aaaaaaaaaaaaaaaaaaaaaaaaaaaaaa!');
```

The engine tries every way to split the letters between the two `+` signs, which is more than 500 million ways here. `/^a+$/` says the same thing and answers at once.

If the pattern or the text comes from users, limit the length and run it somewhere you can stop, such as a worker with a time limit. The [Regex Tester](/regex) does that and stops a pattern after one second.

## Common mistakes

- **Only the first item is replaced.** Add `g`, or use `replaceAll`.
- **`.` matches too much.** Write `\.` for a real dot.
- **It works in the tester and fails in code.** In `new RegExp('…')`, each backslash has to be doubled: `new RegExp('\\d+')`.
- **User text breaks the pattern.** Escape it first with `text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')`.
- **`\w` misses letters.** It only covers a to z. For every language, use `/\p{L}/u`.
