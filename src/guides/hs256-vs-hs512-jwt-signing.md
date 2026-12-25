title: HS256 vs HS512: which should sign your JWT?
summary: Key length, token size, speed, and when to use neither.
metaTitle: HS256 vs HS512 for JWTs: Which Should You Use? | ByteToolBox
description: Use HS256 for JWTs unless a rule says HS512. Compare security, key length, token size and speed, and see when RS256 or ES256 is the better choice.
topic: Hashing
tool: /hash
date: 2026-12-25
updated: 2026-12-25
related: sha-256-vs-sha-512-which-hash-should-you-use, base64url-jwt-api-encoding-rules
---
Use HS256 unless a standard or a customer asks for HS512. Both are safe with a proper key, and HS256 tokens are shorter. What matters far more is the secret: 32 random bytes or more for HS256, and 64 for HS512. If other people's servers have to check your tokens, use neither.

## HS256 vs HS512 at a glance

| | HS256 | HS512 |
|---|---|---|
| Method | HMAC with SHA-256 | HMAC with SHA-512 |
| Shortest key allowed | 32 bytes | 64 bytes |
| Signature in the token | 43 characters | 86 characters |
| Support in JWT libraries | Required by the standard | Optional, but common |
| Known practical attacks | None | None |

The key lengths and the support rule come from [RFC 7518](https://www.rfc-editor.org/rfc/rfc7518), which defines the JWT algorithms.

## Is HS512 more secure?

Not in a way you will notice. With a random 32-byte key, guessing the key of an HS256 token would take around 2^256 tries. Nobody can do that, so making the number larger changes nothing.

What does get broken is a short secret. Anyone who holds one token can test guesses on their own computer, as fast as it will go, and nothing on your server shows it. `secret`, `changeme` and the name of your company fall in seconds. HS512 with a weak secret is still weak.

## Make a good key

```bash
# HS256: 32 random bytes
openssl rand -base64 32

# HS512: 64 random bytes, on one line
openssl rand -base64 64 | tr -d '\n'
```

The `tr` matters. OpenSSL breaks the longer key over two lines, and a line break inside a secret is a common reason for "invalid signature".

Decide whether your code uses the Base64 text itself as the key, or decodes it to bytes first. Either works, but the side that signs and the side that checks must do the same.

Don't count on your library to stop a short key. We tried a 5-letter secret with HS512 in the Node library `jsonwebtoken` 9, and it signed the token without a warning. PyJWT gives a warning.

## Size and speed

An HS512 token is 43 characters longer. That is small, but it goes out with every request, and a cookie can only hold about 4 KB.

Speed is not a reason to pick either. On our own test server, one signature took about 2 microseconds with HS256 and 3 with HS512. Your database query takes a thousand times longer.

## Pin the algorithm

Always tell the library which algorithm you accept. A token's header is written by whoever made the token, so it must not decide how the token is checked.

```javascript
import jwt from 'jsonwebtoken';

const token = jwt.sign({ sub: '42' }, key, { algorithm: 'HS256', expiresIn: '15m' });
const claims = jwt.verify(token, key, { algorithms: ['HS256'] });
```

```python
import jwt

claims = jwt.decode(token, key, algorithms=["HS256"])
```

If one side signs with HS512 and the other accepts only HS256, you get `invalid algorithm` in Node and `The specified alg value is not allowed` in Python.

## When to use neither

HS256 and HS512 use one shared secret. Every service that can check a token can also make one. That is fine when a single app signs and checks its own tokens.

When someone else checks them, use a key pair. You sign with the private key, and they check with the public key, which can't sign anything.

| Your case | Choose |
|---|---|
| One app signs and checks | HS256 |
| Several services or other companies check | ES256 or RS256 |
| You sign users in through Google, Auth0 or similar | Whatever they use, usually RS256 |
| A policy asks for SHA-512 | HS512, with a 64-byte key |

## Moving from HS256 to HS512

1. Make a new 64-byte key. Don't reuse the old one.
2. Put a key ID (`kid`) in the header of new tokens, and keep a list on the server that ties each ID to one key and one algorithm.
3. Sign new tokens with HS512, and accept both until the old tokens expire.
4. Remove the old key.

If your key is already random and long enough, this move gains you nothing. Spend the time on shorter expiry times instead.

To see how the two hashes differ, try the same text in the [Hash Generator](/hash). [SHA-256 vs SHA-512](/blog/sha-256-vs-sha-512-which-hash-should-you-use) covers the hashes outside JWTs.
