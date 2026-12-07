// 보호글 암호화. 빌드(scripts/protect.mjs), velog 동기화, 브라우저(글 화면의 잠금 해제)가 모두 이 파일을 씁니다.
// 브라우저에서도 돌아가야 해서 Web Crypto(globalThis.crypto.subtle)와 TextEncoder만 씁니다. node: 모듈 금지.
//
// 키 → PBKDF2(SHA-256, 60만 번) → 512비트
//   앞 256비트: 본문 암호화 키 (AES-256-GCM)
//   뒤 256비트: 이미지 파일 이름을 만드는 키 (HMAC-SHA256)
// salt는 사이트 주소와 글 번호로 정해서 늘 같아요. 그래야 같은 키면 이미지 주소도 같아서
// velog 동기화가 매번 "수정"으로 잡히지 않아요. 키를 바꾸면 이미지 주소도 바뀝니다.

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

// 사이트 주소는 끝의 / 를 빼고 씀 (site.yml에 / 가 있든 없든 같은 값)
export const normalizeSite = (site) => site.replace(/\/+$/, '');

// 글 키(또는 직접 정한 비밀번호)에서 두 키를 만듦. 0.3초쯤 걸려요 (일부러 느리게)
export async function deriveKeys(key, site, number) {
  const salt = new Uint8Array(await subtle.digest('SHA-256', encoder.encode(`astrolabe:${normalizeSite(site)}:${number}`)));
  const base = await subtle.importKey('raw', encoder.encode(key.normalize('NFC')), 'PBKDF2', false, ['deriveBits']);
  const bits = new Uint8Array(await subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: ITERATIONS }, base, 512));
  return { content: bits.slice(0, 32), image: bits.slice(32) };
}

// 본문 HTML 암호화. iv는 매번 새로 만들어서 빌드할 때마다 결과가 달라요 (그래도 같은 키로 풀림)
export async function encryptText(contentKey, text) {
  const iv = globalThis.crypto.getRandomValues(new Uint8Array(12));
  const key = await subtle.importKey('raw', contentKey, 'AES-GCM', false, ['encrypt']);
  const data = new Uint8Array(await subtle.encrypt({ name: 'AES-GCM', iv }, key, encoder.encode(text)));
  return { iv: toBase64Url(iv), data: toBase64Url(data) };
}

// 키가 틀리면 오류(OperationError)를 던져요
export async function decryptText(contentKey, payload) {
  const key = await subtle.importKey('raw', contentKey, 'AES-GCM', false, ['decrypt']);
  const plain = await subtle.decrypt({ name: 'AES-GCM', iv: fromBase64Url(payload.iv) }, key, fromBase64Url(payload.data));
  return new TextDecoder().decode(plain);
}

// 보호글 이미지의 파일 이름 (확장자 제외): 이미지 키와 파일 내용으로 만든 128비트 (16진수 32글자).
// 대소문자를 섞지 않는 건 Windows처럼 대소문자를 구분하지 않는 파일 시스템에서도 겹치지 않게 하려고요.
export async function imageName(imageKey, bytes) {
  const key = await subtle.importKey('raw', imageKey, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const mac = new Uint8Array(await subtle.sign('HMAC', key, bytes));
  return toHex(mac.slice(0, 16));
}

// npm run share가 만드는 무작위 키: 128비트 (base64url 22글자)
export function randomKey() {
  return toBase64Url(globalThis.crypto.getRandomValues(new Uint8Array(16)));
}
