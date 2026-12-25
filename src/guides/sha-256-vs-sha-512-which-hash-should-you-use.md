title: SHA-256 vs SHA-512: which hash should you use?
summary: Security, speed, and why neither is right for passwords.
metaTitle: SHA-256 vs SHA-512: Which Should You Use? | ByteToolBox
description: SHA-256 is the right default for checksums and signatures. See when SHA-512 is better, how speed compares, and why MD5 and SHA-1 are out, passwords included.
topic: Hashing
tool: /hash
date: 2026-06-24
updated: 2026-12-25
related: hs256-vs-hs512-jwt-signing, verify-file-integrity-sha-256-checksum
---
Use SHA-256 unless something tells you otherwise. It is secure, every tool supports it, and its output is half as long. Choose SHA-512 when a standard asks for it, or when you hash a lot of data on 64-bit machines without SHA hardware support. Use neither for passwords.

## SHA-256 vs SHA-512 at a glance

| | SHA-256 | SHA-512 |
|---|---|---|
| Output | 256 bits, 64 hex characters | 512 bits, 128 hex characters |
| Work to find a collision | About 2^128 | About 2^256 |
| Internal word size | 32 bits | 64 bits |
| Block size | 64 bytes | 128 bytes |
| Known practical attacks | None | None |
| You will meet it in | TLS certificates, Docker image digests, Bitcoin, download checksums | npm lockfiles, Ed25519 signatures, older Linux password files (as sha512crypt) |

Both belong to the SHA-2 family, published by NIST. The same text gives completely different output in each.

```text
abc

SHA-256  ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad
SHA-512  ddaf35a193617abacc417349ae20413112e6fa4e89a97ea20a9eeee64b55d39a
         2192992a274fc1a836ba3c23a3feebbd454d4423643ce80e2a9ac94fa54ca49f
```

You can see both at once in the [Hash Generator](/hash).

## Is SHA-512 more secure than SHA-256?

On paper, yes. In practice both are far out of reach. A collision in SHA-256 would take around 2^128 attempts, which no one can do. If your system gets broken, it will be through a leaked key or a bug, and a longer hash won't help.

One thing to watch in both: plain SHA-256 and SHA-512 allow length extension. Someone who knows `hash(secret + message)` can work out the hash of a longer message without knowing the secret. Don't build a signature that way. Use HMAC, which is made for this.

```javascript
import { createHmac } from 'node:crypto';

const signature = createHmac('sha256', secret).update(body).digest('hex');
```

JWTs do exactly this. [HS256 vs HS512](/blog/hs256-vs-hs512-jwt-signing) covers the choice there.

## Which is faster?

It depends on the processor.

- **With SHA instructions**, found in most recent x86 and ARM chips, SHA-256 is usually faster.
- **Without them, on a 64-bit machine**, SHA-512 is often faster on large inputs, because it handles 64 bits at a time.
- **On small 32-bit devices**, SHA-256 is clearly faster.

On our own test server, SHA-256 ran 2.3 times as fast as SHA-512 with those instructions switched on. With them off, SHA-512 was 1.6 times as fast. If speed matters, measure on the machine you will use.

```bash
openssl speed -evp sha256
openssl speed -evp sha512
```

## When to use SHA-256

- Checksums for downloads and build files
- Finding duplicate files, or cache keys
- HMAC signatures for webhooks and APIs
- Anything another system will read, because support is universal

## When to use SHA-512

- A standard, a customer or an existing format asks for it
- You hash large files on 64-bit servers and measured that it is faster
- You want SHA-384 or SHA-512/256, which are shortened versions that also resist length extension

## Making a hash

```javascript
const bytes = new TextEncoder().encode('abc');
const digest = await crypto.subtle.digest('SHA-256', bytes);
const hex = Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
```

```bash
printf 'abc' | sha256sum
```

Use `printf`, not `echo`. `echo` adds a line break, and that changes the hash.

## What about MD5 and SHA-1?

Both are broken for security. Researchers can make two different files with the same MD5 on an ordinary computer. For SHA-1, the [SHAttered](https://shattered.io/) team published two different PDF files with the same hash in 2017.

They still work for spotting a damaged download when nobody is trying to trick you, and you will meet them in older systems. Don't choose either for anything new.

## Don't use any of these for passwords

SHA-256 and SHA-512 are built to be fast. That is exactly wrong for passwords, because one graphics card can try billions of guesses per second against a leaked list. MD5 and SHA-1 are worse still.

Use a password hash. It is slow on purpose, and it adds a random salt so equal passwords don't look equal. Argon2id and scrypt also need a lot of memory, which makes guessing on graphics cards expensive.

| Choice | Starting settings |
|---|---|
| Argon2id | 19 MiB of memory, 2 passes, 1 lane |
| scrypt | N = 2^17, r = 8, p = 1 |
| bcrypt | Cost 10 or more. Most versions only read the first 72 bytes |

These match the [OWASP password storage guide](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html). Raise them as far as your login time allows.

```javascript
import argon2 from 'argon2';

const stored = await argon2.hash(password, { type: argon2.argon2id });
const matches = await argon2.verify(stored, password);
```

### Moving off MD5 or SHA-1

You can't turn an old hash back into a password, so upgrade in two steps.

1. Wrap every old hash now: store `argon2(old_hash)` and mark the row as wrapped. The weak hashes are gone the same day.
2. When someone logs in, check the wrapped version, then hash the real password and replace it.

## Hashing is not encryption

Encryption can be undone with a key. A hash can't be undone at all. If you need the original value back, you want encryption. If you only need to know whether two things are the same, you want a hash.
