/** The reference text under each tool, in Markdown. It is part of the page's HTML, so search engines can read it. */
export const TOOL_HELP: Record<string, string> = {
  '/json-formatter': `
## What it checks

The formatter reads your text against the JSON standard (RFC 8259) as you type. When something is wrong, it names the line and column and shows the spot, and **Go to the error** puts your cursor there. When the JSON is valid, you get it back with clean indentation, or on one line if you choose Minify.

Your data is not rewritten on the way. Key order, repeated keys, escapes and long numbers all come out as they went in.

## The errors you will see most

| You wrote | Why it fails |
|---|---|
| \`[1, 2,]\` | No comma after the last item |
| \`{'a': 1}\` | Strings need double quotes |
| \`{a: 1}\` | Keys need double quotes too |
| \`{"a": 1 "b": 2}\` | A comma is missing between them |
| \`{"ok": True}\` | \`true\`, \`false\` and \`null\` are lower case |

[How to find and fix invalid JSON](/blog/find-and-fix-invalid-json-examples) goes through each one.

## Doing it in code

\`\`\`javascript
JSON.stringify(JSON.parse(text), null, 2); // format
JSON.stringify(JSON.parse(text)); // minify
\`\`\`

\`\`\`bash
jq . data.json
jq -c . data.json
\`\`\`
`,
  '/base64': `
## What it does

Encode turns text or a file into Base64. Decode turns it back, and offers a download when the result is a file and not text. Switching between them carries the result across, so you can check that a value survives the round trip.

Text is encoded as UTF-8, so accents, emoji and every script work. Decode accepts line breaks, missing padding, the URL-safe alphabet and a \`data:\` prefix.

## Standard or URL-safe?

| | Standard | URL-safe |
|---|---|---|
| Uses | \`+\`, \`/\` and \`=\` | \`-\`, \`_\` and no padding |
| For | Email, data URLs, JSON fields, Basic auth | URLs, file names, cookies, JWTs |

Base64 is not encryption. Anyone can decode it, so don't use it to hide a password or a key.

## Doing it in code

\`\`\`javascript
// Node.js
Buffer.from('Hello', 'utf8').toString('base64'); // SGVsbG8=
Buffer.from('SGVsbG8=', 'base64').toString('utf8'); // Hello
\`\`\`

\`\`\`bash
printf 'Hello' | base64
printf 'SGVsbG8=' | base64 --decode
\`\`\`

In a browser, \`btoa\` fails on emoji and most non-Latin text. [This guide](/blog/base64-encoding-when-and-why) has a version that works.
`,
  '/hash': `
## What it does

Type some text or choose a file, and you get its SHA-256, SHA-512, SHA-1 and MD5 together. Files are hashed byte for byte, so the result is the same as \`sha256sum\` gives on your computer.

To check a download, paste the published checksum into the compare box. It works out which algorithm it is and tells you whether it matches. Upper and lower case don't matter, and you can paste the whole line with the file name.

## Which one to use

| Hash | Length in hex | Use it for |
|---|---|---|
| SHA-256 | 64 | The default for everything new |
| SHA-512 | 128 | When a standard asks for it |
| SHA-1 | 40 | Only to check older files |
| MD5 | 32 | Only to check older files |

None of these is right for storing passwords. Use Argon2id, scrypt or bcrypt. [SHA-256 vs SHA-512](/blog/sha-256-vs-sha-512-which-hash-should-you-use) explains why.

## Doing it in code

\`\`\`javascript
const bytes = new TextEncoder().encode('abc');
const digest = await crypto.subtle.digest('SHA-256', bytes);
const hex = Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
\`\`\`

\`\`\`bash
sha256sum release.zip        # Linux
shasum -a 256 release.zip    # macOS
\`\`\`

\`\`\`powershell
Get-FileHash release.zip     # Windows
\`\`\`
`,
  '/uuid': `
## What it does

Each UUID is made in your browser from the same secure random source used for encryption keys. Nothing is sent or stored, and reloading the page gives you new ones. Changing the format keeps the same IDs and only changes how they are written.

## What the parts mean

\`\`\`text
3f2b8c1e-9a47-4d06-b5e1-7c0d2f6a8b94
              ^    ^
              |    variant: 8, 9, a or b
              version: 4
\`\`\`

The other 122 bits are random. You would need about 2.7 quintillion of them before the chance of one repeat reached 50 percent.

## Which format do I need?

| Format | Used by |
|---|---|
| Lower case with hyphens | PostgreSQL, most APIs, the standard itself |
| Upper case | Some Windows and Apple tools |
| Without hyphens | File names, and systems that store 32 characters |

## Doing it in code

\`\`\`javascript
crypto.randomUUID();
\`\`\`

\`\`\`python
import uuid
str(uuid.uuid4())
\`\`\`

\`\`\`sql
SELECT gen_random_uuid();  -- PostgreSQL 13 and later
\`\`\`

For a large table, read [UUID vs auto-increment](/blog/uuid-vs-auto-increment-primary-keys) first. Random keys slow down inserts once an index is bigger than memory.
`,
  '/regex': `
## What it does

Type a pattern and some text, and every match is marked as you go. Below the text you get each match with its position and its groups, by name where you gave them one. It uses your browser's own engine, so what you see is what \`String.match\` does in JavaScript.

A pattern that runs for more than a second is stopped, so a bad one can't freeze your tab.

## The flags

| Flag | What it does |
|---|---|
| \`g\` | Finds every match, not only the first |
| \`i\` | Ignores upper and lower case |
| \`m\` | \`^\` and \`$\` match at every line |
| \`s\` | \`.\` also matches line breaks |
| \`u\` | Treats emoji as one character and allows \`\\p{L}\` |
| \`y\` | Matches only at \`lastIndex\` |

## Quick syntax

| Pattern | Matches |
|---|---|
| \`\\d\` \`\\w\` \`\\s\` | A digit, a word character, whitespace |
| \`[abc]\` \`[^abc]\` | One of these, anything but these |
| \`a*\` \`a+\` \`a?\` \`a{2,4}\` | Zero or more, one or more, optional, two to four |
| \`^\` \`$\` \`\\b\` | Start, end, edge of a word |
| \`(…)\` \`(?:…)\` \`(?<name>…)\` | Group, group without a number, named group |
| \`a(?=b)\` \`(?<=b)a\` | \`a\` before \`b\`, \`a\` after \`b\` |

## Using it in code

\`\`\`javascript
const pattern = /(?<user>[\\w.]+)@(?<host>[\\w.]+)/g;
for (const match of text.matchAll(pattern)) {
  console.log(match.groups.user, match.groups.host);
}
\`\`\`

[JavaScript regex flags and syntax](/blog/regex-flags-javascript-developer-reference) has more examples, and the mistakes behind missing matches.
`,
  '/timestamp': `
## What it does

Type a Unix timestamp or a date, and you get it back in every common form. Numbers under 10,000,000,000 are read as seconds and larger ones as milliseconds, and you can switch that by hand.

Dates such as \`2026-01-15 09:30\` don't say which time zone they are in, so they are read in the zone you pick. Dates ending in \`Z\` or an offset like \`+05:30\` keep their own. Daylight saving is worked out for the date you enter, not for today.

## Seconds or milliseconds?

| Digits | Unit | Example |
|---|---|---|
| 10 | seconds | \`1700000000\` |
| 13 | milliseconds | \`1700000000000\` |

If a date comes out in January 1970, a value in seconds was read as milliseconds.

## Doing it in code

\`\`\`javascript
new Date(1700000000 * 1000).toISOString(); // 2023-11-14T22:13:20.000Z
Math.floor(Date.now() / 1000); // now, in seconds
\`\`\`

\`\`\`python
from datetime import datetime, timezone
datetime.fromtimestamp(1700000000, tz=timezone.utc)
\`\`\`

\`\`\`sql
SELECT to_timestamp(1700000000);  -- PostgreSQL
\`\`\`

The [Unix timestamp cheat sheet](/blog/unix-timestamp-to-date-developer-cheat-sheet) has the same for Go, PHP, MySQL, Excel and the shell.
`,
};
