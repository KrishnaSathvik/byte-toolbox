# ByteToolBox

Six developer tools that run in the browser, at [www.bytetoolbox.com](https://www.bytetoolbox.com).

| Tool | What it does |
|---|---|
| [JSON Formatter](https://www.bytetoolbox.com/json-formatter) | Formats, checks and minifies JSON, and points to the line and column of an error |
| [Base64](https://www.bytetoolbox.com/base64) | Encodes and decodes text and files, standard or URL-safe |
| [Hash Generator](https://www.bytetoolbox.com/hash) | SHA-256, SHA-512, SHA-1 and MD5 of text or files, with a checksum to compare |
| [UUID Generator](https://www.bytetoolbox.com/uuid) | Up to 1,000 version 4 UUIDs at a time |
| [Regex Tester](https://www.bytetoolbox.com/regex) | Live matches, groups and flags for JavaScript patterns |
| [Unix Timestamp Converter](https://www.bytetoolbox.com/timestamp) | Epoch time to dates and back, in any time zone |

What people type into a tool stays in their browser.

## Run it

You need Node.js 20 or later.

```bash
npm install
npm run dev
```

| Command | What it does |
|---|---|
| `npm run dev` | Starts the site with live reload |
| `npm run build` | Writes the finished site to `dist/` |
| `npm run preview` | Serves `dist/` with the redirects and 404 page from `vercel.json` |
| `npm run test:run` | Runs the tests once |
| `npm run lint`, `npm run typecheck` | Checks the code |

## How it fits together

Every page is written to its own HTML file at build time, so search engines and people get the full text without waiting for JavaScript. Only the tool on a tool page runs React in the browser.

- `src/lib/tools.ts` holds each tool's name, texts, questions and search details. The home page, the row of tools, the sitemap and `llms.txt` are all made from it.
- `src/tools/` holds the tools, and `src/lib/` holds the logic behind them.
- `src/guides/` holds one Markdown file per guide. The lines above `---` set its title, description, dates and related guides.
- `src/render.tsx` lists every page. `scripts/build-pages.mjs` writes them to `dist/`.
- `src/client.tsx` is the only script every page loads.
- `vercel.json` holds the redirects for pages that moved.
- `public/sw.js` has to stay. It clears the copy that the old version of the site saved in visitors' browsers.

### Add a guide

Create `src/guides/my-guide.md`, copy the lines above `---` from another guide and change them. The guide then shows up in the list, on its tool's page and in the sitemap.

### Change a page

Set its `updated` date when readers would notice the change. Search engines read that date in the sitemap.

## License

See [LICENSE](LICENSE).
