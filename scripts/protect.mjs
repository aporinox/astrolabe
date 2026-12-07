// 빌드 뒤 보호글(visibility: protected)의 목차와 본문을 암호화합니다 (npm run build에 포함, pagefind 색인 전에).
//
// 1. dist/posts/<번호>/index.html에서 <protected-start>와 <protected-end> 사이(목차 + 본문)를 꺼냄
// 2. 그 안의 이미지는 키와 이미지 내용으로 만든 추측할 수 없는 이름(/_astro/<32글자>.<확장자>)으로 옮기고,
//    원래 파일은 다른 공개 페이지가 쓰지 않으면 지움
// 3. 본문 속 원본 이미지(./사진.png)도 같은 방식의 이름으로 복사 (velog 동기화가 이 주소를 씀)
// 4. 꺼낸 HTML을 AES-GCM으로 암호화해 <script id="protected-data">로 바꿔 넣음 (src/components/ProtectedLock.astro가 풂)
// 5. 사이트맵에서 보호글 주소를 뺌 (보호글은 noindex라서)
// 6. 유출 검사: 보호글 본문의 문장, 원본 이미지, 잠금 표시가 dist 어디에도 남아 있지 않은지. 있으면 빌드 실패
//
// 공개 저장소의 빌드 로그에도 찍히므로 이미지 주소나 본문 내용은 출력하지 않아요.
import { readFileSync, writeFileSync, readdirSync, unlinkSync, existsSync } from 'node:fs';
import { join, extname, basename, relative } from 'node:path';
import { deriveKeys, encryptText, imageName } from '../src/protected-crypto.mjs';
import { bodyImages, imageExt, listProtectedPosts, siteUrl, weakKeyWarning } from '../src/protected.mjs';

const DIST = 'dist';
const START = '<protected-start></protected-start>';
const END = '<protected-end></protected-end>';
// 잠근 영역 안에서 찾는 이미지 주소 (src, srcset)
const IMAGE_URL = /\/_astro\/[^"'\s,()<>]+\.(?:png|jpe?g|webp|avif|gif|svg)/gi;
// 내용을 검사할 글자 파일
const TEXT_EXT = new Set(['.html', '.xml', '.json', '.js', '.mjs', '.css', '.txt', '.webmanifest']);

const fail = (msg) => {
  console.error(`보호글: ${msg}`);
  process.exit(1);
};

const walk = (dir, out = []) => {
  for (const d of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, d.name);
    if (d.isDirectory()) walk(p, out);
    else out.push(p);
  }
  return out;
};
const web = (file) => '/' + relative(DIST, file).replace(/\\/g, '/');

const site = siteUrl();
const posts = listProtectedPosts();

const movedFrom = new Set(); // 잠근 영역에서 옮긴 원래 이미지 주소
const secrets = []; // 유출 검사용: { number, html }
const sources = []; // 유출 검사용: 보호글 본문 원본 이미지 내용
let images = 0;

for (const post of posts) {
  const n = post.number;
  const file = join(DIST, 'posts', String(n), 'index.html');
  if (!existsSync(file)) fail(`${n}번 글의 페이지(${file})가 없어요.`);
  let html = readFileSync(file, 'utf8');
  const i = html.indexOf(START);
  const j = html.indexOf(END);
  if (i < 0 || j < i) fail(`${n}번 글에서 잠글 영역 표시를 찾지 못했어요 (src/layouts/PostLayout.astro).`);
  let secret = html.slice(i + START.length, j);

  const key = String(post.data.key ?? '');
  if (!key) fail(`${n}번 글에 key가 없어요. npm run share -- ${n} 을 실행하세요.`);
  const warning = weakKeyWarning(key);
  if (warning) console.warn(`경고: ${n}번 글의 ${warning}`);
  const keys = await deriveKeys(key, site, n);

  // 사이트에 보이는 이미지 (빌드가 만든 webp 등): 추측할 수 없는 이름으로 옮김
  for (const url of new Set(secret.match(IMAGE_URL) ?? [])) {
    const bytes = readFileSync(join(DIST, url));
    const name = `${await imageName(keys.image, bytes)}${extname(url).toLowerCase()}`;
    writeFileSync(join(DIST, '_astro', name), bytes);
    secret = secret.split(url).join(`/_astro/${name}`);
    movedFrom.add(url);
    images++;
  }
  // velog용 원본 이미지: velog 동기화가 같은 규칙으로 주소를 계산해요 (scripts/velog-sync.mjs)
  for (const { file: src } of bodyImages(post.path, post.content)) {
    const bytes = readFileSync(src);
    writeFileSync(join(DIST, '_astro', `${await imageName(keys.image, bytes)}.${imageExt(src)}`), bytes);
    sources.push(bytes);
  }

  const payload = { v: 1, site, number: n, ...(await encryptText(keys.content, secret)) };
  html = html.slice(0, i) + `<script type="application/json" id="protected-data">${JSON.stringify(payload)}</script>` + html.slice(j + END.length);
  writeFileSync(file, html);
  secrets.push({ number: n, html: secret });
}

