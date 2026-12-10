// Post folder naming rules. The site (Astro), new posts and the velog sync all use this file.
//
//   posts/<number>-<memo>/index.md   (one folder per post; images in the same folder)
//   posts/<number>-<memo>/cover.png  (optional thumbnail: link preview, post list, top of the post, velog;
//                                     png, jpg, jpeg or webp)
//
// - The number is the post's address: 001-building-this-site → /posts/1/
// - The memo is a name to recognize the post in the editor, and also its velog address
//   (/@<id>/building-this-site). It is optional (001/index.md → velog address 1).
import { readdirSync, existsSync } from 'node:fs';
import { join, extname } from 'node:path';
import { content } from './content-dir.mjs';

export const POSTS_DIR = content('posts');
const EXT = ['.md', '.mdx'];
export const COVER_EXT = ['png', 'jpg', 'jpeg', 'webp'];

// '001-building-this-site' → { number: 1, memo: 'building-this-site' }, or null if the name breaks the rules
export function parsePostName(name) {
  const m = /^(\d+)(?:-(.+))?$/.exec(name);
  if (!m) return null;
  const number = Number(m[1]);
  if (!Number.isSafeInteger(number) || number < 1) return null;
  return { number, memo: m[2] ?? '' };
}

export function postNameError(name) {
  return (
    `posts/${name}: a post folder must be named "number-memo" (e.g. 001-building-this-site), ` +
    `with a number of 1 or more. npm run new -- "Post title" numbers new posts for you.`
  );
}

// Keeps only the characters velog allows in addresses (Latin letters, digits, Hangul, Japanese and CJK, '.', '-';
// spaces become '-')
export function toUrlSlug(text) {
  return text
    .replace(/[^0-9a-zA-Zㄱ-힣.　-〿぀-ゟ゠-ヿ＀-ﾟ一-龯㐀-䶿 -]/g, '')
    .trim()
    .replace(/ /g, '-')
    .replace(/--+/g, '-')
    .replace(/\.+$/, '');
}

// The posts in posts/. Throws if a name breaks the rules or a number is used twice.
export function listPostFiles(dir = POSTS_DIR) {
  const posts = [];
  for (const d of readdirSync(dir, { withFileTypes: true })) {
    if (d.name.startsWith('.')) continue;
    let name;
    let path;
    if (d.isFile() && EXT.includes(extname(d.name))) {
      const base = d.name.slice(0, -extname(d.name).length);
      throw new Error(
        `posts/${d.name}: a post must be a folder → posts/${base}/index${extname(d.name)} ` +
          `(make the folder and move the file into it as index${extname(d.name)})`,
      );
    } else if (d.isDirectory()) {
      name = d.name;
      path = EXT.map((e) => join(dir, d.name, `index${e}`)).find(existsSync);
      if (!path) continue; // folders without a post (e.g. images only) are ignored
    } else {
      continue;
    }
    const parsed = parsePostName(name);
    if (!parsed) throw new Error(postNameError(name));
    const covers = readdirSync(join(dir, d.name)).filter((f) => COVER_EXT.some((e) => f.toLowerCase() === `cover.${e}`));
    if (covers.length > 1) throw new Error(`posts/${name}: more than one cover (${covers.join(', ')}). Keep only one.`);
    posts.push({ name, path, cover: covers[0] ? join(dir, d.name, covers[0]) : null, ...parsed });
  }
  const seen = new Map();
  for (const p of posts) {
    if (seen.has(p.number)) {
      throw new Error(`posts: number ${p.number} is used twice → ${seen.get(p.number)}, ${p.name}. Change one of them.`);
    }
    seen.set(p.number, p.name);
  }
  return posts.sort((a, b) => a.number - b.number);
}
