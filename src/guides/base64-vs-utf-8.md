title: Base64 vs UTF-8: what is the difference?
summary: One turns text into bytes, the other turns bytes into safe text.
metaTitle: Base64 vs UTF-8: What Is the Difference? | ByteToolBox
description: UTF-8 turns text into bytes. Base64 turns bytes into plain ASCII text. See how they work together, when you need each one, and how to fix mixed-up output.
topic: Base64
tool: /base64
date: 2026-12-25
updated: 2026-12-25
related: base64-encoding-when-and-why, fix-base64-padding-errors
---
They do opposite jobs. UTF-8 turns text into bytes, so a computer can store it. Base64 turns bytes into plain letters and digits, so they can pass through something that only takes text. You don't choose between them. To put text in Base64, you use both: UTF-8 first, then Base64.

## Side by side

| | UTF-8 | Base64 |
|---|---|---|
| Goes from | Text to bytes | Bytes to text |
| Works on | Characters | Any bytes: text, images, keys |
| Result uses | All kinds of bytes | 64 ASCII characters, plus `=` at the end |
| Size | 1 to 4 bytes for each character | 4 characters for every 3 bytes, about a third more |
| Can a person read it? | Yes, in any editor | No, but anyone can decode it |
| Defined in | [RFC 3629](https://www.rfc-editor.org/rfc/rfc3629) | [RFC 4648](https://www.rfc-editor.org/rfc/rfc4648) |

Neither one hides anything. Both can be undone without a key.

## One word through both

```text
Text      é
UTF-8     C3 A9          2 bytes
Base64    w6k=           4 characters
```

```javascript
const bytes = Buffer.from('é', 'utf8');
bytes.toString('hex'); // "c3a9"
bytes.toString('base64'); // "w6k="
```

To go back, undo the steps in the other order: Base64 to bytes, then bytes to text as UTF-8.

```javascript
Buffer.from('w6k=', 'base64').toString('utf8'); // "é"
```

## Why the text encoding changes the Base64

Base64 only sees bytes. Save the same word in another text encoding and the bytes differ, so the Base64 differs too.

```javascript
Buffer.from('é', 'utf8').toString('base64'); // "w6k="
Buffer.from('é', 'latin1').toString('base64'); // "6Q=="
Buffer.from('é', 'utf16le').toString('base64'); // "6QA="
```

All three are correct Base64 for the same letter. This is why "the field is Base64" is only half of an API's rule. The full rule is "UTF-8 text, then Base64".

You will meet the UTF-16 kind in PowerShell. Its `-EncodedCommand` option wants Base64 of UTF-16LE text, so a command encoded as UTF-8 fails there.

## When you need each one

- **Only UTF-8:** files, web pages, databases and JSON. JSON already carries every language and emoji, so there is no need to put text in Base64 first.
- **Base64 as well:** when raw bytes must go inside text. Examples are an image in a JSON field, a file in an email, or the name and password in a Basic auth header.

Text in Base64 "to be safe" costs a third more space and makes logs hard to read. Do it only when a format asks for it.

## In code

In the browser, `TextEncoder` does the UTF-8 step. `btoa` does the Base64 step, but it wants one character for each byte.

```javascript
const utf8 = new TextEncoder().encode('Zoë 👋');
btoa(String.fromCharCode(...utf8)); // "Wm/DqyDwn5GL"
```

That is fine for short text. [Base64 encoding](/blog/base64-encoding-when-and-why) has a version that also takes long text.

```python
import base64

encoded = base64.b64encode("Zoë 👋".encode("utf-8")).decode("ascii")
# 'Wm/DqyDwn5GL'
base64.b64decode(encoded).decode("utf-8")
# 'Zoë 👋'
```

Python shows the two steps most clearly: `.encode("utf-8")` makes bytes, and `b64encode` takes only bytes. If you pass it a string, you get `TypeError: a bytes-like object is required, not 'str'`.

## Which step went wrong?

| What you see | What to do |
|---|---|
| `ZoÃ«` in place of `Zoë` | The bytes are UTF-8 but were read as Latin-1. Decode them as UTF-8 |
| `Zo�` | The bytes are not UTF-8. Find out which text encoding the sender used |
| A gap or a dot after each letter | The text is UTF-16. Decode it as UTF-16LE |
| `InvalidCharacterError` from `btoa` | There is a character above code point 255. Run `TextEncoder` first |
| Letters and digits, often with `=` at the end | It is still Base64. Decode it once more |
| Unreadable symbols | It may not be text at all. Treat it as a file |

To see which it is, paste the value into the [Base64 decoder](/base64). It reads the bytes as UTF-8, so clean text there means that the data is fine and the other program is reading it the wrong way.
