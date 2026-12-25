export function bytesToBase64(bytes: Uint8Array, urlSafe = false): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  const encoded = btoa(binary);
  return urlSafe ? encoded.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') : encoded;
}

export const textToBase64 = (text: string, urlSafe = false) => bytesToBase64(new TextEncoder().encode(text), urlSafe);

/**
 * Reads standard or URL-safe Base64, with or without padding, line breaks or a data: prefix.
 * Throws an Error with a plain message when the input is not Base64.
 */
export function base64ToBytes(input: string): Uint8Array {
  const body = input
    .replace(/^\s*data:[^,]*,/, '')
    .replace(/\s+/g, '')
    .replace(/-/g, '+')
    .replace(/_/g, '/');
  const bad = /[^A-Za-z0-9+/=]/.exec(body);
  if (bad) throw new Error(`"${String.fromCodePoint(body.codePointAt(bad.index)!)}" is not a Base64 character.`);
  const unpadded = body.replace(/=+$/, '');
  if (unpadded.includes('=')) throw new Error('There is a = in the middle. Padding is only allowed at the end.');
  if (unpadded.length % 4 === 1) throw new Error('The length is off by one, so a character is missing or extra.');
  const binary = atob(unpadded.padEnd(Math.ceil(unpadded.length / 4) * 4, '='));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

/** The text, or null when the bytes are not valid UTF-8 (an image, for example). */
export function bytesToText(bytes: Uint8Array): string | null {
  try {
    return new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes);
  } catch {
    return null;
  }
}
