// 보호글의 키를 만들고 공유 링크를 출력합니다.
//
//   npm run share -- 7                  7번 글: 키가 없으면 무작위 키를 만들어 넣고, 공유 링크 출력
//   npm run share -- 7 --key "우리끼리"   키를 직접 정함 (약하면 경고만)
//   npm run share -- 7 --new            키를 새로 만듦 (다음 배포부터 예전 링크·키로는 안 열림)
//   npm run share -- --list             보호글 전체와 공유 링크
//
// 글 맨 위에 visibility: protected가 먼저 있어야 해요. 키는 그 글의 key: 줄에 저장됩니다.
// 링크의 # 뒷부분(키)은 브라우저가 서버로 보내지 않아요.
import { readFileSync, writeFileSync } from 'node:fs';
import matter from 'gray-matter';
import { listPostFiles } from '../src/post-files.mjs';
import { randomKey } from '../src/protected-crypto.mjs';
import { isProtected, listProtectedPosts, shareLink, siteUrl, weakKeyWarning } from '../src/protected.mjs';

const args = process.argv.slice(2);
const fail = (msg) => {
  console.error(msg);
  process.exit(1);
};
const site = siteUrl();

if (args.includes('--list')) {
  const posts = listProtectedPosts();
  if (!posts.length) console.log('보호글이 없어요.');
  for (const p of posts) {
    console.log(`${p.number}. ${p.data.title}`);
    console.log(p.data.key ? `   ${shareLink(site, p.number, String(p.data.key))}` : '   (키 없음: npm run share -- ' + p.number + ')');
  }
  process.exit(0);
}

const number = Number(args.find((a) => /^\d+$/.test(a)));
if (!number) fail('글 번호를 적어 주세요. 예: npm run share -- 7   (목록: npm run share -- --list)');
const keyAt = args.indexOf('--key');
const chosen = keyAt >= 0 ? args[keyAt + 1] : undefined;
if (keyAt >= 0 && !chosen) fail('--key 뒤에 키를 적어 주세요. 예: npm run share -- 7 --key "우리끼리"');
if (chosen && /[\r\n]/.test(chosen)) fail('키에는 줄바꿈을 넣을 수 없어요.');

const post = listPostFiles().find((p) => p.number === number);
if (!post) fail(`${number}번 글이 없어요.`);
const text = readFileSync(post.path, 'utf8');
const { data } = matter(text);
if (!isProtected(data)) fail(`posts/${post.name}: 글 맨 위에 visibility: protected를 먼저 넣어 주세요.`);

const current = data.key === undefined ? '' : String(data.key);
const key = chosen ?? (current && !args.includes('--new') ? current : randomKey());

if (key !== current) {
  // 글 맨 위(--- 사이)의 key: 줄만 바꾸거나 visibility: 줄 다음에 넣음. 나머지(메모 등)는 그대로
  const eol = text.includes('\r\n') ? '\r\n' : '\n';
  const m = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text);
  if (!m) fail(`posts/${post.name}: 글 맨 위 설정(--- 사이)을 찾지 못했어요.`);
  const line = `key: '${key.replace(/'/g, "''")}'`;
  const lines = m[1].split(/\r?\n/);
  const at = lines.findIndex((l) => /^key\s*:/.test(l));
  if (at >= 0) lines[at] = line;
  else lines.splice(lines.findIndex((l) => /^visibility\s*:/.test(l)) + 1, 0, line);
  const start = text.indexOf(m[1]);
  writeFileSync(post.path, text.slice(0, start) + lines.join(eol) + text.slice(start + m[1].length));
  console.log(current ? '키를 바꿨어요. 배포하면 예전 링크와 키로는 열리지 않아요.' : '키를 만들어 넣었어요.');
}

if (chosen) {
  const warning = weakKeyWarning(key);
  if (warning) console.warn(`경고: ${warning}`);
}
console.log(`${number}. ${data.title}`);
console.log(`공유 링크: ${shareLink(site, number, key)}`);
console.log('키만 따로 알려 줄 때: ' + key);
console.log('배포한 뒤부터 이 링크로 열려요.');
