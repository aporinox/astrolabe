// Creates the key of a protected post and prints its share link.
//
//   npm run share -- 7                    post 7: adds a random key if there is none, prints the share link
//   npm run share -- 7 --key "our secret" uses your own key (a weak one only warns)
//   npm run share -- 7 --new              makes a new key (the old link and key stop working from the next deploy)
//   npm run share -- --list               all protected posts with their share links
//
// The post needs visibility: protected in its front matter first. The key is stored in its key: line.
// Browsers never send the part after # in the link (the key) to the server.
import { readFileSync, writeFileSync } from 'node:fs';
import matter from 'gray-matter';
import { listPostFiles } from '../src/post-files.mjs';
import { randomKey } from '../src/protected-crypto.mjs';
import { isProtected, listProtectedPosts, shareLink, siteUrl, weakKeyWarning } from '../src/protected-node.mjs';

const args = process.argv.slice(2);
const fail = (msg) => {
  console.error(msg);
  process.exit(1);
};
const site = siteUrl();

if (args.includes('--list')) {
  const posts = listProtectedPosts();
  if (!posts.length) console.log('No protected posts.');
  for (const p of posts) {
    console.log(`${p.number}. ${p.data.title}`);
    console.log(p.data.key ? `   ${shareLink(site, p.number, String(p.data.key))}` : '   (no key: npm run share -- ' + p.number + ')');
  }
  process.exit(0);
}

const number = Number(args.find((a) => /^\d+$/.test(a)));
if (!number) fail('Give a post number, e.g. npm run share -- 7   (list: npm run share -- --list)');
const keyAt = args.indexOf('--key');
const chosen = keyAt >= 0 ? args[keyAt + 1] : undefined;
if (keyAt >= 0 && !chosen) fail('Give the key after --key, e.g. npm run share -- 7 --key "our secret"');
if (chosen && /[\r\n]/.test(chosen)) fail('A key cannot contain line breaks.');

const post = listPostFiles().find((p) => p.number === number);
if (!post) fail(`There is no post ${number}.`);
const text = readFileSync(post.path, 'utf8');
const { data } = matter(text);
if (!isProtected(data)) fail(`posts/${post.name}: add visibility: protected to the front matter first.`);

const current = data.key === undefined ? '' : String(data.key);
const key = chosen ?? (current && !args.includes('--new') ? current : randomKey());

if (key !== current) {
  // Replace the key: line in the front matter, or add it after the visibility: line. Everything else (memos too) stays
  const eol = text.includes('\r\n') ? '\r\n' : '\n';
  const m = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text);
  if (!m) fail(`posts/${post.name}: could not find the front matter (between ---).`);
  const line = `key: '${key.replace(/'/g, "''")}'`;
  const lines = m[1].split(/\r?\n/);
  const at = lines.findIndex((l) => /^key\s*:/.test(l));
  if (at >= 0) lines[at] = line;
  else lines.splice(lines.findIndex((l) => /^visibility\s*:/.test(l)) + 1, 0, line);
  const start = text.indexOf(m[1]);
  writeFileSync(post.path, text.slice(0, start) + lines.join(eol) + text.slice(start + m[1].length));
  console.log(current ? 'Changed the key. After the next deploy the old link and key no longer open the post.' : 'Added a key.');
}

if (chosen) {
  const warning = weakKeyWarning(key);
  if (warning) console.warn(`Warning: ${warning}`);
}
console.log(`${number}. ${data.title}`);
console.log(`Share link: ${shareLink(site, number, key)}`);
console.log('Key alone (to share separately): ' + key);
console.log('The link works after the next deploy.');
