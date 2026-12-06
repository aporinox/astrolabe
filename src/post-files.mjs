// 글 파일 이름 규칙. 사이트(Astro), 새 글 만들기, velog 동기화가 모두 이 파일을 씁니다.
//
//   posts/<번호>-<메모>/index.md   (글 하나에 폴더 하나. 이미지도 같은 폴더에)
//   posts/<번호>-<메모>/cover.png  (있으면 썸네일: 링크 미리보기, 글 목록, 글 맨 위, velog. png·jpg·jpeg·webp)
//
// - 번호가 글 주소가 됩니다: 001-사이트-제작-후기 → /posts/1/
// - 메모는 편집기에서 알아보기 위한 이름이고, velog 글 주소로도 쓰입니다 (/@아이디/사이트-제작-후기).
//   메모는 없어도 됩니다 (001/index.md → velog 주소는 1).
import { readdirSync, existsSync } from 'node:fs';
import { join, extname } from 'node:path';
import { content } from './content-dir.mjs';

export const POSTS_DIR = content('posts');
const EXT = ['.md', '.mdx'];
export const COVER_EXT = ['png', 'jpg', 'jpeg', 'webp'];

// '001-사이트-제작-후기' → { number: 1, memo: '사이트-제작-후기' }, 규칙에 안 맞으면 null
export function parsePostName(name) {
  const m = /^(\d+)(?:-(.+))?$/.exec(name);
  if (!m) return null;
  const number = Number(m[1]);
  if (!Number.isSafeInteger(number) || number < 1) return null;
  return { number, memo: m[2] ?? '' };
}

export function postNameError(name) {
  return (
    `posts/${name}: 글 이름은 "번호-메모" 형식이어야 해요 (예: 001-사이트-제작-후기). ` +
    `번호는 1 이상. 새 글은 npm run new -- "글 제목" 으로 만들면 번호가 자동으로 붙어요.`
  );
}

// velog가 글 주소에 허용하는 글자만 남김 (영문, 숫자, 한글, 일본어·한자, '.', '-', 공백→'-')
export function toUrlSlug(text) {
  return text
    .replace(/[^0-9a-zA-Zㄱ-힣.　-〿぀-ゟ゠-ヿ＀-ﾟ一-龯㐀-䶿 -]/g, '')
    .trim()
    .replace(/ /g, '-')
    .replace(/--+/g, '-')
    .replace(/\.+$/, '');
}

// posts 안의 글 목록. 이름이 규칙에 안 맞거나 번호가 겹치면 오류.
export function listPostFiles(dir = POSTS_DIR) {
  const posts = [];
  for (const d of readdirSync(dir, { withFileTypes: true })) {
    if (d.name.startsWith('.')) continue;
    let name;
    let path;
    if (d.isFile() && EXT.includes(extname(d.name))) {
      const base = d.name.slice(0, -extname(d.name).length);
      throw new Error(
        `posts/${d.name}: 글은 폴더로 만들어 주세요 → posts/${base}/index${extname(d.name)} ` +
          `(폴더를 만들고 파일을 그 안에 index${extname(d.name)}로 옮기면 돼요)`,
      );
    } else if (d.isDirectory()) {
      name = d.name;
      path = EXT.map((e) => join(dir, d.name, `index${e}`)).find(existsSync);
      if (!path) continue; // 글이 없는 폴더(예: 이미지만)는 무시
    } else {
      continue;
    }
    const parsed = parsePostName(name);
    if (!parsed) throw new Error(postNameError(name));
    const covers = readdirSync(join(dir, d.name)).filter((f) => COVER_EXT.some((e) => f.toLowerCase() === `cover.${e}`));
    if (covers.length > 1) throw new Error(`posts/${name}: 썸네일(cover)이 여러 개예요 (${covers.join(', ')}). 하나만 남겨 주세요.`);
    posts.push({ name, path, cover: covers[0] ? join(dir, d.name, covers[0]) : null, ...parsed });
  }
  const seen = new Map();
  for (const p of posts) {
    if (seen.has(p.number)) {
      throw new Error(`posts: 번호 ${p.number}이(가) 겹쳐요 → ${seen.get(p.number)}, ${p.name}. 하나의 번호를 바꿔 주세요.`);
    }
    seen.set(p.number, p.name);
  }
  return posts.sort((a, b) => a.number - b.number);
}
