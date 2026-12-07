// GitHub Pages 사이트(원본) → velog 단방향 동기화.
//
// - posts/<번호>-<메모>.md, posts/<번호>-<메모>/index.md 중 draft가 아니고 velog: false가 아닌 글을 velog에 올립니다.
// - 글 폴더의 이미지(./사진.png)는 배포된 사이트 페이지에서 실제 이미지 주소를 찾아 바꿉니다.
//   그래서 사이트 배포가 끝난 뒤에 실행해야 합니다.
// - 보호글(visibility: protected)은 velog에 항상 비공개로 올립니다. 본문 이미지는 배포된 페이지에서 찾을 수 없어서
//   (암호화돼 있음) 키로 주소를 직접 계산합니다 (scripts/protect.mjs가 같은 이름으로 원본을 올려 둠).
// - velog 글 주소(url_slug)는 폴더 이름의 메모 부분입니다 (frontmatter에 velogSlug가 있으면 그 값).
//   그 주소의 글이 이미 있으면 수정(editPost), 없으면 새로 작성(writePost).
//   그래서 velog에 올린 뒤 메모를 바꾸면 velog에는 새 글로 올라갑니다. 바꿔야 하면 velogSlug에 예전 주소를 적으세요.
// - 제목/본문/태그/설명이 이미 같으면 건너뜁니다.
// - 본문 끝에 "원문" 링크를 붙이고, /로 시작하는 이미지·링크 경로는 사이트 절대 주소로 바꿉니다.
// - velog에서 직접 고친 내용은 다음 동기화 때 덮어써집니다. (원본은 항상 이 저장소)
//
// velog에는 공식 글쓰기 API가 없어서, velog 웹 에디터가 쓰는 GraphQL을 그대로 호출합니다(비공식).
//
// velog 아이디, 글 끝 문구, 사이트 주소는 settings/velog.yml에서 읽습니다 (주소가 ''이면 site.yml의 url).
//
// 환경 변수
//   VELOG_ACCESS_TOKEN   velog.io 쿠키 access_token  (선택)
//   VELOG_REFRESH_TOKEN  velog.io 쿠키 refresh_token (필수)
//   VELOG_GRAPHQL        엔드포인트 (기본: v3 → 실패 시 v2 순서로 시도)
//   ASTROLABE_SITE       사이트 주소를 임시로 바꿀 때 (테스트용)
//
// 사용: node scripts/velog-sync.mjs [--dry-run] [글 번호 ...]

import { readFileSync } from 'node:fs';
import { basename, extname, posix } from 'node:path';
import matter from 'gray-matter';
import { parse } from 'yaml';
import { listPostFiles, toUrlSlug } from '../src/post-files.mjs';
import { content } from '../src/content-dir.mjs';
import { deriveKeys, imageName } from '../src/protected-crypto.mjs';
import { bodyImages, imageExt, isProtected, siteUrl } from '../src/protected.mjs';

const site = parse(readFileSync(content('site.yml'), 'utf8')) ?? {};
const velog = parse(readFileSync(content('settings/velog.yml'), 'utf8')) ?? {};
const SITE = (process.env.ASTROLABE_SITE || velog.url || site.url).replace(/\/$/, '');
const USERNAME = velog.username;
const FOOTER = velog.footer ?? '';
if (!USERNAME) {
  console.error('내용 폴더의 settings/velog.yml에 username이 없어요.');
  process.exit(1);
}
const ENDPOINTS = process.env.VELOG_GRAPHQL
  ? [process.env.VELOG_GRAPHQL]
  : ['https://v3.velog.io/graphql', 'https://v2.velog.io/graphql'];

const args = process.argv.slice(2);
const DRY = args.includes('--dry-run');
const only = args.filter((a) => !a.startsWith('--'));

let accessToken = process.env.VELOG_ACCESS_TOKEN || '';
let refreshToken = process.env.VELOG_REFRESH_TOKEN || '';

