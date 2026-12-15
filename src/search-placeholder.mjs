// A word nobody types (Gothic letters 𐌰𐌸𐍂𐍉, U+10330 etc., written as escapes). scripts/search-index.mjs puts it in the
// search index, because Pagefind silently drops a page with no words; the search screen (src/pages/search.astro)
// takes it out of what it shows.
export const PLACEHOLDER_WORD = '\u{10330}\u{10338}\u{10342}\u{10349}';
