# Development

Working on the code: running the site, the scripts, and where things are in this repository. Writing posts and
pages is in [writing.md](writing.md), every setting file in [settings.md](settings.md), setup and publishing in
[publishing.md](publishing.md).

Requires Node.js 22.23.4 or later (the minimum for Astro). Run every command in the code folder (`astrolabe`).

## Content folder location

By default the code looks for the content in a sibling folder:

```
astrolabe/            the code (this repository)
astrolabe-content/    the content
```

To use another location, set the `ASTROLABE_CONTENT` environment variable to a path (absolute, or relative to the
code folder). The location is resolved once in [`src/content-dir.mjs`](../src/content-dir.mjs) and reaches the code
as the `@content` alias. The build fails if the folder is missing; it never falls back to the example. What goes
inside the folder is in [settings.md](settings.md#content-folder).

## Commands

```sh
npm install
npm run dev                      # http://localhost:4321 (drafts are visible, search does not work)
npm run build                    # Astro build, strip HTML comments, encrypt protected posts, build the search index
npm run preview                  # serve the build (search works here)
npm run check                    # type-check the code (the build does not check types)
npm run new -- "Post title"      # create the next numbered post folder as a draft, with the first language tag and last-level category
npm run share -- 7               # create a key for protected post 7 and print its share link (--key, --new, --list)
npm run og                       # regenerate the default og image from common/site.yml
npm run velog -- --dry-run       # show what the velog sync would change
```

All of them read the content folder (see [Content folder location](#content-folder-location)). After changing the
content schema (`src/content.config.ts`), restart `npm run dev`; it keeps stale data.

## Example content

[`example/`](../example/) is a made-up content folder, so the site runs without the private content repository:

```sh
npm run dev:example              # http://localhost:4321
npm run build:example            # build with the example content
npm run preview:example          # serve that build
npm run og:example               # og image from the example common/site.yml
```

These scripts set `ASTROLABE_CONTENT=example`. The plain `npm run dev` and `npm run build` never fall back to the
example: they fail if the content folder is missing, so a wrong path can never publish the example site.

When a schema gains, renames or drops a field, change `example/` in the same change and check that
`npm run build:example` passes.

### Testing with the example content

The example posts are also the test set: check a change with `npm run dev:example` at desktop and mobile width, in
light and dark. When a feature is added, add or change example posts and settings so it can be seen there. Each
example post says in a comment at the top of its front matter which case it covers. Protected posts are unlocked in
dev; check the lock screen with `npm run build:example` and `npm run preview:example`.

Only what needs a real deploy (link previews, the velog sync) is checked with a few throwaway posts in the real
content folder, deleted afterwards on the site and on velog.

## Code layout

```
src/content-dir.mjs       where the content folder is (ASTROLABE_CONTENT, the @content alias)
src/site.ts               loads and validates common/site.yml and common/settings/*.yml
src/post-settings.ts      loads and validates pages/posts/post.yml (shared by every post), category paths
src/page-config.ts        loads and validates pages (page.yml and the bodies next to it)
src/content.config.ts     content collections (posts, page bodies)
src/post-files.mjs        post folder naming rules, shared by the site and the scripts
src/utils.ts              post list, post addresses, covers, language tags, categories, dates
src/page-numbers.ts       page numbers under the post list and the search results
src/tag-rows.ts           folds long tag rows in post lists, keeping the picked or found tags visible
src/search-placeholder.mjs  the word that keeps posts without text in the search index
src/protected-crypto.mjs  protected posts: key derivation and encryption (the same code runs in the browser)
src/protected-node.mjs    protected posts: Node helpers for the build, share and velog scripts
src/layouts/              base, page and post layouts
src/components/           head, header, footer, post list and its items, table of contents, comments,
                          protected-post lock and mark
src/pages/                routes
src/styles/               the theme (global.css)
scripts/                  new post, og image, velog sync, comment stripping, protected posts (protect, share),
                          search index, example runner
workflows/                sources of the workflows that run in the other repositories, one folder per repository
docs/                     these guides
example/                  example content folder
```

Every setting is validated with [Zod](https://zod.dev) at build time (`src/site.ts`, `src/page-config.ts`,
`src/content.config.ts`). Code keeps no default text: a missing or wrong value fails the build with the file and the
field name.

## Build steps

`npm run build` runs, in order:

1. `astro build` into `dist/`
2. `scripts/strip-comments.mjs`: removes HTML comments (post memos) from the output
3. `scripts/protect.mjs`: encrypts the bodies of protected posts, moves their images, and fails the build if any body
   text or original image is left in the output (leak check)
4. `scripts/search-index.mjs`: builds the Pagefind index from post pages only, from a copy of each page with
   separators after headings, table cells and list items, with image alt text indexed and the headings as metadata
   (for the order of results)
