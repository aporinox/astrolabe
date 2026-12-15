// Protected-post encryption, shared by the build (scripts/protect.mjs), the velog sync and the browser (unlocking a
// post). It must run in the browser too, so it uses only Web Crypto (globalThis.crypto.subtle) and TextEncoder.
// No node: modules.
//
// key → PBKDF2 (SHA-256, 600,000 iterations) → 512 bits
//   first 256 bits: body encryption key (AES-256-GCM)
//   last 256 bits:  key for image file names (HMAC-SHA256)
// The salt comes from the site address and the post number, so it never changes. The same key then gives the same
// image addresses, and the velog sync does not report an "update" every time. A new key changes them.

export const ITERATIONS = 600_000;
const subtle = globalThis.crypto.subtle;
const encoder = new TextEncoder();

export function toBase64Url(bytes) {
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function fromBase64Url(text) {
  const s = atob(text.replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(s, (c) => c.charCodeAt(0));
}

const toHex = (bytes) => [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('');

// The site address without a trailing / (the same value whether common/site.yml has one or not)
export const normalizeSite = (site) => site.replace(/\/+$/, '');

// Derives both keys from the post key (or a self-chosen password). Takes about 0.3 s (slow on purpose)
export async function deriveKeys(key, site, number) {
  const salt = new Uint8Array(await subtle.digest('SHA-256', encoder.encode(`astrolabe:${normalizeSite(site)}:${number}`)));
  const base = await subtle.importKey('raw', encoder.encode(key.normalize('NFC')), 'PBKDF2', false, ['deriveBits']);
  const bits = new Uint8Array(await subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: ITERATIONS }, base, 512));
  return { content: bits.slice(0, 32), image: bits.slice(32) };
}

// Encrypts the body HTML. A fresh iv each time, so every build gives a different result (same key still opens it)
export async function encryptText(contentKey, text) {
  const iv = globalThis.crypto.getRandomValues(new Uint8Array(12));
  const key = await subtle.importKey('raw', contentKey, 'AES-GCM', false, ['encrypt']);
  const data = new Uint8Array(await subtle.encrypt({ name: 'AES-GCM', iv }, key, encoder.encode(text)));
  return { iv: toBase64Url(iv), data: toBase64Url(data) };
}

// Throws (OperationError) when the key is wrong
export async function decryptText(contentKey, payload) {
  const key = await subtle.importKey('raw', contentKey, 'AES-GCM', false, ['decrypt']);
  const plain = await subtle.decrypt({ name: 'AES-GCM', iv: fromBase64Url(payload.iv) }, key, fromBase64Url(payload.data));
  return new TextDecoder().decode(plain);
}

// File name of a protected image (without extension): 128 bits from the image key and the file bytes (32 hex chars).
// Lowercase only, so names cannot collide on case-insensitive file systems such as Windows.
export async function imageName(imageKey, bytes) {
  const key = await subtle.importKey('raw', imageKey, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const mac = new Uint8Array(await subtle.sign('HMAC', key, bytes));
  return toHex(mac.slice(0, 16));
}

// The random key made by npm run share: 128 bits (22 base64url characters)
export function randomKey() {
  return toBase64Url(globalThis.crypto.getRandomValues(new Uint8Array(16)));
}
