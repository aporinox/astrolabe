// One-way sync from the site (the original) to velog.
//
// - Syncs every post in posts/<number>-<memo>/index.md that is not a draft and not velog: false.
// - Images in the post folder (./photo.png) are replaced with the real image addresses found on the deployed page,
//   so run this after the site is deployed.
// - Protected posts (visibility: protected) are always synced as private. Their body images cannot be found on the
//   deployed page (it is encrypted), so their addresses are computed from the key (scripts/protect.mjs uploads the
//   sources under the same names).
// - The velog address (url_slug) is the memo part of the folder name (or velogSlug in front matter).
//   If a post with that address exists it is edited (editPost), otherwise written (writePost).
//   So changing the memo after syncing creates a new velog post; to rename, put the old address in velogSlug.
// - Posts whose title, body, tags and description already match are skipped.
// - Adds a link to the original at the end, and turns image and link paths starting with / into absolute addresses.
// - Edits made directly on velog are overwritten at the next sync (the content folder is always the original).
//
// velog has no official writing API, so this calls the GraphQL its web editor uses (unofficial).
//
// The velog ID, the closing line and the site address come from common/settings/velog.yml ('' address = url in common/site.yml).
//
// Environment variables
//   VELOG_ACCESS_TOKEN   velog.io cookie access_token  (optional)
//   VELOG_REFRESH_TOKEN  velog.io cookie refresh_token (required)
//   VELOG_GRAPHQL        endpoint (default: v3, then v2 if that fails)
//   ASTROLABE_SITE       overrides the site address (for testing)
//
// Usage: npm run velog -- [--dry-run] [post number ...]

import { readFileSync } from 'node:fs';
import { basename, extname, posix } from 'node:path';
import matter from 'gray-matter';
import { parse } from 'yaml';
import { listPostFiles, toUrlSlug } from '../src/post-files.mjs';
import { content } from '../src/content-dir.mjs';
import { deriveKeys, imageName } from '../src/protected-crypto.mjs';
import { bodyImages, imageExt, isProtected, siteUrl } from '../src/protected-node.mjs';

const site = parse(readFileSync(content('common/site.yml'), 'utf8')) ?? {};
const velog = parse(readFileSync(content('common/settings/velog.yml'), 'utf8')) ?? {};
const SITE = (process.env.ASTROLABE_SITE || velog.url || site.url).replace(/\/$/, '');
const USERNAME = velog.username;
const FOOTER = velog.footer ?? '';
if (!USERNAME) {
  console.error('common/settings/velog.yml in the content folder has no username.');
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
  console.log('VELOG_REFRESH_TOKEN is not set; skipping the velog sync.');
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
      // When access_token has expired, the server issues a new one from refresh_token via Set-Cookie.
      for (const c of res.headers.getSetCookie?.() ?? []) {
        const m = c.match(/^(access_token|refresh_token)=([^;]+)/);
        if (m && m[1] === 'access_token') accessToken = m[2];
        if (m && m[1] === 'refresh_token') refreshToken = m[2];
      }
      if (!res.ok) throw new Error(`${url} → HTTP ${res.status}`);
      const json = await res.json();
      if (json.errors?.length) {
        const msg = json.errors.map((e) => e.message).join('; ');
        // If data came back too (partial failure), only warn and go on
        if (json.data && Object.values(json.data).some(Boolean)) console.warn(`  Warning: ${msg}`);
        else throw new Error(msg);
      }
      endpoint = url;
      return json.data;
    } catch (e) {
      lastErr = e;
      if (endpoint) break; // a failure on the endpoint already chosen is reported as is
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

// HTML of a deployed post page (fetched once per post)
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

// <img> addresses on a deployed post page (Astro renames images to /_astro/photo.<hash>.webp)
async function liveImages(origin) {
  const html = await livePage(origin);
  return [...html.matchAll(/<img[^>]*\ssrc="([^"]+)"/g)].map((m) => new URL(m[1], origin).href);
}

// velog thumbnail: velogThumbnail if set; otherwise, if the post has a thumbnail (a cover image in its folder or
// ogImage), the deployed post's preview image (og:image)
async function thumbnailOf(number, slug, data, hasCover) {
  if (data.velogThumbnail) return data.velogThumbnail;
  if (!data.ogImage && !hasCover) return null;
  const html = await livePage(`${SITE}/posts/${number}/`);
  const hit = html.match(/<meta property="og:image" content="([^"]+)"/);
  if (!hit) console.warn(`  Warning: ${slug}: preview image not found on the deployed page (syncing without a velog thumbnail)`);
  return hit ? hit[1] : null;
}

