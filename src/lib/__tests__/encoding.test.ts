import { createHash, randomBytes } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { base64ToBytes, bytesToBase64, bytesToText, textToBase64 } from '../base64';
import { ALGORITHMS, EMPTY_DIGESTS, hashBytes, md5, readChecksum } from '../hash';
import { clampCount, uuidV4 } from '../uuid';

describe('base64', () => {
  it('matches Node for every length, in both alphabets', () => {
    for (let length = 0; length < 70; length++) {
      const bytes = new Uint8Array(randomBytes(length));
      expect(bytesToBase64(bytes)).toBe(Buffer.from(bytes).toString('base64'));
      expect(bytesToBase64(bytes, true)).toBe(Buffer.from(bytes).toString('base64url'));
      expect(base64ToBytes(bytesToBase64(bytes, true))).toEqual(bytes);
    }
  });

  it('handles files larger than one chunk', () => {
    const bytes = new Uint8Array(randomBytes(100_001));
    expect(bytesToBase64(bytes)).toBe(Buffer.from(bytes).toString('base64'));
  });

  it('round-trips any script and emoji', () => {
    const text = 'Hello, 世界 👋 é';
    expect(bytesToText(base64ToBytes(textToBase64(text)))).toBe(text);
  });

  it('reads missing padding, line breaks and data: addresses', () => {
    expect(bytesToText(base64ToBytes('SGVs\nbG8'))).toBe('Hello');
    expect(bytesToText(base64ToBytes('data:text/plain;base64,SGVsbG8='))).toBe('Hello');
  });

  it('explains what is wrong', () => {
    expect(() => base64ToBytes('SGVs*G8=')).toThrow('"*" is not a Base64 character');
    expect(() => base64ToBytes('SGVsbG8=SGVs')).toThrow('in the middle');
    expect(() => base64ToBytes('SGVsb')).toThrow('off by one');
  });

  it('does not pass binary data off as text', () => {
    expect(bytesToText(new Uint8Array([0x89, 0x50, 0x4e, 0x47]))).toBeNull();
  });
});

describe('hashes', () => {
  it('md5 matches Node across block boundaries', () => {
    for (const length of [0, 1, 55, 56, 57, 63, 64, 65, 119, 120, 128, 1000, 100_003]) {
      const bytes = new Uint8Array(randomBytes(length));
      expect(md5(bytes)).toBe(createHash('md5').update(bytes).digest('hex'));
    }
  });

  it('md5 works on part of a larger buffer', () => {
    const all = new Uint8Array(randomBytes(300));
    const part = all.subarray(13, 213);
    expect(md5(part)).toBe(createHash('md5').update(part).digest('hex'));
  });

  it('hashes the raw bytes of a binary file', async () => {
    const bytes = new Uint8Array([0xff, 0xfe, 0x00, 0x80, 0x0d, 0x0a]);
    const digests = await hashBytes(bytes);
    for (const name of ALGORITHMS) {
      expect(digests[name]).toBe(createHash(name.replace('-', '').toLowerCase()).update(bytes).digest('hex'));
    }
  });

  it('ships the right hashes for empty input', async () => {
    expect(await hashBytes(new Uint8Array())).toEqual(EMPTY_DIGESTS);
  });

  it('finds the checksum in what people paste', () => {
    const sum = EMPTY_DIGESTS['SHA-256'];
    expect(readChecksum(`  ${sum.toUpperCase()}\n`)).toBe(sum);
    expect(readChecksum(`${sum}  release-1.2.zip`)).toBe(sum);
    expect(readChecksum(`SHA256 (release.zip) = ${sum}`)).toBe(sum);
    expect(readChecksum('')).toBe('');
  });
});

describe('uuid', () => {
  it('makes unique v4 values', () => {
    const ids = Array.from({ length: 1000 }, uuidV4);
    expect(new Set(ids).size).toBe(1000);
    for (const id of ids) expect(id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  });

  it('still makes v4 values where randomUUID is missing', () => {
    const real = globalThis.crypto;
    Object.defineProperty(globalThis, 'crypto', {
      value: { getRandomValues: (array: Uint8Array<ArrayBuffer>) => real.getRandomValues(array) },
      configurable: true,
    });
    try {
      expect(uuidV4()).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    } finally {
      Object.defineProperty(globalThis, 'crypto', { value: real, configurable: true });
    }
  });

  it('keeps the count between 1 and 1,000', () => {
    expect([clampCount(0), clampCount(-4), clampCount(NaN), clampCount(7.9), clampCount(99999)]).toEqual([1, 1, 1, 7, 1000]);
  });
});
