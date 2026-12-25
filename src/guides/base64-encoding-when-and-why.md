title: Base64 encoding: when to use it, and how to get Unicode right
summary: What it is for, what it costs, and why btoa fails on emoji.
metaTitle: Base64 Encoding Explained: Uses, Size and Unicode | ByteToolBox
description: What Base64 does, when it helps, why it adds 33 percent, and how to encode emoji and UTF-8 text without the btoa InvalidCharacterError.
topic: Base64
tool: /base64
date: 2025-09-04
updated: 2026-12-25
related: base64-vs-utf-8, base64url-jwt-api-encoding-rules
---
Base64 turns any bytes into 64 plain text characters. Use it when binary data has to pass through something that only takes text, such as a JSON field, an email or a data URL. It does not hide anything, and it makes the data about a third bigger.

## How it works

Base64 takes 3 bytes at a time, which is 24 bits, and splits them into four groups of 6 bits. Each group is a number from 0 to 63, and each number has a character: `A` to `Z`, `a` to `z`, `0` to `9`, `+` and `/`.

```text
Text      H         i         !
Bytes     01001000  01101001  00100001
6 bits    010010  000110  100100  100001
Base64    S       G       k       h
```

When the input isn't a multiple of 3 bytes, `=` fills the last group. `Hi!` becomes `SGkh`, `Hi` becomes `SGk=` and `H` becomes `SA==`.

## When it helps

- **Small files inside JSON**, such as a signature image or a certificate.
- **Email attachments.** Your mail program does this for you.
- **Data URLs** for icons of a kilobyte or two.
- **HTTP Basic auth**, where the header carries `user:password` as Base64. It is only safe over HTTPS.
- **Tokens such as JWTs**, which use a URL-safe version. See [Base64URL in JWTs and APIs](/blog/base64url-jwt-api-encoding-rules).

## When to avoid it

- **Large files.** Every 3 bytes become 4, so a 9 MB file becomes 12 MB of text that has to be held in memory. Upload the file itself.
- **Secrets.** Anyone can decode Base64 without a key. A password in Base64 is a password in plain sight.
- **Images on a web page**, beyond tiny ones. A data URL can't be cached by itself or loaded lazily.

## Why btoa fails on emoji

`btoa` only accepts characters up to code point 255. Anything else throws `InvalidCharacterError`.

```javascript
btoa('Hello'); // "SGVsbG8="
btoa('Hello 🌍'); // InvalidCharacterError
```

Base64 works on bytes, so turn the text into UTF-8 bytes first. ([Base64 vs UTF-8](/blog/base64-vs-utf-8) explains the two steps.) This pair handles every language and emoji.

```javascript
function encodeText(text) {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

function decodeText(base64) {
  const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

encodeText('Hello 🌍'); // "SGVsbG8g8J+MjQ=="
decodeText('SGVsbG8g8J+MjQ=='); // "Hello 🌍"
```

Older answers use `btoa(unescape(encodeURIComponent(text)))`. It gives the same result, but `unescape` is deprecated. Newer browsers also have `bytes.toBase64()` and `Uint8Array.fromBase64()`, which do this in one call.

In Node.js and Python the encoding is a choice you make in the open.

```javascript
Buffer.from('Hello 🌍', 'utf8').toString('base64'); // "SGVsbG8g8J+MjQ=="
```

```python
import base64
base64.b64encode("Hello 🌍".encode("utf-8")).decode()
```

## Reading strange output

| What you see | What happened |
|---|---|
| `Ã©` where `é` should be | UTF-8 bytes were read as Latin-1. Use `TextDecoder` on the bytes. |
| Decoded text that still looks like Base64 | It was encoded twice. Decode again. |
| `InvalidCharacterError` from `atob` | Usually a `-` or `_` in the text, which means it is Base64URL. |
| A short result, or an error near the end | Characters were lost when it was copied. |

## Encoding a stream

If you encode a file in chunks, each chunk has to be a multiple of 3 bytes, except the last. Otherwise `=` padding lands in the middle and many decoders stop there. Node reads files 64 KB at a time by default, and 65,536 is not a multiple of 3.

```javascript
import { createReadStream } from 'node:fs';

let encoded = '';
for await (const chunk of createReadStream('photo.jpg', { highWaterMark: 3 * 20_000 })) {
  encoded += chunk.toString('base64');
}
```

## Check it

Paste text into the [Base64 Encoder](/base64), then switch to Decode. If you get your text back, including the emoji, your data is fine and the problem is in the other system.