if (!refreshToken && !DRY) {
  console.log('VELOG_REFRESH_TOKEN이 없어 velog 동기화를 건너뜁니다.');
  process.exit(0);
}

let endpoint = null;

async function gql(query, variables) {
  const candidates = endpoint ? [endpoint] : ENDPOINTS;
  let lastErr;
  for (const url of candidates) {
    try {
      const cookie = [accessToken && `access_token=${accessToken}`, refreshToken && `refresh_token=${refreshToken}`]
        .filter(Boolean)
        .join('; ');
      const res = await fetch(url, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          origin: 'https://velog.io',
          referer: 'https://velog.io/',
          ...(cookie ? { cookie } : {}),
        },
        body: JSON.stringify({ query, variables }),
      });
      // 만료된 access_token은 서버가 refresh_token으로 새로 발급해 Set-Cookie로 돌려줍니다.
      for (const c of res.headers.getSetCookie?.() ?? []) {
        const m = c.match(/^(access_token|refresh_token)=([^;]+)/);
        if (m && m[1] === 'access_token') accessToken = m[2];
        if (m && m[1] === 'refresh_token') refreshToken = m[2];
      }
      if (!res.ok) throw new Error(`${url} → HTTP ${res.status}`);
      const json = await res.json();
      if (json.errors?.length) {
        const msg = json.errors.map((e) => e.message).join('; ');
        // 데이터가 같이 왔으면(부분 실패) 경고만 하고 진행
        if (json.data && Object.values(json.data).some(Boolean)) console.warn(`  경고: ${msg}`);
        else throw new Error(msg);
      }
      endpoint = url;
      return json.data;
    } catch (e) {
      lastErr = e;
      if (endpoint) break; // 이미 정해진 엔드포인트에서의 실패는 그대로 보고
    }
  }
  throw lastErr;
}

const Q_POST = `query ($username: String, $url_slug: String) {
  post(username: $username, url_slug: $url_slug) { id title body tags short_description url_slug is_private thumbnail }
}`;
const M_WRITE = `mutation ($title: String, $body: String, $tags: [String], $is_markdown: Boolean, $is_temp: Boolean,
  $is_private: Boolean, $url_slug: String, $thumbnail: String, $meta: JSON, $series_id: ID) {
  writePost(title: $title, body: $body, tags: $tags, is_markdown: $is_markdown, is_temp: $is_temp,
    is_private: $is_private, url_slug: $url_slug, thumbnail: $thumbnail, meta: $meta, series_id: $series_id) { id url_slug }
}`;
const M_EDIT = `mutation ($id: ID!, $title: String, $body: String, $tags: [String], $is_markdown: Boolean, $is_temp: Boolean,
  $is_private: Boolean, $url_slug: String, $thumbnail: String, $meta: JSON, $series_id: ID) {
  editPost(id: $id, title: $title, body: $body, tags: $tags, is_markdown: $is_markdown, is_temp: $is_temp,
    is_private: $is_private, url_slug: $url_slug, thumbnail: $thumbnail, meta: $meta, series_id: $series_id) { id url_slug }
}`;

// 배포된 글 페이지 HTML (한 글에 한 번만 받음)
const pageCache = new Map();
function livePage(origin) {
  if (!pageCache.has(origin)) {
    pageCache.set(
      origin,
      fetch(origin)
        .then((res) => (res.ok ? res.text() : ''))
        .catch(() => ''),
    );
  }
  return pageCache.get(origin);
}

// 배포된 글 페이지의 <img> 주소 목록 (Astro가 이미지를 /_astro/사진.해시.webp 로 바꿔 두므로)
async function liveImages(origin) {
  const html = await livePage(origin);
  return [...html.matchAll(/<img[^>]*\ssrc="([^"]+)"/g)].map((m) => new URL(m[1], origin).href);
}

