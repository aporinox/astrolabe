// Usage: npm run new -- "Post title"
// Creates posts/<number>-<title>/index.md. The number is the highest existing one + 1 (drafts included).
// e.g. 003-building-this-site/index.md → site address /posts/3/, velog address /@<id>/building-this-site
// Put images in the same folder and write ![alt](./photo.png).
// The tags start with the first language tag in langTags of pages/posts/post.yml; change it for another language.
// The category starts as the first one in categories of pages/posts/post.yml that has no subcategories (posts go only in
// the last level); change it to the post's category. The ones to pick from are written above both as YAML comments, so
// writing a post needs no look into the settings; comments never reach the site or velog.
import { writeFileSync, mkdirSync, readFileSync } from 'node:fs';
import { parse } from 'yaml';
import { POSTS_DIR, listPostFiles, toUrlSlug } from '../src/post-files.mjs';
import { content, shown } from '../src/content-dir.mjs';

// The language tags, and the categories a post can use: the last level of every branch, in order. The first of each is
// the default
const settings = parse(readFileSync(content('pages/posts/post.yml'), 'utf8')) ?? {};
const langTags = Object.keys(settings.langTags ?? {});
if (!langTags.length) {
  console.error('pages/posts/post.yml has no langTags. Add at least one post language tag.');
  process.exit(1);
}
const leaves = (list, parent = '') =>
  (list ?? []).flatMap((c) => (c.children?.length ? leaves(c.children, `${parent}${c.key}/`) : [`${parent}${c.key}`]));
const categories = leaves(settings.categories);
if (!categories.length) {
  console.error('pages/posts/post.yml has no categories. Add at least one category.');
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
  `---
title: '${title.replace(/'/g, "''")}'
description: ''
pubDate: ${today}
# Categories (pick one): ${categories.join(', ')}
category: ${categories[0]}
# Language tags (exactly one): ${langTags.join(', ')}
tags: ['${langTags[0]}']
draft: true
---

`,
);
console.log(`Created: ${shown(file)}`);
console.log(`  Site address: /posts/${number}/   velog address: /@<id>/${memo || number}`);
console.log('  Set draft: false when it is ready. After syncing to velog, do not change the memo part of the folder name.');
