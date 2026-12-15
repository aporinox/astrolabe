# Development guidelines

Rules for working on Astrolabe. Re-read this file and the one imported below before every task, not from memory of
an earlier read (they change during sessions). Add new project rules here (keep each rule short, with the reason).
Anything personal or not meant to be public (working rules with the owner, plans, history, local setup) lives in the
private content repository: its `CLAUDE.md`, imported here, and `HISTORY.md` (background of past decisions, read when
needed). Each rule is kept in one of the two files, never both. These files hold only what the project keeps using;
notes that change all the time (where work stands, what is uncommitted) go in Claude's memory, not in a file to
commit.

`docs/` and the READMEs are written for people. Work from the two `CLAUDE.md` files, and open `docs/` when the work
needs it (how to run, build or deploy).

@../astrolabe-content/CLAUDE.md

## Code and content are separate repositories

- This repository (`aporinox/astrolabe`, public) holds only code. Posts, pages, settings and static files live in the
  content folder (`aporinox/astrolabe-content`, private), by default the sibling folder `../astrolabe-content`.
- The location is resolved once in `src/content-dir.mjs` (`ASTROLABE_CONTENT` overrides it). Code reaches content only
  through it: the `@content` alias for imports and `import.meta.glob`, `contentUrl()` for Astro loaders (file URLs,
  so Windows paths are not read as URL schemes), `content()` in Node scripts. Never hardcode a content path.
- Nothing personal goes into this repository: no post text, no About/CV text, no personal details, not even in
  commit messages.

## Example content (`example/`)

- `example/` is a made-up content folder so anyone who clones this repository can run it (`npm run dev:example`,
  `build:example`, `preview:example`, `og:example` via `scripts/example.mjs`).
- Keep it in step with the code: when a schema gains, renames or drops a field, or a new content file is needed, change
  `example/` in the same change and check that `npm run build:example` passes.