// velog 썸네일: velogThumbnail이 있으면 그 주소, 없고 썸네일(글 폴더의 cover 이미지나 ogImage)이 있으면
// 배포된 글의 미리보기 이미지(og:image) 주소
async function thumbnailOf(number, slug, data, hasCover) {
  if (data.velogThumbnail) return data.velogThumbnail;
  if (!data.ogImage && !hasCover) return null;
  const html = await livePage(`${SITE}/posts/${number}/`);
  const hit = html.match(/<meta property="og:image" content="([^"]+)"/);
  if (!hit) console.warn(`  경고: ${slug}의 미리보기 이미지를 배포된 페이지에서 못 찾았어요 (velog 썸네일 없이 올림)`);
  return hit ? hit[1] : null;
}

const isRelative = (p) => !/^([a-z]+:|\/|#)/i.test(p);

// 보호글 본문 이미지: 키와 원본 내용으로 만든 이름 (사이트 빌드와 같은 규칙). 키를 만드는 salt는 site.yml의 주소
async function protectedImages(number, file, content, key) {
  const keys = await deriveKeys(String(key), siteUrl(), number);
  const map = new Map();
  for (const { ref, file: src } of bodyImages(file, content)) {
    map.set(ref, `${SITE}/_astro/${await imageName(keys.image, readFileSync(src))}.${imageExt(src)}`);
  }
  return map;
}

async function toVelogBody(number, slug, content, file, data) {
  const origin = `${SITE}/posts/${number}/`;
  const locked = isProtected(data) ? await protectedImages(number, file, content, data.key) : null;
  const needsImages = !locked && /!\[[^\]]*\]\((?!\s*([a-z]+:|\/))/i.test(content);
  const imgs = needsImages ? await liveImages(origin) : [];
  // ](./사진.png) → 배포된 이미지 주소. 파일 이름(확장자 앞)이 같은 이미지를 찾음
  const resolveImage = (p) => {
    if (locked) {
      const hit = locked.get(p);
      if (!hit) console.warn(`  경고: ${slug}의 이미지 ${p}를 글 폴더에서 못 찾았어요 (velog에서 깨질 수 있음)`);
      return hit ?? p;
    }
    const stem = basename(posix.normalize(p), extname(p));
    const hit = imgs.find((src) => basename(new URL(src).pathname).startsWith(`${stem}.`));
    if (!hit) console.warn(`  경고: ${slug}의 이미지 ${p}를 배포된 페이지에서 못 찾았어요 (velog에서 깨질 수 있음)`);
    return hit ?? p;
  };
  const body = content
    .replace(/<!--[\s\S]*?-->\n?/g, '') // 주석(메모)은 velog에 올리지 않음
    .replace(/(!\[[^\]]*\]\()([^)\s]+)/g, (m, pre, p) => (isRelative(p) ? `${pre}${resolveImage(p)}` : m))
    .replace(/\]\((\/[^)\s]*)/g, (_, p) => `](${SITE}${p}`) // ](/about/) → 절대 주소
    .replace(/src="(\/[^"]*)"/g, (_, p) => `src="${SITE}${p}"`)
    .trim();
  const footer = FOOTER.replace(/\{url\}/g, origin).trim();
  return footer ? `${body}\n\n---\n\n${footer}\n` : `${body}\n`;
}

const EMPTY_DESCRIPTION = '\u200B'; // 폭 없는 공백 (눈에 안 보이는 글자)

// velog는 태그를 사이트 전체에서 공유해서, 이미 있는 태그면 그 표기로 바꿔 저장해요 (ctf → CTF 등).
// 그래서 대소문자, 공백, -, _ 차이는 같은 태그로 봐요.
const tagKey = (t) => t.toLowerCase().replace(/[\s_-]+/g, '');
function sameTags(a = [], b = []) {
  return a.map(tagKey).sort().join('\u0000') === b.map(tagKey).sort().join('\u0000');
}

// 글 목록 (이름 규칙과 번호 겹침은 src/post-files.mjs에서 검사)
const files = listPostFiles();
let changed = 0;
let failed = 0;
const usedSlugs = new Map();

