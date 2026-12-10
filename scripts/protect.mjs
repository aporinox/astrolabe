// After the build, encrypts the table of contents and body of protected posts (visibility: protected).
// Part of npm run build, before the Pagefind index.
//
// 1. Takes what is between <protected-start> and <protected-end> (TOC + body) out of dist/posts/<number>/index.html
// 2. Moves the images in it to unguessable names made from the key and the image (/_astro/<32 chars>.<ext>),
//    and deletes the original files unless another public page uses them
// 3. Copies the source images of the body (./photo.png) under names made the same way (the velog sync uses them)
// 4. Encrypts the HTML with AES-GCM and puts it back as <script id="protected-data">
//    (decrypted by src/components/ProtectedLock.astro)
// 5. Removes protected posts from the sitemap (they are noindex)
// 6. Leak check: no body text, source image or lock marker of a protected post may remain anywhere in dist.
//    Otherwise the build fails
//
// The public build log shows this output, so it never prints image addresses or body text.
import { readFileSync, writeFileSync, readdirSync, unlinkSync, existsSync } from 'node:fs';
import { join, extname, basename, relative } from 'node:path';
import { deriveKeys, encryptText, imageName } from '../src/protected-crypto.mjs';
import { bodyImages, imageExt, listProtectedPosts, siteUrl, weakKeyWarning } from '../src/protected-node.mjs';

const DIST = 'dist';
const START = '<protected-start></protected-start>';
const END = '<protected-end></protected-end>';
// Image addresses looked for inside the locked part (src, srcset)
const IMAGE_URL = /\/_astro\/[^"'\s,()<>]+\.(?:png|jpe?g|webp|avif|gif|svg)/gi;
// Text files whose content is checked
const TEXT_EXT = new Set(['.html', '.xml', '.json', '.js', '.mjs', '.css', '.txt', '.webmanifest']);

const fail = (msg) => {
  console.error(`Protected posts: ${msg}`);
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

const movedFrom = new Set(); // original addresses of images moved out of the locked part
const secrets = []; // for the leak check: { number, html }
const sources = []; // for the leak check: bytes of the source images of protected bodies
let images = 0;

for (const post of posts) {
  const n = post.number;
  const file = join(DIST, 'posts', String(n), 'index.html');
  if (!existsSync(file)) fail(`the page of post ${n} (${file}) is missing.`);
  let html = readFileSync(file, 'utf8');
  const i = html.indexOf(START);
  const j = html.indexOf(END);
  if (i < 0 || j < i) fail(`could not find the lock markers in post ${n} (src/layouts/PostLayout.astro).`);
  let secret = html.slice(i + START.length, j);

  const key = String(post.data.key ?? '');
  if (!key) fail(`post ${n} has no key. Run npm run share -- ${n}.`);
  const warning = weakKeyWarning(key);
  if (warning) console.warn(`Warning: post ${n}: ${warning}`);
  const keys = await deriveKeys(key, site, n);

  // Images shown on the site (webp and others made by the build): move them to unguessable names
  for (const url of new Set(secret.match(IMAGE_URL) ?? [])) {
    const bytes = readFileSync(join(DIST, url));
    const name = `${await imageName(keys.image, bytes)}${extname(url).toLowerCase()}`;
    writeFileSync(join(DIST, '_astro', name), bytes);
    secret = secret.split(url).join(`/_astro/${name}`);
    movedFrom.add(url);
    images++;
  }
  // Source images for velog: the velog sync computes the same addresses (scripts/velog.mjs)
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

// ── Delete the original files of moved images ──
// Other sizes of the same source (cover.<hash>_<other hash>.webp) too. Files used by a public page stay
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

// ── Remove protected posts from the sitemap ──
for (const f of files.filter((f) => /sitemap-\d+\.xml$/.test(f) && existsSync(f))) {
  let xml = readFileSync(f, 'utf8');
  for (const { number } of secrets) {
    const loc = `${site}/posts/${number}/`.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    xml = xml.replace(new RegExp(`<url><loc>${loc}</loc>.*?</url>`, 'g'), '');
  }
  writeFileSync(f, xml);
}

// ── Leak check ──
const problems = [];
const now = walk(DIST);
const nowText = now.filter((f) => TEXT_EXT.has(extname(f).toLowerCase())).map((f) => ({ f, t: readFileSync(f, 'utf8') }));
const squash = (s) => s.replace(/\s+/g, ' ');
const squashed = nowText.map(({ f, t }) => ({ f, t: squash(t) }));

for (const { f, t } of nowText) {
  if (t.includes('<protected-start') || t.includes('<protected-end')) problems.push(`a lock marker is left in ${web(f)}`);
}
for (const { number, html } of secrets) {
  // Runs of 40+ characters between tags (code blocks are split into small pieces by highlighting, so most drop out)
  const runs = squash(html.replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' '))
    .split(/<[^>]*>/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 40);
  const hits = new Set();
  for (const run of new Set(runs)) for (const { f, t } of squashed) if (t.includes(run)) hits.add(web(f));
  for (const h of hits) problems.push(`text from the body of protected post ${number} is in ${h}`);
}
for (const f of now) {
  if (TEXT_EXT.has(extname(f).toLowerCase())) continue;
  const bytes = readFileSync(f);
  if (!sources.some((s) => s.length === bytes.length && s.equals(bytes))) continue;
  const name = basename(f);
  // Fine if the name is unguessable (32 characters) or a public page uses the file
  if (/^[0-9a-f]{32}\.\w+$/.test(name) || usedPublicly(web(f))) continue;
  problems.push(`a source image of a protected post is left under its original name: ${web(f)}`);
}

if (problems.length) {
  console.error('Protected posts: leak check failed (do not deploy):');
  for (const p of problems) console.error(`  - ${p}`);
  console.error('If a public post repeats the same text (40+ characters) on purpose, reword one of the two slightly.');
  process.exit(1);
}
console.log(`Protected posts: ${secrets.length} encrypted, ${images} image(s) moved, ${removed} original file(s) deleted, leak check passed`);
