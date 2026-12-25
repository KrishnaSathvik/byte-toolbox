const SHIFTS = [7, 12, 17, 22, 5, 9, 14, 20, 4, 11, 16, 23, 6, 10, 15, 21];
const CONSTANTS = Int32Array.from({ length: 64 }, (_, i) => Math.floor(Math.abs(Math.sin(i + 1)) * 2 ** 32) | 0);

export const toHex = (bytes: Uint8Array) => Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');

/** MD5 (RFC 1321). Browsers leave it out of crypto.subtle because it is broken for security. */
export function md5(input: Uint8Array): string {
  // The last one or two blocks hold the leftover bytes, a 1 bit and the message length.
  const whole = input.length - (input.length % 64);
  const tail = new Uint8Array(input.length % 64 < 56 ? 64 : 128);
  tail.set(input.subarray(whole));
  tail[input.length % 64] = 0x80;
  const tailView = new DataView(tail.buffer);
  tailView.setUint32(tail.length - 8, (input.length * 8) >>> 0, true);
  tailView.setUint32(tail.length - 4, Math.floor(input.length / 2 ** 29), true);

  const state = new Int32Array([0x67452301, 0xefcdab89, 0x98badcfe, 0x10325476]);
  const words = new Int32Array(16);

  const run = (view: DataView, length: number) => {
    for (let offset = 0; offset < length; offset += 64) {
      for (let i = 0; i < 16; i++) words[i] = view.getInt32(offset + i * 4, true);
      let [a, b, c, d] = state;
      for (let i = 0; i < 64; i++) {
        let f: number;
        let g: number;
        if (i < 16) {
          f = (b & c) | (~b & d);
          g = i;
        } else if (i < 32) {
          f = (d & b) | (~d & c);
          g = (5 * i + 1) & 15;
        } else if (i < 48) {
          f = b ^ c ^ d;
          g = (3 * i + 5) & 15;
        } else {
          f = c ^ (b | ~d);
          g = (7 * i) & 15;
        }
        const sum = (a + f + CONSTANTS[i] + words[g]) | 0;
        const shift = SHIFTS[((i >> 4) << 2) | (i & 3)];
        a = d;
        d = c;
        c = b;
        b = (b + ((sum << shift) | (sum >>> (32 - shift)))) | 0;
      }
      state[0] += a;
      state[1] += b;
      state[2] += c;
      state[3] += d;
    }
  };
  run(new DataView(input.buffer, input.byteOffset, whole), whole);
  run(tailView, tail.length);

  const digest = new DataView(new ArrayBuffer(16));
  state.forEach((word, i) => digest.setInt32(i * 4, word, true));
  return toHex(new Uint8Array(digest.buffer));
}

export const ALGORITHMS = ['SHA-256', 'SHA-512', 'SHA-1', 'MD5'] as const;
export type Algorithm = (typeof ALGORITHMS)[number];
export type Digests = Record<Algorithm, string>;

/** Hashes of zero bytes, so the page has real values before any script runs. */
export const EMPTY_DIGESTS: Digests = {
  'SHA-256': 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
  'SHA-512':
    'cf83e1357eefb8bdf1542850d66d8007d620e4050b5715dc83f4a921d36ce9ce47d0d13c5d85f2b0ff8318d2877eec2f63b931bd47417a81a538327af927da3e',
  'SHA-1': 'da39a3ee5e6b4b0d3255bfef95601890afd80709',
  MD5: 'd41d8cd98f00b204e9800998ecf8427e',
};

export async function hashBytes(bytes: Uint8Array): Promise<Digests> {
  const sha = async (name: string) => toHex(new Uint8Array(await crypto.subtle.digest(name, bytes as BufferSource)));
  const [sha256, sha512, sha1] = await Promise.all([sha('SHA-256'), sha('SHA-512'), sha('SHA-1')]);
  return { 'SHA-256': sha256, 'SHA-512': sha512, 'SHA-1': sha1, MD5: md5(bytes) };
}

/** Pulls the checksum out of what people paste: "SHA256 (file) = ab12…", "ab12…  file.iso", mixed case or spaces. */
export function readChecksum(pasted: string): string {
  const joined = pasted.replace(/[\s:]/g, '').toLowerCase();
  if (/^[0-9a-f]+$/.test(joined)) return joined;
  const candidates = pasted.toLowerCase().match(/\b[0-9a-f]{32,128}\b/g) ?? [];
  return candidates.find((value) => [32, 40, 64, 128].includes(value.length)) ?? joined;
}

export const algorithmForLength = (length: number): Algorithm | undefined =>
  ({ 32: 'MD5', 40: 'SHA-1', 64: 'SHA-256', 128: 'SHA-512' } as Record<number, Algorithm>)[length];
