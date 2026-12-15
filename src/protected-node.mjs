// Node helpers for protected posts (visibility: protected), shared by the post-build encryption
// (scripts/protect.mjs), key creation (scripts/share.mjs) and the velog sync (scripts/velog.mjs).
// The encryption itself is in src/protected-crypto.mjs (the same code as in the browser).
import { readFileSync, existsSync } from 'node:fs';
import { dirname, resolve, extname } from 'node:path';
import matter from 'gray-matter';
import { parse } from 'yaml';
import { ZxcvbnFactory } from '@zxcvbn-ts/core';
import * as zxcvbnCommon from '@zxcvbn-ts/language-common';
import * as zxcvbnEn from '@zxcvbn-ts/language-en';
import { listPostFiles } from './post-files.mjs';
import { content } from './content-dir.mjs';
import { normalizeSite } from './protected-crypto.mjs';

export const isProtected = (data) => data.visibility === 'protected';

// The site address from common/site.yml (no trailing /). Keys and image addresses depend on it.
export const siteUrl = () => normalizeSite(parse(readFileSync(content('common/site.yml'), 'utf8')).url);

// Share link: the part after # is never sent to the server
export const shareLink = (site, number, key) => `${normalizeSite(site)}/posts/${number}/#k=${encodeURIComponent(key)}`;

// Protected posts that get deployed (not drafts)
export function listProtectedPosts() {
  return listPostFiles()
    .map((p) => ({ ...p, ...matter(readFileSync(p.path, 'utf8')) }))
    .filter((p) => !p.data.draft && isProtected(p.data));
}

// Images in the body relative to the post folder (./photo.png, ../../images/shared.png), found by the same rule as
// the velog sync. Returns [{ ref: path as written in the body, file: actual file path }] (missing files left out)
const isRelative = (p) => !/^([a-z]+:|\/|#)/i.test(p);
export function bodyImages(postPath, markdown) {
  const out = [];
  for (const m of markdown.matchAll(/!\[[^\]]*\]\(\s*([^)\s]+)/g)) {
    const ref = m[1];
    if (!isRelative(ref)) continue;
    const file = resolve(dirname(postPath), decodeURI(ref));
    if (existsSync(file) && !out.some((o) => o.ref === ref)) out.push({ ref, file });
  }
  return out;
}

// Extension of a protected source image uploaded for velog (so the build and the velog sync make the same name)
export const imageExt = (file) => extname(file).slice(1).toLowerCase();

// ── Strength of a self-chosen key ──
// zxcvbn estimates how many guesses it takes, considering common passwords, words, dates, keyboard patterns etc.
let zxcvbn;
// With 600,000 PBKDF2 iterations, one GPU is assumed to try about 10,000 keys per second (a rough figure)
const GUESSES_PER_SECOND = 1e4;
// Warn below this many guesses (about 30 years on one GPU)
const WEAK_BELOW = 1e13;

function duration(seconds) {
  const units = [
    [365 * 24 * 3600, 'year'],
    [24 * 3600, 'day'],
    [3600, 'hour'],
    [60, 'minute'],
  ];
  for (const [s, name] of units) {
    if (seconds < s) continue;
    const n = Math.round(seconds / s);
    return `about ${n.toLocaleString('en-US')} ${name}${n === 1 ? '' : 's'}`;
  }
  return 'under a minute';
}

// A warning sentence when the key is weak, null when it is strong enough
export function weakKeyWarning(key) {
  zxcvbn ??= new ZxcvbnFactory({ graphs: zxcvbnCommon.adjacencyGraphs, dictionary: { ...zxcvbnCommon.dictionary, ...zxcvbnEn.dictionary } });
  const { guesses } = zxcvbn.check(key);
  if (guesses >= WEAK_BELOW) return null;
  return `the key is weak. Someone with the encrypted page could crack it on one GPU in ${duration(guesses / GUESSES_PER_SECOND)} (estimate).`;
}
