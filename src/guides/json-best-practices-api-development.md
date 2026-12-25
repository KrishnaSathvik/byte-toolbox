title: JSON for APIs: keep payloads reliable and fast
summary: Naming, nulls, errors, paging and large responses.
metaTitle: JSON API Best Practices: Structure, Errors, Speed | ByteToolBox
description: Practical rules for JSON APIs, from validation, naming, null and error formats to dates, large numbers, paging, compression and parsing big payloads.
topic: JSON
tool: /json-formatter
date: 2025-09-04
updated: 2026-12-25
related: find-and-fix-invalid-json-examples, iso-8601-dates-json-api-formatting
---
A JSON API stays easy to use when every field has one meaning, one type and one format. Most of the rules below cost nothing on day one and are painful to add once people depend on you.

## Check input at the edge

Parsing tells you the syntax is valid. It says nothing about whether the fields are there or have the right type. Check the shape once, where the request comes in, and let the rest of the code trust it.

```javascript
import { z } from 'zod';

const NewUser = z.object({
  name: z.string().min(1).max(100),
  email: z.string().email(),
  age: z.number().int().min(0).optional(),
});

const result = NewUser.safeParse(body);
if (!result.success) {
  return reply(400, { error: { code: 'invalid_body', fields: result.error.issues } });
}
```

If other teams or languages use your API, write the contract as [JSON Schema](https://json-schema.org/), usually inside an OpenAPI file, and run the same check in your tests.

## Pick one naming style

`camelCase` and `snake_case` are both fine. Mixing them is not. Use the same word for the same thing everywhere too, so `userId` never turns up as `uid` or `customer` in another endpoint.

## Decide what null and missing mean

They are different, and clients will treat them differently.

```json
{ "name": "Ada", "middleName": null }
```

A common rule is that `null` means "known to be empty" and a missing field means "not included". It matters most for updates: with JSON Merge Patch, sending `null` deletes the field, and leaving it out keeps it.

## Send long numbers and money as strings

JavaScript reads every JSON number as a 64-bit float. Integers above 9,007,199,254,740,991 lose digits.

```javascript
JSON.parse('{"id": 9007199254740993}').id; // 9007199254740992
```

Send database IDs that can grow past that as strings. For money, use whole cents or a decimal string, because `0.1 + 0.2` is not `0.3` in a float.

## Use one date format

Use ISO 8601 with a zone, like `2026-06-24T14:30:00Z`. [ISO 8601 dates in JSON APIs](/blog/iso-8601-dates-json-api-formatting) has the details.

## Make errors as predictable as data

Use the HTTP status for the kind of failure and the body for the detail. Give each error a code that programs can check, because the message will change.

```json
{
  "error": {
    "code": "invalid_email",
    "message": "The email address is not valid.",
    "field": "email"
  }
}
```

Use 400 when the JSON cannot be parsed, 422 (or 400, but be consistent) when it parses and the values are wrong, and never 200 with an error inside. If you would rather not invent a format, [RFC 9457](https://www.rfc-editor.org/rfc/rfc9457) defines one.

## Wrap lists in an object

Return `{"items": [...]}` in place of a bare array. An object leaves room to add paging later without breaking clients.

```json
{
  "items": [{ "id": "a1" }, { "id": "a2" }],
  "nextCursor": "a2"
}
```

Cursors hold up better than page numbers when rows are added or removed while someone is reading, and they stay fast on deep pages.

## Never return a whole database row

Choose the fields you send. A list of fields to remove fails open: the day someone adds `resetToken` to the table, it is public.

```javascript
const toPublicUser = ({ id, name, avatarUrl }) => ({ id, name, avatarUrl });
```

## When payloads get big

Work through these in order. The first two solve most cases.

1. **Send less.** Page the list and drop fields the client doesn't use.
2. **Compress it.** Turn on Brotli or gzip. JSON repeats its keys, so it shrinks a lot, and minifying first adds little on top.
3. **Cache it.** An `ETag` lets the server answer an unchanged request with an empty 304.
4. **Stream it.** For exports, send one JSON object per line (NDJSON), so neither side holds the whole file in memory.

```javascript
import { createReadStream } from 'node:fs';
import { createInterface } from 'node:readline';

const lines = createInterface({ input: createReadStream('orders.ndjson') });
for await (const line of lines) {
  if (line) handleOrder(JSON.parse(line));
}
```

`JSON.parse` blocks the thread it runs on. In a browser, a payload of many megabytes can freeze scrolling and typing, so parse it in a Web Worker. Measure with your own data first, because small payloads parse faster than the message to the worker.

## Before you ship

- Paste a real response into the [JSON Formatter](/json-formatter) and read it as a stranger would.
- Check the `Content-Type` header is `application/json`.
- Test with an empty list, a `null`, a very long string and an emoji.
