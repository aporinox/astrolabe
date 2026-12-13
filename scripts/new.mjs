// Usage: npm run new -- "Post title"
// Creates posts/<number>-<title>/index.md. The number is the highest existing one + 1 (drafts included).
// e.g. 003-building-this-site/index.md → site address /posts/3/, velog address /@<id>/building-this-site
// Put images in the same folder and write ![alt](./photo.png).
// The tags start with the first language tag in langTags of screens/posts.md; change it for another language.
// The category starts as the first one in categories of screens/posts.md that has no subcategories (posts go only in
// the last level); change it to the post's category.
import { writeFileSync, mkdirSync, readFileSync } from 'node:fs';
import { parse } from 'yaml';
import { POSTS_DIR, listPostFiles, toUrlSlug } from '../src/post-files.mjs';
import { content, shown } from '../src/content-dir.mjs';

// Default language tag and category: the first entry of langTags, and the first category in screens/posts.md
// followed down its first subcategories to the last level (tree → tree/example1)
const screen = parse(readFileSync(content('screens', 'posts.md'), 'utf8').match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1] ?? '') ?? {};
const langTag = Object.keys(screen.langTags ?? {})[0];
if (!langTag) {
  console.error('screens/posts.md has no langTags. Add at least one post language tag.');
  process.exit(1);
}
const firstLeaf = (list, parent = '') => {
  const c = list?.[0];
  if (!c?.key) return '';
  const path = parent ? `${parent}/${c.key}` : c.key;
  return c.children?.length ? firstLeaf(c.children, path) : path;
};
const category = firstLeaf(screen.categories);
if (!category) {
  console.error('screens/posts.md has no categories. Add at least one category.');
  process.exit(1);
}

const title = process.argv.slice(2).join(' ').trim();
if (!title) {
  console.error('Usage: npm run new -- "Post title"');
  process.exit(1);
}
const memo = toUrlSlug(title);
const posts = listPostFiles();
const number = Math.max(0, ...posts.map((p) => p.number)) + 1;
const name = `${String(number).padStart(3, '0')}${memo ? `-${memo}` : ''}`;
const file = `${POSTS_DIR}/${name}/index.md`;

mkdirSync(`${POSTS_DIR}/${name}`);
const today = new Date().toLocaleDateString('sv-SE'); // YYYY-MM-DD
writeFileSync(
  file,
  `---\ntitle: '${title.replace(/'/g, "''")}'\ndescription: ''\npubDate: ${today}\ncategory: ${category}\ntags: ['${langTag}']\ndraft: true\n---\n\n`,
);
console.log(`Created: ${shown(file)}`);
console.log(`  Site address: /posts/${number}/   velog address: /@<id>/${memo || number}`);
console.log('  Set draft: false when it is ready. After syncing to velog, do not change the memo part of the folder name.');