const isRelative = (p) => !/^([a-z]+:|\/|#)/i.test(p);

// Body images of protected posts: names made from the key and the source bytes (same rule as the site build).
// The salt for the key comes from the address in common/site.yml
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
  // ](./photo.png) → the deployed image address: the image whose file name (before the extension) matches
  const resolveImage = (p) => {
    if (locked) {
      const hit = locked.get(p);
      if (!hit) console.warn(`  Warning: ${slug}: image ${p} not found in the post folder (it may break on velog)`);
      return hit ?? p;
    }
    const stem = basename(posix.normalize(p), extname(p));
    const hit = imgs.find((src) => basename(new URL(src).pathname).startsWith(`${stem}.`));
    if (!hit) console.warn(`  Warning: ${slug}: image ${p} not found on the deployed page (it may break on velog)`);
    return hit ?? p;
  };
  const body = content
    .replace(/<!--[\s\S]*?-->\n?/g, '') // memos (HTML comments) never go to velog
    .replace(/(!\[[^\]]*\]\()([^)\s]+)/g, (m, pre, p) => (isRelative(p) ? `${pre}${resolveImage(p)}` : m))
    .replace(/\]\((\/[^)\s]*)/g, (_, p) => `](${SITE}${p}`) // ](/about/) → absolute address
    .replace(/src="(\/[^"]*)"/g, (_, p) => `src="${SITE}${p}"`)
    .trim();
  const footer = FOOTER.replace(/\{url\}/g, origin).trim();
  return footer ? `${body}\n\n---\n\n${footer}\n` : `${body}\n`;
}

const EMPTY_DESCRIPTION = '\u200B'; // zero-width space (an invisible character)

// velog shares tags across the whole site and stores an existing tag's spelling (ctf → CTF and so on),
// so tags that differ only in case, spaces, - or _ count as the same.
const tagKey = (t) => t.toLowerCase().replace(/[\s_-]+/g, '');
function sameTags(a = [], b = []) {
  return a.map(tagKey).sort().join('\u0000') === b.map(tagKey).sort().join('\u0000');
}

// Post list (naming rules and duplicate numbers are checked in src/post-files.mjs)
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
    console.error(`✗ ${number}: nothing usable for a velog address ('${raw}'). Set velogSlug.`);
    continue;
  }
  if (slug !== raw) console.warn(`  Warning: ${number}: velog address '${raw}' has characters velog does not allow; syncing as '${slug}'`);
  if (usedSlugs.has(slug)) {
    failed++;
    console.error(`✗ ${number}: velog address '${slug}' is also used by post ${usedSlugs.get(slug)}. Change the memo or velogSlug.`);
    continue;
  }
  usedSlugs.set(slug, number);
  if (extname(file) === '.mdx') {
    console.log(`- ${slug}: skipped, MDX posts can break on velog (better to set velog: false)`);
    continue;
  }

  const post = {
    title: data.title,
    body: await toVelogBody(number, slug, content, file, data),
    tags: data.tags ?? [],
    is_markdown: true,
    is_temp: false,
    // Protected posts are private on velog (so the owner can still read them there without the key)
    is_private: data.velog === 'private' || isProtected(data),
    url_slug: slug,
    thumbnail: await thumbnailOf(number, slug, data, Boolean(cover)),
    // velog fills an empty description with the start of the body.
    // To keep it empty like on the site, send one invisible character (zero-width space U+200B)
    meta: { short_description: data.description || EMPTY_DESCRIPTION },
    series_id: null,
  };

  try {
    const existing = DRY && !refreshToken ? null : (await gql(Q_POST, { username: USERNAME, url_slug: slug })).post;
    // Fields that differ from the velog post (skipped when there are none)
    const diff = existing
      ? [
          existing.title !== post.title && 'title',
          existing.body?.trim() !== post.body.trim() && 'body',
          !sameTags(existing.tags, post.tags) && `tags (velog: ${(existing.tags ?? []).join(', ')})`,
          (existing.short_description ?? '') !== post.meta.short_description && 'description',
          Boolean(existing.is_private) !== post.is_private && 'visibility',
          (existing.thumbnail ?? null) !== post.thumbnail && 'thumbnail',
        ].filter(Boolean)
      : [];
    if (existing && !diff.length) {
      console.log(`= ${slug}: unchanged`);
      continue;
    }
    const why = diff.length ? ` [changed: ${diff.join(', ')}]` : '';
    const action = existing ? 'update' : 'new post';
    if (DRY) {
      console.log(`~ ${slug}: ${action}${post.is_private ? ' (private)' : ''}${why} (dry-run)${post.thumbnail ? `
    thumbnail: ${post.thumbnail}` : ''}`);
      continue;
    }
    if (existing) await gql(M_EDIT, { id: existing.id, ...post });
    else await gql(M_WRITE, post);
    changed++;
    console.log(`✓ ${slug}: ${action}${post.is_private ? ' (private)' : ''}${why} → https://velog.io/@${USERNAME}/${slug}`);
  } catch (e) {
    failed++;
    console.error(`✗ ${slug}: ${e.message}`);
  }
}

console.log(`\nDone: ${changed} synced, ${failed} failed${endpoint ? ` (endpoint ${endpoint})` : ''}`);
if (failed) {
  console.error(
    'The login cookie may have expired. Sign in to velog.io again and put the new refresh_token value in the GitHub secret VELOG_REFRESH_TOKEN.',
  );
  process.exit(1);
}