// ── 옮긴 이미지의 원래 파일 지우기 ──
// 같은 원본에서 나온 다른 크기(cover.해시_다른해시.webp)도 같이. 다른 공개 페이지가 쓰는 파일은 남김
const files = walk(DIST);
const textFiles = files.filter((f) => TEXT_EXT.has(extname(f).toLowerCase()));
const publicText = textFiles.map((f) => readFileSync(f, 'utf8'));
const usedPublicly = (url) => publicText.some((t) => t.includes(url));
const prefixOf = (name) => /^(.+\.[A-Za-z0-9_-]{8})_[A-Za-z0-9_-]+\.\w+$/.exec(name)?.[1] ?? name.replace(/\.\w+$/, '');
const prefixes = new Set([...movedFrom].map((u) => prefixOf(basename(u))));
let removed = 0;
for (const f of files) {
  if (!f.startsWith(join(DIST, '_astro'))) continue;
  const name = basename(f);
  if (!prefixes.has(prefixOf(name)) || usedPublicly(`/_astro/${name}`)) continue;
  unlinkSync(f);
  removed++;
}

// ── 사이트맵에서 보호글 빼기 ──
for (const f of files.filter((f) => /sitemap-\d+\.xml$/.test(f) && existsSync(f))) {
  let xml = readFileSync(f, 'utf8');
  for (const { number } of secrets) {
    const loc = `${site}/posts/${number}/`.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    xml = xml.replace(new RegExp(`<url><loc>${loc}</loc>.*?</url>`, 'g'), '');
  }
  writeFileSync(f, xml);
}

// ── 유출 검사 ──
const problems = [];
const now = walk(DIST);
const nowText = now.filter((f) => TEXT_EXT.has(extname(f).toLowerCase())).map((f) => ({ f, t: readFileSync(f, 'utf8') }));
const squash = (s) => s.replace(/\s+/g, ' ');
const squashed = nowText.map(({ f, t }) => ({ f, t: squash(t) }));

for (const { f, t } of nowText) {
  if (t.includes('<protected-start') || t.includes('<protected-end')) problems.push(`잠글 영역 표시가 남아 있어요: ${web(f)}`);
}
for (const { number, html } of secrets) {
  // 태그 사이 글자 중 40자 이상인 덩어리 (코드 블록은 색칠 때문에 잘게 나뉘어서 대부분 빠짐)
  const runs = squash(html.replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' '))
    .split(/<[^>]*>/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 40);
  const hits = new Set();
  for (const run of new Set(runs)) for (const { f, t } of squashed) if (t.includes(run)) hits.add(web(f));
  for (const h of hits) problems.push(`${number}번 보호글 본문의 문장이 ${h}에 있어요`);
}
for (const f of now) {
  if (TEXT_EXT.has(extname(f).toLowerCase())) continue;
  const bytes = readFileSync(f);
  if (!sources.some((s) => s.length === bytes.length && s.equals(bytes))) continue;
  const name = basename(f);
  // 추측할 수 없는 이름(32글자)이거나 공개 페이지가 쓰는 파일이면 괜찮음
  if (/^[0-9a-f]{32}\.\w+$/.test(name) || usedPublicly(web(f))) continue;
  problems.push(`보호글 원본 이미지가 원래 이름으로 남아 있어요: ${web(f)}`);
}

if (problems.length) {
  console.error('보호글 유출 검사 실패 (배포하면 안 돼요):');
  for (const p of problems) console.error(`  - ${p}`);
  console.error('공개 글에 같은 문장(40자 이상)을 일부러 쓴 경우라면, 둘 중 한쪽 문장을 조금 바꿔 주세요.');
  process.exit(1);
}
console.log(`보호글: ${secrets.length}개 암호화, 이미지 ${images}개 옮김, 원래 파일 ${removed}개 지움, 유출 검사 통과`);