- When a feature is finished, make `example/` show it well enough to check it (see "Testing a feature with the
  example content" below).
- Never fall back to `example/` when the real content folder is missing; a wrong deploy path would publish the example.
- Nothing personal and nothing copied from the private content repository goes in. The example text and its comments
  are in English, like the rest of this repository (see Language below).

## All visible text lives in the content folder

The site must be editable without touching code.

- Any text a visitor can see or hear (labels, headings, button text, aria-labels, empty-state messages, placeholders,
  separators that are really words) goes in the content folder, never hardcoded in `src/` or `scripts/`.
  - Shared across pages → `common/site.yml`
  - The post page (`/posts/<n>/`) and what every post shares → `pages/posts/post.yml`, next to the list page's
    `page.yml` (categories, language tags, protected posts, how a post looks in every list). Settings are found by the
    address where they show: someone who saw it on `/posts/` or `/posts/3/` opens `pages/posts/`
  - One page only (built-in or not) → `pages/<folder>/page.yml`, labels and buttons included; the body text in
    `pages/<folder>/index.md`, other language versions `pages/<folder>/<lang>.md`
  - Each page keeps its own settings in its own `page.yml`, even when another page has the same setting with the same
    value (`list.perPage` of `/posts/` and of the search), and a page never reads another page's settings for itself.
    Someone who does not know the code must find everything about a page in its folder, and changing one page must not
    change another. Share the code, not the setting. `pages/posts/page.yml` is the post list page only
  - Features that show little or nothing on the screen (RSS, robots, comments, analytics, velog, search engines) →
    `common/settings/<feature>.yml`. Text visitors read does not go there
  - The top of the content folder holds only folders: `common/` (not tied to one page or post), `pages/` (one page each),
    `posts/` (only posts), `images/`, `static/`
- Code keeps no default text. Add the field to the Zod schema (`src/site.ts`, `src/post-settings.ts` or
  `src/page-config.ts`) so a missing value fails the build with the file and field name.
- Every new field gets a short comment in the content file explaining where it shows up (in Korean in the private
  content folder, in English in `example/`), and the tables in `docs/settings.md` are updated.

## Guides (`docs/`)

- `docs/writing.md`, `docs/settings.md`, `docs/publishing.md` and `docs/development.md` are the guides for anyone
  running Astrolabe. They are the main copy: a change to how posts, settings, deploys, commands or the code layout
  work updates them in the same change. When a large feature is finished, check that the guides, the README and the
  content repository's `README.md` all describe it.
- The README only introduces the project: what it is, the features, how to try the example, links to the guides.
  Details go in the guides, never in both.
- Never type tokens or secrets anywhere; whoever runs the site sets GitHub Secrets themselves.
- Nothing personal in the guides: no real keys, tags, analytics codes or local paths; use made-up examples.

## Language

This repository is public, so everything in it is in English for anyone to read: code comments, build errors,
script and workflow output, the README and the guides.

- Korean stays where it is the subject, not the language: an example of Korean output (`ko-KR` dates), a Korean
  label in a settings example, character ranges for Hangul, Korean sample content in `example/`.
- The private content folder stays Korean (its field comments, `README.md`).

## Naming

- The project is **Astrolabe**. Write `Astrolabe` in prose and lowercase `astrolabe` for the repository, folder and
  package name. The site title comes from the content (`common/site.yml`), not from the project name.
- Call the product a "site" or "personal website"; the posts are one part of it.
- The three repositories are the **code repository** (`astrolabe`), the **content repository** (`astrolabe-content`)
  and the **github.io repository** (`aporinox.github.io`), as defined in `docs/publishing.md`. In narrow tables:
  code repo, content repo, github.io repo. In Korean: 코드 저장소, 콘텐츠 저장소, github.io 저장소. Their local
  copies are the code folder and the content folder. Never "(GitHub) Pages repository" (confused with the `pages/`
  content folder; "GitHub Pages" means only the hosting feature) or "public repository" (two of them are public).
- The public repository whose Discussions store the comments is the **comments repository** (Korean: 댓글 저장소).
- Secrets, tokens, deploy keys and workflow variables are named after the repository they reach and the permission
  they grant: `<repository>_<permission>_<kind>` (`GITHUBIO_ACTIONS_WRITE_TOKEN`, token `githubio-actions-write`,
  `GITHUBIO_REPO`). The two halves of a key pair share one name (deploy key `content-read-key`, secret
  `CONTENT_READ_KEY`). GitHub forbids secret names starting with `GITHUB_`, so the github.io repository
  is written `GITHUBIO`/`githubio`. Concurrency groups name the repository and the job (`content-publish`,
  `githubio-deploy`). Names GitHub sets (`github-pages` environment, `actions/*`) stay.
- An npm command and the script it runs share one short name: `npm run og` runs `scripts/og.mjs`. Short commands are
  easier to type; the same name makes the script easy to find.

## Decisions already made (do not reopen)

- Every post is a folder: `posts/<number>-<memo>/index.md`. A bare `.md` file fails the build on purpose, so images
  sit next to the post (`./photo.png`). Only images shared by several posts go in `images/` (`../../images/photo.png`).
- `cover.png` (`jpg`, `jpeg`, `webp`) in the post folder is the thumbnail. It is used for link previews (og:image),
  the post list, the top of the post body and the velog thumbnail. `showCover: false` hides it only at the top of the
  post. `ogImage` in front matter overrides the cover. Two cover files fail the build. Covers are matched by post
  folder name (`coverOf` in `src/utils.ts`).
- Every page, the built-in ones (`home`, `posts`, `search`, `404`) included, is one folder under `pages/`, so a new
  page is added the same way as any other. `page.yml` holds its settings and short text (labels, buttons, messages);
  the `.md` files hold only the body, with no front matter (it fails the build), because settings in a `.md` file
  are hard to read in an editor. Posts keep their front matter: it is short, written with the body, and read by
  `npm run new`, the velog sync and the protected-post scripts. The list settings stay in `pages/posts/`, not in
  `posts/`, so every page lives in one place and `posts/` holds only posts (the owner compared both).
  For other pages `index.md` is the folder's URL and any other file is `/<folder>/<file>/`; built-in pages have only
  an optional `index.md`. Language versions are linked only through `languages` in `page.yml` (each with its file
  and `lang`); values that differ for one file go in `files`. Each version keeps its own address (`/about/ko/`), not
  one address that switches in the browser: search engines list each language, and each has its own link preview.
- Link titles are `<title> | <site name>`. A filtered `/posts/` tab is `Posts › <category> · #tag | <site name>`, so a
  category named like a page (About) is not mistaken for it. The home page title is the site name alone. Long titles may be cut off in
  previews; that is accepted.
- A post or page without `description` uses `common/site.yml` `description` (search results, link previews). The 404
  screen keeps its own text. The home intro is also the site description unless `pages/home/index.md` has body text.
- RSS title is the site name alone.
- Categories and tags filter **one** post list, `/posts/`, in the browser (`?category=a/b`, `?tag=x&tag=y`,
  `?page=N`; the page holds every post). No page per category, tag or page number, so no reserved names and no URL
  encoding problems (`C#`). There is no `/tags/` screen. Every post has exactly one `category` (a path in
  `categories` of `pages/posts/post.yml`; missing or unknown fails the build), and only in the last level, like Naver
  blog: a category with subcategories holds no posts of its own and fails the build; a tag that repeats its category only
  warns. Category counts include subcategories; categories are a fixed map, so every one is shown, dimmed when it
  has no post (matching the picked tags), like Naver blog. Sidebar counts show `matching / all` while a filter changes
  them, the plain number otherwise (the owner compared this with fixed totals and chose it). Tags: most used overall first; those that leave posts
  (and the picked ones) come first, the rest dimmed; only what fits in `tagLinesNarrow` / `tagLinesWide` lines
  (and any picked one) shows, the rest fold behind a "more" button (`moreTags`/`lessTags`). The post count shows above the list always, all posts when nothing is picked. One category and
  any number of tags, all required (AND); a picked tag is marked in the sidebar and picking it again removes it; picked tags also
  show as ✕ chips above the list, with a link that clears them all (two or more picked), on every screen size.
  Accepted: filtered addresses share the link preview of `/posts/` and are not indexed on their own. velog gets no
  categories.
  - The filters sit in a sidebar like Naver blog's: "All posts" is the root of the category tree, top categories
    folded except the selected one and its ancestors; tags always shown. On screens 1280px and wider it sits in the
    left margin outside the 760px column (the list keeps its usual width and position), as wide as the margin allows
    (220px at 1280px, up to 280px) with a 14px indent per level, so deep category names fit; narrower, it sits in a box above the
    list, open at first, folded by a small square button at the right
    end of the Categories title row (the owner's choice over a full-width top row); folded, the title reads `filtersLabel`
    ("Categories and tags"), since the tags are folded too.
  - Folding boxes share this look (the owner's choice): a small uppercase title and a small square ▴/▾ at the right
    end of the title row; a tap anywhere on the top of the box (the title row and the padding around it) folds it,
    for phones. The post table of contents (narrow screens) uses it too; new folding boxes should as well. On wide
    screens the sidebar and table of contents titles sit level with each other, just below the page title. The table of
    contents also grows with its margin (up to 360px), so long headings break less often.
  - A category or tag in the address that does not exist (an old link after a rename) is dropped with a notice
    above the list (`unknownCategory`, `unknownTag`), and the address is rewritten to what is shown (also an
    out-of-range page number), keeping other parameters. The owner chose a notice over an empty list.
  - The post header puts the category path above the
    title in plain small links, as Naver blog does, then title, description, dates and tags, as velog does. The path
    starts with the `/posts/` heading (`Posts › Study › Algorithms`, each level a link, out of the search index), so
    a one-level category still reads as a place, not a stray word.
  - Every list of posts (home, `/posts/`, search) uses one item, `src/components/PostItem.astro`, in the order of the
    post header: category path (without `Posts`), title, description, dates with the updated date, tags. Dates and
    tags share a line (more posts on a screen), except on a phone, where few tags would fit beside the dates. The owner
    chose this over lists without a category, so a post looks the same everywhere. In search the text around the
    match replaces the description, and there is no thumbnail.
  - In a list a post's tags take at most `listItem.tagLines` lines, the rest folding behind a `+N` button; a tag picked on
    `/posts/` or found by the search is marked and never folded, so it is clear why the post is listed
    (`src/tag-rows.ts`). The post page shows every tag.
- Every screen title (posts, Posts, About, CV, search, 404) starts at the same height and has one size. A small line
  above a title (a post's category path, the language links of About or CV) and the gap under it fill the space a
  title has above it anyway (`calc(0.67em - 0.88rem * 1.2)`); only a path that wraps pushes the title down.
  - Tags that differ only in case, spaces, `-` or `_` only warn at build time (velog merges them; `warnSimilarTags`). Post pages have no category tree: the path does its job, and beside the
    post there is only the table of contents (the owner tried both and dropped the tree).
- Without a description, a post's description stays empty on the site and on velog too (see velog notes below).
- giscus comments live in the Discussions of the **comments repository**, the public repository set in
  `common/settings/comments.yml`. Which repository that is, is the site owner's choice and is recorded in the private content
  repository, not here. Code and guides call it "the comments repository", never by a repository name.
- The github.io repository holds only the Build and deploy workflow (source:
  `workflows/aporinox.github.io/build-deploy.yml`) and its own README, which is kept only in that repository.
- The velog sync code (`scripts/velog.mjs`) is public here, but its workflow runs in the private content repo,
  because public Actions logs would expose each post's velog URL and which posts are private. The workflow's source
  is `workflows/astrolabe-content/velog-sync.yml`. Each file in `workflows/<repository>/` must stay identical to the
  copy in that repository's `.github/workflows/`.
- Deploys start from the private content repo (`workflows/astrolabe-content/publish.yml`), which dispatches the
  Build and deploy workflow in the github.io repository, deletes its run records as soon as it finishes, then runs
  the velog sync. The Build and deploy workflow deletes its artifact right after deploying, because anyone signed in
  to GitHub can download a public repo's artifacts (the whole site). The token (`GITHUBIO_ACTIONS_WRITE_TOKEN`) gets
  Actions write only, never Contents, so a leak cannot change the Build and deploy workflow.
- Protected posts (`visibility: protected` + `key`) are "a normal post whose body is locked". Public: title, date,
  tags, description, cover, link preview, the `/posts/` filters, search (title/tags/description), RSS without the body. Locked: the
  table of contents and the body. `noindex`, out of the sitemap, no comments (giscus stores them publicly). There is
  no owner key and no "private" level; velog private posts cover "only me", and protected posts go to velog as
  private so the owner can read them without the key.
  - The key goes through PBKDF2 (600k) with a fixed salt from the site URL and post number, so the same key always
    gives the same image names; `src/protected-crypto.mjs` is shared by the build, the velog sync and the browser.
  - Body images are not encrypted: they are moved to `/_astro/<HMAC of key + image>.<ext>` and the originals are
    deleted. The velog sync computes the same names from the source images. This relies on the build artifact
    being deleted right after deploy.
  - `scripts/protect.mjs` runs after the comment strip (memos must not reach key holders) and before Pagefind, and
    fails the build if body text (runs of 40+ characters), original images or the markers are left anywhere. It
    prints no image paths or body text, because the build log in the github.io repository is public.
  - Self-chosen keys are allowed; weak ones only print a warning (zxcvbn estimate), never fail the build.
  - An unlock is remembered only in the tab (sessionStorage): a reload must not lock the post again, but no unlock
    may stay on a shared device after the tab is closed. Not localStorage, not a "remember me" option, and not a
    browser-session scheme (session-cookie marker + localStorage): browsers that restore sessions keep it alive, and
    the key would sit on disk after the browser is closed. Accepted: reopening a closed tab (Ctrl+Shift+T) restores
    its sessionStorage and so the open post; code cannot tell a close from a reload. The guide points shared devices
    to a private window.
- Search (`/search/`, `src/pages/search.astro`) draws its own results from Pagefind's API, so they look like every
  other list of posts.
  - Searched, in the order results come (the owner's choice): title, headings, text (the description, then the body with
    the alt text of its images), tags. Headings are indexed a second time as metadata to keep that order. Shown
    but not searched: the category (an "AI" category would bury the posts that mention AI) and dates. Image addresses
    stay out of the index (`webp` would find every post with an image).
  - Under a result come up to three headings whose own text matches (most of the typed words, then most matches), in
    post order, each with one line of that text; the rest fold behind `+N`. Headings without a match are not shown.
  - What was found (words in the title, headings and text, and tags) is marked in yellow (`--mark`). Blue on this site
    means a link, the cursor or something picked, so marked links need no hover colors of their own. A tag is marked
    behind its text only (the owner found a whole yellow tag too much).
  - The address follows the words (`?q=`, the usual name), so a search can be shared, reloaded and come back to. It
    replaces the history entry: adding one per search would fill the back button with half-typed words.
  - Results have the page numbers of `/posts/` (`src/page-numbers.ts`; `&page=N`, with its own `list` settings), not a
    "show more" button: the owner wanted the number of pages in view. Another page is a step for the back button.
  - On phones the page numbers of both lists always stay on one line (the owner's wish): arrows alone and only the first,
    current and last page, the buttons getting narrower on the smallest screens.
- The index holds post pages only (`scripts/search-index.mjs`, not the `pagefind` CLI): with no posts, Pagefind would
  index every page (CV, About). The script indexes a changed copy of each page (separators after headings, cells and
  list items, where Pagefind would add periods); the site's HTML stays as it is.
  - Pagefind silently drops a page without indexed words (a locked post without a description), so every post's copy
    ends with a placeholder word in Gothic script (`src/search-placeholder.mjs`), taken out of the results, and the
    build fails if the index does not hold every post.
  - It also cannot build an empty index, and the search screen stops with an error without one. So with no posts the
    index holds one record with only that word: the search screen looks as usual and every search finds nothing.
- `astro.config.mjs` writes the resolved content path back to `ASTROLABE_CONTENT`, because the prerendered code runs
  from `dist/` and would otherwise resolve the default path from the wrong place.

## velog sync: known behavior (found while testing)

velog has no official API; `scripts/velog.mjs` calls the GraphQL the web editor uses. Things we learned:

- **Tags are shared across velog and get rewritten** to the spelling that already exists (`ctf` → `CTF`). So tags
  are compared case-, space-, `-` and `_`-insensitively (`tagKey`). Otherwise every run reports "tags" as changed.
- **An empty `short_description` gets auto-filled** by velog from the body. To keep it empty we send one zero-width
  space (U+200B, `EMPTY_DESCRIPTION`). Write it in code as the escape `'​'`, never as a literal invisible
  character; editing tools tend to mangle it. Check with `EMPTY_DESCRIPTION.length === 1`.
- The log names what differs: `✓ slug: update [changed: tags (velog: ...), description]`. Use it to debug repeat updates.
- **A correct sync is idempotent**: run it twice; the second run must print `= slug: unchanged` for every post. If a
  post keeps showing "update", a comparison is wrong (as with tags and descriptions above).
- The velog posts list and profile tag list are cached. Changes can take a while or need a refresh to show; that is
  not our bug.
- Deleting a post on the site does not delete it on velog; that is done by hand.
- The velog thumbnail is read from the deployed page's `og:image`, so the sync must run after deploy.

## Testing a feature with the example content

When a change affects how posts look or work (list, filters, post page, protected posts), test it with the example
content, not with throwaway posts in the real content folder:

1. Make the posts in `example/posts/` cover the cases, adding or changing posts as needed (as many as the feature
   needs): long description, no description, with and without `cover.png` (also cover + long description, cover + no
   description), an English post, unusual tags (e.g. `ctf`), a protected post when the change touches protected
   posts, and several categories (with a subcategory) when it touches the post list.
   Each needs exactly one language tag, a key of `langTags` in `pages/posts/post.yml` (`lang-korean` / `lang-english`),
   and a last-level `category` from `categories` there.
   Titles and descriptions do not end in a period (periods inside are fine): Pagefind adds periods of its own in
   search excerpts, and a closing period is hard to tell apart from those.
   These posts stay: they are part of the example.
2. Check the site with `npm run dev:example`: post list and post page, desktop and mobile width, light and dark.
   After changing the content schema (`src/content.config.ts`), restart the dev server; it keeps stale data.
   Protected posts are unlocked in dev; check the lock screen with `npm run build:example` and
   `npm run preview:example`.
3. Only what needs a real deploy (link previews, the velog sync) needs the real content folder: add a few throwaway
   posts there, commit and run "Publish" (it syncs velog once), run "Sync to velog" once more to check it is
   idempotent, then check link previews and velog. Afterwards delete those posts (`posts/` holds only real posts)
   and delete them on velog too.
