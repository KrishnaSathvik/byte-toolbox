title: How to check a file with its SHA-256 checksum
summary: On Windows, macOS, Linux or in your browser.
metaTitle: Verify a SHA-256 Checksum on Windows, Mac, Linux | ByteToolBox
description: Check a download against its published SHA-256 checksum on Windows, macOS, Linux or in your browser, and learn what a match does and does not prove.
topic: Hashing
tool: /hash
date: 2026-06-24
updated: 2026-12-25
related: sha-256-vs-sha-512-which-hash-should-you-use, base64-encoding-when-and-why
---
Work out the SHA-256 of the file you have, and compare it with the one on the download page. If all 64 characters are the same, your copy is identical to the one that was published. If even one differs, don't open the file.

## In your browser

1. Open the [Hash Generator](/hash) and choose the file, or drop it on the page.
2. Paste the published checksum into the compare box.
3. The matching row is marked. If nothing matches, the page tells you.

The file is read on your own device and is never uploaded.

## On Windows

```powershell
Get-FileHash .\release.zip -Algorithm SHA256
```

To have PowerShell compare for you, paste the published value in quotes. It ignores upper and lower case and prints `True` or `False`.

```powershell
(Get-FileHash .\release.zip).Hash -eq "paste-the-published-checksum"
```

## On macOS

```bash
shasum -a 256 release.zip
```

## On Linux

```bash
sha256sum release.zip
```

If the project publishes a checksum file, let the tool do the comparing.

```bash
sha256sum --check --ignore-missing SHA256SUMS
```

It prints `release.zip: OK` when the file matches. On macOS, `shasum -a 256 --check SHA256SUMS` does the same.

## It doesn't match. Now what?

Go through these in order.

1. **Check the version.** The most common cause is a checksum for another version, or for the Mac file when you have the Windows one.
2. **Check the algorithm.** Count the characters. MD5 has 32, SHA-1 has 40, SHA-256 has 64 and SHA-512 has 128.
3. **Check the size.** A download that stopped early is smaller than it should be.
4. **Download it again** from the official site, on another network if you can.
5. **Still different?** Don't run it. Tell the project, because either their page or their file is wrong.

Upper and lower case don't matter, so `BA78` and `ba78` are the same.

## What a match proves

A match proves the file is the same as the one the checksum was made from. That catches broken downloads, bad disks and wrong files.

It does not prove the file is safe. If someone broke into the site, they could replace the file and the checksum together. A checksum from the same page as the download protects you from accidents, and much less from attackers.

For that you need a signature, which can only be made with the publisher's private key.

```bash
gpg --verify SHA256SUMS.asc SHA256SUMS
```

Get the public key from somewhere other than the download page, or the same problem comes back. Windows and macOS check the signatures on signed installers by themselves.

## Publishing checksums for your own releases

```bash
sha256sum dist/*.zip > SHA256SUMS
gpg --armor --detach-sign SHA256SUMS
```

- Make the checksums on the build machine, right after the build.
- Publish SHA-256. MD5 and SHA-1 can be forged. [SHA-256 vs SHA-512](/blog/sha-256-vs-sha-512-which-hash-should-you-use) explains the choice.
- Put the file name next to each checksum, in the format above, so `--check` works.

## Checking a file in code

Read the file in pieces so a large one doesn't fill the memory.

```javascript
import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';

async function sha256(path) {
  const hash = createHash('sha256');
  for await (const chunk of createReadStream(path)) hash.update(chunk);
  return hash.digest('hex');
}
```
