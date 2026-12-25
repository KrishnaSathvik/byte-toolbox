title: How to find and fix invalid JSON
summary: Trailing commas, quotes, comments and hidden characters.
metaTitle: Fix Invalid JSON: Common Errors With Examples | ByteToolBox
description: Find out why JSON fails to parse. Broken and fixed examples of trailing commas, single quotes, comments, bad escapes, hidden characters and missing brackets.
topic: JSON
tool: /json-formatter
date: 2026-06-24
updated: 2026-12-25
related: json-best-practices-api-development, iso-8601-dates-json-api-formatting
---
Most broken JSON has one small mistake, and the parser stops at the first one it meets. Paste the text into the [JSON Formatter](/json-formatter), go to the line and column it names, fix that, and check again. If the error points at a line that looks fine, look at the end of the line before it.

## The rules people trip over

JSON looks like a JavaScript object, but it allows much less.

| Mistake | Example | Fix |
|---|---|---|
| Trailing comma | `[1, 2,]` | `[1, 2]` |
| Single quotes | `{'a': 1}` | `{"a": 1}` |
| Key without quotes | `{a: 1}` | `{"a": 1}` |
| Comment | `{"a": 1} // note` | Remove it |
| Python values | `{"ok": True}` | `{"ok": true}` |
| Not a JSON value | `{"n": NaN}` | `{"n": null}` |
| Leading zero | `{"n": 007}` | `{"n": 7}` or `"007"` |
| Bare decimal point | `{"n": .5}` | `{"n": 0.5}` |

## Trailing comma

JavaScript allows a comma after the last item. JSON does not.

```json
{
  "users": [
    { "id": 1, "name": "Ada" },
    { "id": 2, "name": "Lin" },
  ]
}
```

Delete the comma after the second user. This is easy to cause by removing the last line of a list, so check there first.

## A missing comma

The parser reports the start of the next key, because that is where it stopped understanding.

```json
{
  "host": "localhost"
  "port": 5432
}
```

The error points at `"port"` on line 3. The fix is at the end of line 2.

## Backslashes in a string

A backslash starts an escape, so a Windows path needs two of each.

```json
{ "path": "C:\\Users\\dev\\config.json" }
```

The valid escapes are `\"`, `\\`, `\/`, `\b`, `\f`, `\n`, `\r`, `\t` and `\u` followed by four hex digits. Anything else, like `\d` or `\x41`, is an error.

## A line break inside a string

A string must stay on one line. Write the break as `\n`.

```json
{ "message": "line one\nline two" }
```

## Comments

`//` and `/* */` are not part of JSON. Files such as `tsconfig.json` get away with them because their tools read a looser format called JSONC. Take comments out before you send the text to an API or call `JSON.parse`.

## Characters you cannot see

If the JSON looks right and still fails at line 1, column 1, one of these is likely.

- **A byte order mark.** Some Windows editors put one at the start of the file. `JSON.parse` rejects it.
- **Curly quotes.** Text copied from a document or chat may have “ and ” in place of `"`.
- **A non-breaking space.** It looks like a normal space, but JSON only accepts space, tab and line breaks between values.
- **The wrong response.** If the first character is `<`, the server sent an HTML error page. Check the status code before you parse.

```javascript
const response = await fetch('/api/orders');
if (!response.ok) throw new Error(`HTTP ${response.status}`);
const orders = await response.json();
```

## Finding the error in code

`JSON.parse` throws a `SyntaxError`, and its wording differs between browsers and Node versions. Don't match on the message. Catch the error, and log the start of the text so you can see what really arrived.

```javascript
function parseJson(text) {
  try {
    return { ok: true, value: JSON.parse(text) };
  } catch (error) {
    return { ok: false, reason: error.message, start: text.slice(0, 80) };
  }
}
```

On the command line, both of these name the position of the first error.

```bash
python3 -m json.tool data.json
jq . data.json
```

## Valid JSON that is still wrong

Passing the parser only means the syntax is right. Two problems get through.

- **Repeated keys.** In `{"id": 1, "id": 2}`, `JSON.parse` keeps the last one and says nothing.
- **Long numbers.** `9007199254740993` turns into `9007199254740992` in JavaScript. Send long IDs as strings.

For missing fields and wrong types, check the data against a schema. [JSON for APIs](/blog/json-best-practices-api-development) covers that.
