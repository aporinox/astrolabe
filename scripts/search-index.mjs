// Builds the search index (dist/pagefind/) after the build (last step of npm run build, after protected posts are
// encrypted).
//
// Only post pages (dist/posts/<number>/index.html) are indexed; the post list (posts/index.html) and other screens
// and pages are not. Why not the pagefind command (pagefind --site dist): with no posts there is no page with
// data-pagefind-body, and Pagefind would index the whole site (CV, About, ...).
//
// Pagefind gets a changed copy of each page; the files in dist/ stay as they are. In the copy, the body's
// - headings, table cells and list items end in excerptSeparator (pages/search/page.yml), because Pagefind joins blocks
//   with a period unless a block already ends in punctuation ("Tables. Feature. Where it is set.")
// - images are only their alt text (the cover is left out). Pagefind would also search the address of the first image,
//   so "webp" would find every post with one
// - end holds a word nobody types, because Pagefind silently drops a page with no words to index, and a locked post
//   without a description has none (its title and tags are metadata)
// - headings are also put together as metadata, so the search screen can count a word in a heading above one in the
//   text (src/pages/search.astro); by Pagefind's own heading weight a long post falls below a short one without it
//
// With no posts: Pagefind cannot build an empty index (the command fails, a record with no words is dropped), and the
// search screen stops with an error when there is no index. So one placeholder record is added in the search
// screen's language. Its only word is that same word, so the search box shows as usual and
// every search finds nothing.
// (Leaving it out with a Pagefind filter is not used, because the filter would show in the search screen's filter list)
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import * as pagefind from 'pagefind';
import { parse } from 'yaml';
import { content } from '../src/content-dir.mjs';
import { PLACEHOLDER_WORD } from '../src/search-placeholder.mjs';

const DIST = 'dist';
const { excerptSeparator: SEP } = parse(readFileSync(content('pages/search/page.yml'), 'utf8')); // checked by the build

const check = (step, errors) => {
  if (errors.length) {
    console.error(`Search index (${step}): ${errors.join('\n')}`);
    process.exit(1);
  }
};

// Whether text ends in punctuation (or is empty), so that no separator is needed. A character written as an entity
// (&gt;) does not count as ending in its semicolon
const ended = (text) => /(^|[.,:;!?…。！？])$/.test(text.trim().replace(/&#?\w+;$/, 'x')) || text.trim().endsWith(SEP);

// A whole tag; an attribute value may hold a > (alt="a > b")
const TAG = /<(?:[^>"]|"[^"]*")*>/g;

// Ends the headings, table cells and list items of a body in the separator
function separateBlocks(html) {
  if (!SEP) return html;
  let out = '';
  let last = 0;
  for (const m of html.matchAll(/<\/(?:h[1-6]|th|td|li|dt|dd)>/g)) {
    out += html.slice(last, m.index);
    last = m.index;
    // Before the closing tags at the end (<li><p>text</p></li>), so the paragraph inside does not get a period
    // (only the last part of the text is looked at, so a long post stays quick)
    const tail = out.slice(-5000);
    const closing = tail.match(/(?:\s*<\/[a-z][^>]*>)*\s*$/)[0];
    const text = tail.slice(0, tail.length - closing.length);
    // What was last shown: an image's indexed alt text, or else the text without tags
    const image = text.endsWith('>') ? text.match(TAG)?.at(-1) : undefined;
    const alt = image?.match(/^<img data-search-alt="([^"]*)"/)?.[1];
    if (!ended(alt ?? text.replace(TAG, ''))) out = `${out.slice(0, out.length - closing.length)} ${SEP}${closing}`;
  }
  return out + html.slice(last);
}

// Leaves only the alt text of images, indexed and ending in the separator
const indexAlt = (html) =>
  html.replace(TAG, (tag) => {
    if (!tag.startsWith('<img ')) return tag;
    const alt = tag.match(/\salt="([^"]+)"/)?.[1];
    if (!alt) return '';
    const text = SEP && !ended(alt) ? `${alt} ${SEP}` : alt;
    return `<img data-search-alt="${text}" data-pagefind-index-attrs="data-search-alt">`;
  });

// The headings of a body as hidden metadata
function headingsMeta(html) {
  const headings = [...html.matchAll(/<h([1-6])\b[^>]*>(.*?)<\/h\1>/gs)].map((m) => m[2].replace(TAG, '').trim()).filter(Boolean);
  return headings.length ? `<span hidden data-pagefind-meta="headings" data-pagefind-ignore="index">${headings.join(' ')}</span>` : '';
}

// The copy of a post page for Pagefind. A locked post has no body (.prose) left to change
function searchCopy(html) {
  const end = html.lastIndexOf('</article>');
  const start = html.indexOf('<div class="prose"');
  const body = start < 0 ? end : start;
  return `${indexAlt(html.slice(0, body))}${separateBlocks(indexAlt(html.slice(body, end)))}${headingsMeta(html.slice(body, end))}<p>${PLACEHOLDER_WORD}</p>${html.slice(end)}`;
}

const { index, errors } = await pagefind.createIndex({});
check('setup', errors);

const posts = readdirSync(`${DIST}/posts`).filter((name) => existsSync(`${DIST}/posts/${name}/index.html`));
for (const name of posts) {
  const html = readFileSync(`${DIST}/posts/${name}/index.html`, 'utf8');
  const added = await index.addHTMLFile({ url: `/posts/${name}/`, content: searchCopy(html) });
  check(`reading post ${name}`, added.errors);
}

if (posts.length === 0) {
  const lang = readFileSync(`${DIST}/search/index.html`, 'utf8').match(/<html[^>]*\blang="([^"]+)"/)?.[1];
  if (!lang) {
    console.error('Search index: no <html lang> found in dist/search/index.html');
    process.exit(1);
  }
  const placeholder = await index.addCustomRecord({
    url: '/search/',
    content: PLACEHOLDER_WORD,
    language: lang,
  });
  check('placeholder record', placeholder.errors);
}

// Every post must be in the index; Pagefind drops pages without a word and says nothing
const { files, errors: fileErrors } = await index.getFiles();
check('counting posts', fileErrors);
const indexed = files.filter((f) => /^fragment[\\/]/.test(f.path)).length;
if (indexed !== Math.max(posts.length, 1)) check('counting posts', [`${posts.length} post(s), but ${indexed} in the index`]);

const written = await index.writeFiles({ outputPath: `${DIST}/pagefind` });
check('writing', written.errors);

await pagefind.close();
console.log(`Search index: ${posts.length} post(s)${posts.length ? '' : ' (placeholder record only; every search finds nothing)'}`);
