// 보호글(visibility: protected)을 다루는 Node 쪽 도우미. 빌드 뒤 암호화(scripts/protect.mjs),
// 키 만들기(scripts/share.mjs), velog 동기화(scripts/velog-sync.mjs)가 같이 씁니다.
// 암호화 자체는 src/protected-crypto.mjs (브라우저와 같은 코드).
import { readFileSync, existsSync } from 'node:fs';
import { dirname, resolve, extname } from 'node:path';
import matter from 'gray-matter';
import { parse } from 'yaml';
import { ZxcvbnFactory } from '@zxcvbn-ts/core';
import * as zxcvbnCommon from '@zxcvbn-ts/language-common';
import * as zxcvbnEn from '@zxcvbn-ts/language-en';
import { listPostFiles } from './post-files.mjs';
import { content } from './content-dir.mjs';
import { normalizeSite } from './protected-crypto.mjs';

export const isProtected = (data) => data.visibility === 'protected';

// site.yml의 사이트 주소 (끝의 / 없이). 키와 이미지 주소가 이 값에 따라 달라져요.
export const siteUrl = () => normalizeSite(parse(readFileSync(content('site.yml'), 'utf8')).url);

// 공유 링크: 주소의 # 뒷부분은 서버로 전송되지 않아요
export const shareLink = (site, number, key) => `${normalizeSite(site)}/posts/${number}/#k=${encodeURIComponent(key)}`;

// 배포되는(draft가 아닌) 보호글 목록
export function listProtectedPosts() {
  return listPostFiles()
    .map((p) => ({ ...p, ...matter(readFileSync(p.path, 'utf8')) }))
    .filter((p) => !p.data.draft && isProtected(p.data));
}

// 본문 속 글 폴더 기준 이미지 (./사진.png, ../../images/공용.png). velog 동기화와 같은 규칙으로 찾아요.
// 반환: [{ ref: 본문에 적힌 경로, file: 실제 파일 경로 }] (파일이 없는 경로는 뺌)
const isRelative = (p) => !/^([a-z]+:|\/|#)/i.test(p);
export function bodyImages(postPath, markdown) {
  const out = [];
  for (const m of markdown.matchAll(/!\[[^\]]*\]\(\s*([^)\s]+)/g)) {
    const ref = m[1];
    if (!isRelative(ref)) continue;
    const file = resolve(dirname(postPath), decodeURI(ref));
    if (existsSync(file) && !out.some((o) => o.ref === ref)) out.push({ ref, file });
  }
  return out;
}

// velog에 올리는 보호글 이미지 원본의 확장자 (사이트 빌드와 velog 동기화가 같은 이름을 만들도록)
export const imageExt = (file) => extname(file).slice(1).toLowerCase();

// ── 직접 정한 키의 강도 ──
// zxcvbn: 흔한 비밀번호, 단어, 날짜, 키보드 패턴 등을 고려해 "몇 번 만에 맞힐 수 있나"를 추정
let zxcvbn;
// PBKDF2 60만 번을 거치면 GPU 한 대로 초당 약 1만 번 시도할 수 있다고 봐요 (대략적인 값)
const GUESSES_PER_SECOND = 1e4;
// 이보다 적게 맞혀 볼 수 있으면 경고 (GPU 한 대로 약 30년)
const WEAK_BELOW = 1e13;

function duration(seconds) {
  const units = [
    [365 * 24 * 3600, '년'],
    [24 * 3600, '일'],
    [3600, '시간'],
    [60, '분'],
  ];
  for (const [s, name] of units) if (seconds >= s) return `약 ${Math.round(seconds / s).toLocaleString('ko-KR')}${name}`;
  return '1분 이내';
}

// 약하면 경고 문장, 충분하면 null
export function weakKeyWarning(key) {
  zxcvbn ??= new ZxcvbnFactory({ graphs: zxcvbnCommon.adjacencyGraphs, dictionary: { ...zxcvbnCommon.dictionary, ...zxcvbnEn.dictionary } });
  const { guesses } = zxcvbn.check(key);
  if (guesses >= WEAK_BELOW) return null;
  return `키가 약해요. 암호문을 받아 간 사람이 GPU 한 대로 ${duration(guesses / GUESSES_PER_SECOND)}이면 풀 수 있다고 추정돼요.`;
}
