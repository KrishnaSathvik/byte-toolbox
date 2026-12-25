title: Base64URL in JWTs and APIs: the rules people miss
summary: Swapped characters, missing padding and reading a token.
metaTitle: Base64URL vs Base64: JWTs, Padding and Decoding | ByteToolBox
description: How Base64URL differs from Base64, why JWTs use it, how to add missing padding, and how to decode a JWT payload in JavaScript, Node and Python.
topic: Base64
tool: /base64
date: 2026-06-24
updated: 2026-12-25
related: fix-base64-padding-errors, hs256-vs-hs512-jwt-signing
---
Base64URL is Base64 with two characters swapped and the padding usually dropped. It exists because `+`, `/` and `=` all mean something in a URL. JWTs use it for all three parts. It is still encoding, so anyone who holds a token can read what is inside.

## The three differences

| | Base64 | Base64URL |
|---|---|---|
| Character 62 | `+` | `-` |
| Character 63 | `/` | `_` |
| Padding | `=` to a multiple of 4 | Usually left off |

Many values look the same in both, which is why the bug hides. It only shows when a `+` or `/` happens to turn up. These two bytes show it every time.

```javascript
const bytes = Buffer.from([0xfb, 0xff]);
bytes.toString('base64'); // "+/8="
bytes.toString('base64url'); // "-_8"
```

## Converting by hand

```javascript
const toUrlSafe = (base64) =>
  base64.replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');

function fromUrlSafe(value) {
  const base64 = value.replaceAll('-', '+').replaceAll('_', '/');
  return base64.padEnd(Math.ceil(base64.length / 4) * 4, '=');
}

toUrlSafe('+/8='); // "-_8"
fromUrlSafe('-_8'); // "+/8="
```

A length that leaves a remainder of 1 when divided by 4 is never valid. If you see that, characters were cut off.

## Does the padding matter?

It depends on the decoder. Browsers' `atob` accepts missing padding, and so does Node's `Buffer`. Python's `base64` module and Go's `base64.URLEncoding` reject it, so add it back when a value crosses languages. (In Go, `base64.RawURLEncoding` reads values without padding.)

```python
import base64

def decode_segment(segment):
    return base64.urlsafe_b64decode(segment + "=" * (-len(segment) % 4))
```

If you already have an error such as `Invalid header padding`, see [Base64 padding errors](/blog/fix-base64-padding-errors).

## Reading a JWT

A signed JWT is three Base64URL parts joined with dots: the header, the payload and the signature. The first two are JSON.

```javascript
function readPayload(token) {
  const part = token.split('.')[1].replaceAll('-', '+').replaceAll('_', '/');
  const bytes = Uint8Array.from(atob(part), (c) => c.charCodeAt(0));
  return JSON.parse(new TextDecoder().decode(bytes));
}
```

The `TextDecoder` step matters. Without it, a name like José comes out as JosÃ©.

You can also paste one part, without the dots, into the [Base64 decoder](/base64). It takes both alphabets and doesn't need padding. A live token works like a password, so use an expired or test one.

## Decoding is not verifying

Anyone can write a payload that says `"role": "admin"` and encode it. Only the signature proves it came from your server. Before you trust a claim, use a maintained JWT library to do all of this:

1. Check the signature with your key.
2. Accept only the algorithm you expect. Never take it from the token's own header.
3. Check `exp`, and `nbf` if it is there.
4. Check `iss` and `aud` are yours.

```javascript
import { jwtVerify } from 'jose';

const { payload } = await jwtVerify(token, publicKey, {
  algorithms: ['RS256'],
  issuer: 'https://auth.example.com',
  audience: 'orders-api',
});
```

Because the payload can be read by anyone, keep secrets and personal details out of it.

## In your own API

- Say which alphabet a field uses, and whether it has padding. "Base64" alone is not enough.
- Use Base64URL for anything that goes in a URL, a file name or a cookie.
- In a query string, a `+` is read as a space. If a Base64 value arrives with spaces in it, that is why.
