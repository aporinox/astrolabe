import { getCollection, type CollectionEntry } from 'astro:content';
import { site } from './site';
import { listPostFiles } from './post-files.mjs';
import { categoryPaths, postSettings } from './post-settings';

// Newest first (on the same date, the higher number first)
export async function getPosts() {
  listPostFiles(); // checks the naming rules and duplicate numbers (throws here)
  const posts = await getCollection('posts', ({ data }) => import.meta.env.DEV || !data.draft);
  // Language tag check: every post has exactly one of the langTags in pages/posts/post.yml
  const { langTags } = postSettings;
  const names = Object.keys(langTags);
  const bad = posts.filter((p) => p.data.tags.filter((t) => names.includes(t)).length !== 1);
  if (bad.length) {
    const list = bad.map((p) => `  - /posts/${p.id}/ (${p.data.title}) tags: [${p.data.tags.join(', ')}]`).join('\n');
    throw new Error(`These posts have no language tag (${names.join(' / ')}) or more than one. Put exactly one in tags:\n${list}`);
  }
  // Category check: every post's category is a path in categories of pages/posts/post.yml with no subcategories
  // (posts go only in the last level; a category with subcategories shows their posts)
  const known = await getCategories();
  const leaves = await getLeafCategories();
  const lost = posts.filter((p) => !leaves.has(p.data.category));
  if (lost.length) {
    const list = lost
      .map((p) => `  - /posts/${p.id}/ (${p.data.title}) category: ${p.data.category}${known.has(p.data.category) ? ' (has subcategories)' : ''}`)
      .join('\n');
    throw new Error(`These posts need a category from categories of pages/posts/post.yml that has no subcategories:\n${list}\nCategories posts can use: ${[...leaves].join(', ')}`);
  }
  warnTagsRepeatingCategory(posts, known);
  warnSimilarTags(posts);
  return posts.sort((a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf() || Number(b.id) - Number(a.id));
}

// Category path → the names along it (security/ctf → ['Security', 'CTF']), in tree order
export async function getCategories() {
  const { categories } = postSettings;
  return new Map(categoryPaths(categories).map((c) => [c.path, c.names]));
}

// The levels of a category path, each a link to that category on /posts/
export async function categoryLinks(path: string) {
  const names = (await getCategories()).get(path) ?? [];
  return names.map((name, i) => ({ name, href: categoryUrl(path.split('/').slice(0, i + 1).join('/')) }));
}

// Category paths a post can use: the ones with no subcategories, in tree order
export async function getLeafCategories() {
  const { categories } = postSettings;
  return new Set(categoryPaths(categories).filter((c) => c.leaf).map((c) => c.path));
}

// Tags that differ only in case, spaces, - or _ (ctf / CTF, machine-learning / machine_learning) are two tags on the
// site but one on velog, which rewrites them to the spelling it already has. Only a warning, printed once per build
let warnedSimilar = false;
function warnSimilarTags(posts: CollectionEntry<'posts'>[]) {
  if (warnedSimilar) return;
  warnedSimilar = true;
  const key = (t: string) => t.toLowerCase().replace(/[\s_-]+/g, '');
  const byKey = new Map<string, Map<string, string[]>>(); // key → spelling → post numbers
  for (const p of posts) {
    for (const t of p.data.tags) {
      const spellings = byKey.get(key(t)) ?? new Map<string, string[]>();
      spellings.set(t, [...(spellings.get(t) ?? []), p.id]);
      byKey.set(key(t), spellings);
    }
  }
  for (const spellings of byKey.values()) {
    if (spellings.size < 2) continue;
    const list = [...spellings].map(([t, ids]) => `${t} (posts ${[...ids].sort((a, b) => Number(a) - Number(b)).join(', ')})`).join(' and ');
    console.warn(`[tags] ${list} look like the same tag. Pick one spelling; velog would merge them.`);
  }
}

// A tag that only repeats the post's category (security/ctf + tag ctf) adds nothing: tags are for what cuts across
// categories. Only a warning, printed once per build. Compared like velog tags (case, spaces, - and _ ignored)
let warned = false;
function warnTagsRepeatingCategory(posts: CollectionEntry<'posts'>[], known: Map<string, string[]>) {
  if (warned) return;
  warned = true;
  const key = (t: string) => t.toLowerCase().replace(/[\s_-]+/g, '');
  for (const p of posts) {
    const words = new Set([...p.data.category.split('/'), ...(known.get(p.data.category) ?? [])].map(key));
    const same = p.data.tags.filter((t) => words.has(key(t)));
    if (same.length) console.warn(`[categories] /posts/${p.id}/: tag ${same.join(', ')} repeats its category ${p.data.category}. Tags are for what cuts across categories.`);
  }
}

// The /posts/ list filtered by a tag (tag links on every screen)
export const tagUrl = (tag: string) => `/posts/?tag=${encodeURIComponent(tag)}`;
// Category keys are [a-z0-9-] only, so the path needs no encoding
export const categoryUrl = (path: string) => `/posts/?category=${path}`;

export const postUrl = (id: string) => `/posts/${id}/`;

// cover.png (jpg, jpeg, webp) in each post folder. Keep the extensions in step with COVER_EXT in src/post-files.mjs
// (@content = the content folder, src/content-dir.mjs)
const covers = import.meta.glob<{ default: ImageMetadata }>('@content/posts/*/cover.{png,jpg,jpeg,webp,PNG,JPG,JPEG,WEBP}', { eager: true });

// A post's thumbnail: ogImage if set, else the cover image in its folder, else undefined
export function coverOf(post: CollectionEntry<'posts'>): ImageMetadata | string | undefined {
  if (post.data.ogImage) return post.data.ogImage;
  // Matched by post folder name (e.g. 001-memo), which is unique per post
  const folder = post.filePath?.replace(/\\/g, '/').split('/').at(-2);
  return Object.entries(covers).find(([path]) => path.includes(`/posts/${folder}/cover.`))?.[1].default;
}

// A post's language code, from its tag that is in langTags of pages/posts/post.yml (lang-korean → ko-KR)
export const langOf = (langTags: Record<string, string>, tags: string[]) =>
  langTags[tags.find((t) => t in langTags) ?? ''] ?? '';

// Dates follow locale in common/site.yml (en-US → December 5, 2026, ko-KR → 2026년 12월 5일)
export function formatDate(date: Date) {
  return date.toLocaleDateString(site.locale, { year: 'numeric', month: 'long', day: 'numeric' });
}
