export interface Faq {
  question: string;
  answer: string;
}

export interface Tool {
  path: string;
  /** Full name, used as the page heading and in links */
  name: string;
  /** Short name for the tool strip */
  short: string;
  /** One line under the heading and on the home page */
  summary: string;
  /** Real input and output shown on the home page */
  sample: { input: string; output: string };
  metaTitle: string;
  metaDescription: string;
  ogImage: string;
  /** Date the page last changed in a way a reader would notice (sitemap lastmod) */
  updated: string;
  features: string[];
  faqs: Faq[];
}

export const TOOLS: Tool[] = [
  {
    path: '/json-formatter',
    name: 'JSON Formatter',
    short: 'JSON',
    summary: 'Format, validate and minify JSON. Errors point to the line and column.',
    sample: { input: '{"id":7}', output: '{\n  "id": 7\n}' },
    metaTitle: 'JSON Formatter, Validator & Minifier | ByteToolBox',
    metaDescription:
      'Paste JSON to format, validate or minify it as you type. Shows the line and column of syntax errors, sorts keys, and keeps your data in the browser.',
    ogImage: '/og/json-formatter.png',
    updated: '2026-12-25',
    features: ['Format with 2 spaces, 4 spaces or tabs', 'Minify', 'Error line and column', 'Sort keys', 'Copy and download'],
    faqs: [
      {
        question: 'Why is my JSON invalid?',
        answer:
          'The usual causes are a trailing comma, single quotes instead of double quotes, keys without quotes, comments, or a bracket that never closes. JSON is stricter than a JavaScript object literal, so code that runs in JavaScript can still fail as JSON.',
      },
      {
        question: 'Is my JSON uploaded anywhere?',
        answer:
          'No. The page checks and formats it on your own device. Nothing you paste is sent to a server.',
      },
      {
        question: 'Can I format large files?',
        answer:
          'Yes. You can open files up to 10 MB. Very large files take longer because your own device does the work, and syntax colors switch off above 100,000 characters to keep the page quick.',
      },
      {
        question: 'Are long numbers safe?',
        answer:
          'Here, yes: numbers are printed exactly as you wrote them. JavaScript itself stores numbers as 64-bit floats, so integers above 9,007,199,254,740,991 can lose their last digits in JSON.parse. The formatter tells you when it sees one. Send IDs that long as strings.',
      },
      {
        question: 'Does formatting change my data?',
        answer:
          'Only the whitespace changes. Key order, repeated keys, escapes and number formats stay as written, unless you turn on Sort keys.',
      },
    ],
  },
  {
    path: '/base64',
    name: 'Base64 Encoder & Decoder',
    short: 'Base64',
    summary: 'Encode text or files to Base64 and decode it back, with UTF-8 and URL-safe output.',
    sample: { input: 'Hello, world', output: 'SGVsbG8sIHdvcmxk' },
    metaTitle: 'Base64 Encode & Decode: Text, Files, URL-safe | ByteToolBox',
    metaDescription:
      'Encode or decode Base64 as you type. Handles emoji and other UTF-8 text, files up to 10 MB, and the URL-safe alphabet used in JWTs. Runs in your browser.',
    ogImage: '/og/base64.png',
    updated: '2026-12-25',
    features: ['Encode and decode as you type', 'UTF-8 text and emoji', 'Files up to 10 MB', 'URL-safe Base64URL', 'Copy and download'],
    faqs: [
      {
        question: 'Is Base64 encryption?',
        answer:
          'No. Anyone can decode Base64 without a key. It makes binary data safe to carry as text and does nothing to hide it.',
      },
      {
        question: 'What is the difference between Base64 and Base64URL?',
        answer:
          'Base64URL swaps + for - and / for _, and usually drops the = padding, so the value is safe in URLs, file names and JWTs. Decode mode here accepts both alphabets.',
      },
      {
        question: 'Why does btoa fail on emoji or accented letters?',
        answer:
          'btoa only accepts characters up to code point 255. Convert the text to UTF-8 bytes first with TextEncoder, then encode the bytes. This tool does that for you.',
      },
      {
        question: 'How much bigger does Base64 make my data?',
        answer:
          'About 33 percent. Every 3 bytes become 4 characters, plus up to two = characters of padding at the end.',
      },
      {
        question: 'Are my files uploaded?',
        answer: 'No. The file is read by your browser and encoded on your device.',
      },
    ],
  },
  {
    path: '/hash',
    name: 'Hash Generator',
    short: 'Hash',
    summary: 'SHA-256, SHA-512, SHA-1 and MD5 of text or files, with a checksum to compare.',
    sample: { input: 'abc', output: 'ba7816bf8f01cfea414140de5dae2223…' },
    metaTitle: 'Hash Generator: SHA-256, SHA-512, SHA-1, MD5 | ByteToolBox',
    metaDescription:
      'Get the SHA-256, SHA-512, SHA-1 and MD5 of text or a file at the same time, then paste a published checksum to see if it matches. Nothing is uploaded.',
    ogImage: '/og/hash.png',
    updated: '2026-12-25',
    features: ['Four algorithms at once', 'Text and files up to 100 MB', 'Checksum comparison', 'Upper or lower case hex'],
    faqs: [
      {
        question: 'Which hash should I use?',
        answer:
          'SHA-256 for almost everything. Use SHA-512 when a spec asks for it. MD5 and SHA-1 are only here so you can check older checksums, because both have practical collision attacks.',
      },
      {
        question: 'How do I check a downloaded file?',
        answer:
          'Open the file here, then paste the checksum from the download page into the compare box. The matching algorithm is marked. If nothing matches, download the file again from the official source.',
      },
      {
        question: 'Can I use these hashes to store passwords?',
        answer:
          'No. These algorithms are built to be fast, which helps someone guessing passwords. Use Argon2id, scrypt or bcrypt, which are slow on purpose and add a salt.',
      },
      {
        question: 'Can a hash be reversed?',
        answer:
          'Not directly. Short or common inputs can still be found by hashing guesses until one matches, so a bare hash does not protect a guessable value.',
      },
      {
        question: 'Why does my hash differ from the one in my terminal?',
        answer:
          'The input is probably not identical. echo adds a newline, so use printf or echo -n. Windows line endings and a byte order mark also change the result.',
      },
    ],
  },
  {
    path: '/uuid',
    name: 'UUID Generator',
    short: 'UUID',
    summary: 'Random version 4 UUIDs, one or a thousand, in the format you need.',
    sample: { input: 'v4', output: '3f2b8c1e-9a47-4d06-b5e1-7c0d2f6a8b94' },
    metaTitle: 'UUID v4 Generator: 1 to 1,000 at Once | ByteToolBox',
    metaDescription:
      'Generate random UUID v4 values, up to 1,000 at a time. Copy one or all of them, in upper case or without hyphens. Made in your browser with secure randomness.',
    ogImage: '/og/uuid.png',
    updated: '2026-12-25',
    features: ['1 to 1,000 UUIDs', 'Upper case', 'Without hyphens', 'Copy one or all', 'Download as text'],
    faqs: [
      {
        question: 'What is a UUID v4?',
        answer:
          'A 128-bit identifier with 122 random bits. It is written as 32 hex digits in five groups. The third group starts with 4 for the version, and the fourth starts with 8, 9, a or b.',
      },
      {
        question: 'Can two UUIDs be the same?',
        answer:
          'In theory yes, in practice no. You would need to generate about 2.7 quintillion v4 UUIDs before the chance of a single duplicate reached 50 percent.',
      },
      {
        question: 'Is a UUID the same as a GUID?',
        answer:
          'Yes. GUID is the name Microsoft uses for the same 128-bit format. Some Windows tools show it in upper case or inside braces.',
      },
      {
        question: 'Should I use a UUID as a primary key?',
        answer:
          'It works well when several systems create records without talking to each other. Random v4 keys spread inserts across the index, so for large tables look at a time-ordered version such as UUID v7, or keep an integer key inside and expose the UUID outside.',
      },
      {
        question: 'Are these safe to use as secret tokens?',
        answer:
          'They come from crypto.getRandomValues, so they are hard to guess. Still, the UUID standard says not to treat a UUID as proof of access. Use a dedicated token for logins and password resets.',
      },
    ],
  },
  {
    path: '/regex',
    name: 'Regex Tester',
    short: 'Regex',
    summary: 'Test JavaScript regular expressions with live matches, groups and flags.',
    sample: { input: '/\\d+/g  a12 b345', output: '12, 345' },
    metaTitle: 'JavaScript Regex Tester with Live Matches | ByteToolBox',
    metaDescription:
      'Type a JavaScript regular expression and see matches, capture groups and positions as you edit. Toggle g, i, m, s, u and y flags. Runs in your browser.',
    ogImage: '/og/regex.png',
    updated: '2026-12-25',
    features: ['Matches as you type', 'Numbered and named groups', 'All six common flags', 'Ready-made patterns', 'Stops runaway patterns'],
    faqs: [
      {
        question: 'Which regex flavor is this?',
        answer:
          'JavaScript, using the engine in your browser. Patterns behave the same in Node.js of a similar age. PCRE, Python and Go differ in places such as lookbehind, named group syntax and inline flags.',
      },
      {
        question: 'Why does my pattern only find the first match?',
        answer: 'The g flag is off. Turn it on to find every match in the text.',
      },
      {
        question: 'Why does ^ or $ not match each line?',
        answer:
          'Without the m flag, ^ and $ only match the start and end of the whole text. Turn on m to match at every line break.',
      },
      {
        question: 'What does "took too long" mean?',
        answer:
          'The pattern was still running after one second, usually because nested repeats such as (a+)+ make the engine try a huge number of paths. The tester stops it so your tab stays usable. Rewrite the repeat so each character can match in only one way.',
      },
      {
        question: 'Do I need to escape backslashes?',
        answer:
          'Not here. Enter the pattern as it appears between the slashes, like \\d+. Double the backslashes only when you pass the pattern to new RegExp as a string.',
      },
    ],
  },
  {
    path: '/timestamp',
    name: 'Unix Timestamp Converter',
    short: 'Timestamp',
    summary: 'Turn epoch seconds or milliseconds into dates, and dates back into epoch time.',
    sample: { input: '1700000000', output: '2023-11-14T22:13:20.000Z' },
    metaTitle: 'Unix Timestamp to Date Converter (Epoch) | ByteToolBox',
    metaDescription:
      'Convert a Unix timestamp to a date, or a date to epoch time. Detects seconds or milliseconds and shows ISO 8601, UTC, your local time and any time zone.',
    ogImage: '/og/timestamp.png',
    updated: '2026-12-25',
    features: ['Seconds and milliseconds detected', 'Dates to epoch time', 'ISO 8601 and UTC', 'Time zones with daylight saving', 'Current time'],
    faqs: [
      {
        question: 'Is my timestamp in seconds or milliseconds?',
        answer:
          'Count the digits. For current dates, 10 digits means seconds and 13 digits means milliseconds. The converter reads anything under 10,000,000,000 as seconds.',
      },
      {
        question: 'Why does my date show 1970?',
        answer:
          'A value in seconds was read as milliseconds. In JavaScript, multiply by 1000 first: new Date(seconds * 1000).',
      },
      {
        question: 'What time zone is a Unix timestamp in?',
        answer:
          'None. It counts seconds since 1970-01-01 00:00:00 UTC, so it names the same instant everywhere. A time zone only matters when you display it.',
      },
      {
        question: 'How is a date without a time zone read?',
        answer:
          'As local time in the zone you pick here. Dates that end in Z or carry an offset such as +09:00 keep their own zone.',
      },
      {
        question: 'What is the year 2038 problem?',
        answer:
          'Systems that store Unix time in a signed 32-bit integer run out at 2038-01-19 03:14:07 UTC. Store it in 64 bits instead.',
      },
    ],
  },
];

export const getTool = (path?: string) => TOOLS.find((tool) => tool.path === path);