for (const { number, memo, path: file, cover } of files) {
  if (only.length && !only.includes(String(number))) continue;
  const { data, content } = matter(readFileSync(file, 'utf8'));
  if (data.draft || data.velog === false) continue;
  const raw = data.velogSlug ?? (memo || String(number));
  const slug = toUrlSlug(raw);
  if (!slug) {
    failed++;
    console.error(`✗ ${number}: velog 주소로 쓸 글자가 없어요 ('${raw}'). velogSlug를 적어 주세요.`);
    continue;
  }
  if (slug !== raw) console.warn(`  경고: ${number}의 velog 주소 '${raw}'에서 쓸 수 없는 글자를 빼고 '${slug}'로 올려요`);
  if (usedSlugs.has(slug)) {
    failed++;
    console.error(`✗ ${number}: velog 주소 '${slug}'가 ${usedSlugs.get(slug)}번 글과 겹쳐요. 메모나 velogSlug를 바꿔 주세요.`);
    continue;
  }
  usedSlugs.set(slug, number);
  if (extname(file) === '.mdx') {
    console.log(`- ${slug}: MDX 글은 velog에서 깨질 수 있어 건너뜀 (velog: false로 명시 권장)`);
    continue;
  }

  const post = {
    title: data.title,
    body: await toVelogBody(number, slug, content, file, data),
    tags: data.tags ?? [],
    is_markdown: true,
    is_temp: false,
    // 보호글은 velog에서 나만 보게 (키를 잊었을 때 velog에서 볼 수 있도록)
    is_private: data.velog === 'private' || isProtected(data),
    url_slug: slug,
    thumbnail: await thumbnailOf(number, slug, data, Boolean(cover)),
    // velog는 설명이 비어 있으면 본문 앞부분을 설명으로 보여 줘요.
    // 사이트처럼 빈칸으로 두려고, 눈에 안 보이는 글자(폭 없는 공백 U+200B) 하나를 설명으로 보냄
    meta: { short_description: data.description || EMPTY_DESCRIPTION },
    series_id: null,
  };

  try {
    const existing = DRY && !refreshToken ? null : (await gql(Q_POST, { username: USERNAME, url_slug: slug })).post;
    // velog 글과 다른 항목 (하나도 없으면 건너뜀)
    const diff = existing
      ? [
          existing.title !== post.title && '제목',
          existing.body?.trim() !== post.body.trim() && '본문',
          !sameTags(existing.tags, post.tags) && `태그 (velog: ${(existing.tags ?? []).join(', ')})`,
          (existing.short_description ?? '') !== post.meta.short_description && '설명',
          Boolean(existing.is_private) !== post.is_private && '공개 여부',
          (existing.thumbnail ?? null) !== post.thumbnail && '썸네일',
        ].filter(Boolean)
      : [];
    if (existing && !diff.length) {
      console.log(`= ${slug}: 변경 없음`);
      continue;
    }
    const why = diff.length ? ` [바뀐 항목: ${diff.join(', ')}]` : '';
    const action = existing ? '수정' : '새 글';
    if (DRY) {
      console.log(`~ ${slug}: ${action}${post.is_private ? ' (비공개)' : ''}${why} 예정 (dry-run)${post.thumbnail ? `
    썸네일: ${post.thumbnail}` : ''}`);
      continue;
    }
    if (existing) await gql(M_EDIT, { id: existing.id, ...post });
    else await gql(M_WRITE, post);
    changed++;
    console.log(`✓ ${slug}: ${action}${post.is_private ? ' (비공개)' : ''}${why} → https://velog.io/@${USERNAME}/${slug}`);
  } catch (e) {
    failed++;
    console.error(`✗ ${slug}: ${e.message}`);
  }
}

console.log(`\n완료: ${changed}개 반영, ${failed}개 실패${endpoint ? ` (endpoint ${endpoint})` : ''}`);
if (failed) {
  console.error(
    '로그인 쿠키가 만료됐을 수 있어요. velog.io에 다시 로그인한 뒤 refresh_token 값을 GitHub Secret VELOG_REFRESH_TOKEN에 새로 넣어 주세요.',
  );
  process.exit(1);
}
