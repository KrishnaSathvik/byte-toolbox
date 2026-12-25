title: Invalid header padding and other Base64 padding errors
summary: What the error means in each language, and the one-line fix.
metaTitle: Fix "Invalid header padding" and Base64 Padding Errors
description: Why PyJWT says Invalid header padding and Python says Incorrect padding, how to add the missing = signs, and when the real cause is something else.
topic: Base64
tool: /base64
date: 2026-12-25
updated: 2026-12-25
related: base64url-jwt-api-encoding-rules, base64-vs-utf-8
---
Base64 comes in groups of 4 characters, with `=` filling the last group. A padding error means the decoder reached the end in the middle of a group. If only the `=` signs are missing, add them back. If the token has a `Bearer ` prefix, quotes or a missing piece, adding `=` won't help.

## Invalid header padding (PyJWT)

This message comes from the Python library PyJWT, and it is rarely about padding. PyJWT adds the missing `=` signs by itself. It fails when the first part of the token isn't clean Base64URL.

| What was passed in | Fix |
|---|---|
| `Bearer eyJhbGci…` | Remove the word `Bearer` and the space |
| `"eyJhbGci…"` with quotes | Read the JSON properly, or strip the quotes |
| `b'eyJhbGci…'` | Use `token.decode()`, not `str(token)`, on bytes |
| `yJhbGci…` | The first character was lost when it was copied |
| A header part that ends in `=` | Remove the `=`. JWTs never have padding |

```python
import jwt

header = request.headers["Authorization"]
scheme, _, token = header.partition(" ")
if scheme.lower() != "bearer" or token.count(".") != 2:
    raise ValueError("Expected: Bearer <token>")

claims = jwt.decode(token, key, algorithms=["HS256"])
```

`Invalid payload padding` and `Invalid crypto padding` are the same problem in the second and third parts. The third one often means that the end of the token was cut off, or has a space or line break after it.

A real JWT header nearly always starts with `eyJ`, because that is what `{"` turns into. If yours doesn't, look at what you passed in before you look at the padding.

## Incorrect padding (Python)

```python
import base64

base64.b64decode("SGVsbG8")
# binascii.Error: Incorrect padding
```

Add what is missing. This gives 0, 1 or 2 signs, whichever is right.

```python
def decode(value):
    return base64.b64decode(value + "=" * (-len(value) % 4))

decode("SGVsbG8")
# b'Hello'
```

For values with `-` or `_` in them, use `base64.urlsafe_b64decode` in the same way. By default, `b64decode` drops characters it doesn't know and then complains about the padding, so a `-` can cause this error too.

## How many = signs?

| Length divided by 4 leaves | Add |
|---|---|
| 0 | Nothing |
| 2 | `==` |
| 3 | `=` |
| 1 | Nothing helps. Characters are missing |

A remainder of 1 can't come from any real data. Python says so directly: `number of data characters (5) cannot be 1 more than a multiple of 4`. Get the value again from where it came from.

```javascript
function addPadding(value) {
  if (value.length % 4 === 1) throw new Error('Base64 value was cut off');
  return value + '='.repeat((4 - (value.length % 4)) % 4);
}

addPadding('SGVsbG8'); // "SGVsbG8="
addPadding('SGVsbA'); // "SGVsbA=="
addPadding('SGVsbG8h'); // "SGVsbG8h"
```

## What each language does without padding

We ran `SGVsbG8` ("Hello" without its `=`) through each of these.

| Decoder | Result |
|---|---|
| Browser `atob` | Works |
| Node `Buffer.from` | Works, and skips bad characters without a word |
| Java `Base64.getDecoder()` | Works |
| PHP `base64_decode` | Works |
| Ruby `Base64.decode64` | Works. `strict_decode64` raises `invalid base64` |
| Python `b64decode` | `Incorrect padding` |
| Go `StdEncoding` | `illegal base64 data at input byte 4` |
| Linux `base64 -d` | Prints the text, then `invalid input` |

In Go, use the encodings that expect no padding.

```go
data, err := base64.RawStdEncoding.DecodeString("SGVsbG8")
// For JWT parts: base64.RawURLEncoding
```

These refuse a value that does have `=`, so pick the one that matches your data.

## Other causes that look like padding

- **`%3D` at the end.** The value is still URL-encoded. Decode the URL first.
- **Spaces in the middle.** A `+` in a query string was read as a space. Send Base64URL instead, or encode the `+` as `%2B`.
- **A `data:image/png;base64,` prefix.** Decode only what comes after the comma.
- **A value cut at a round number**, such as 255 characters. The database column is too short.

## Stop it at the source

Say in your API docs which alphabet you use and whether there is padding. For anything in a URL, a header or a cookie, send Base64URL without padding and let the reader add it.

To check a value by hand, paste it into the [Base64 decoder](/base64). It accepts missing padding and both alphabets. For a JWT, paste one part at a time, and use an expired token. [Base64URL in JWTs](/blog/base64url-jwt-api-encoding-rules) explains the parts.
