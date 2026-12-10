// Builds the search index (dist/pagefind/) after the build (last step of npm run build, after protected posts are
// encrypted).
//
// Only post pages (dist/posts/<number>/index.html) are indexed; the post list (posts/index.html) and other screens
// and pages are not. Why not the pagefind command (pagefind --site dist): with no posts there is no page with
// data-pagefind-body, and Pagefind would index the whole site (CV, About, ...).
//
// With no posts: Pagefind cannot build an empty index (the command fails, a record with no words is dropped), and the
// search screen stops with an error when there is no index. So one placeholder record is added in the search
// screen's language. Its only word is in letters nobody types (Gothic script), so the search box shows as usual and
// every search finds nothing.
// (Leaving it out with a Pagefind filter is not used, because the filter would show in the search screen's filter list)
import { readFileSync } from 'node:fs';
import * as pagefind from 'pagefind';

// The placeholder word: Gothic 𐌰𐌸𐍂𐍉 (U+10330 etc.), written as escapes in code
const PLACEHOLDER_WORD = '\u{10330}\u{10338}\u{10342}\u{10349}';

const DIST = 'dist';
const POST_PAGES = 'posts/*/index.html';

const check = (step, errors) => {
  if (errors.length) {
    console.error(`Search index (${step}): ${errors.join('\n')}`);
    process.exit(1);
  }
};

const { index, errors } = await pagefind.createIndex({});
check('setup', errors);

const added = await index.addDirectory({ path: DIST, glob: POST_PAGES });
check('reading posts', added.errors);

if (added.page_count === 0) {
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

const written = await index.writeFiles({ outputPath: `${DIST}/pagefind` });
check('writing', written.errors);

await pagefind.close();
console.log(`Search index: ${added.page_count} post(s)${added.page_count ? '' : ' (placeholder record only; every search finds nothing)'}`);
