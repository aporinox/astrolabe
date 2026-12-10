# Astrolabe

The source code of my [personal website](https://aporinox.github.io), built with Astro.

Astrolabe keeps **code and content in separate repositories**. This repository holds only the code: layouts,
components, build scripts and the deploy workflow, plus a made-up [example](#try-the-example). Every piece of visible
text, every setting and every post lives in a separate content folder, so the site can be edited without touching the
code.

## Features

- Posts written in Markdown, one folder per post, numbered URLs (`/posts/3/`)
- Thumbnails from a `cover.png` in the post folder, used in the post list, at the top of the post, and in link
  previews (Open Graph)
- Language tags per post (named in the content, e.g. `lang-korean` / `lang-english`) that set the page language for search
  engines and screen readers
- Pages in several languages with a language switch and `hreflang` links (e.g. `/about/` and `/about/ko/`)
- A CV layout for pages: Markdown tables rendered as period/details rows
- Protected posts: the title, tags, description and cover stay public while the body (with its table of contents
  and images) is encrypted at build time and opened in the browser with a per-post key, shared as a link
  (`/posts/7/#k=...`, the key never reaches the server). No server is needed; a leak check fails the build if any
  of the body shows up elsewhere in the output
- Full-text search with [Pagefind](https://pagefind.app)
- Comments with [giscus](https://giscus.app) (GitHub Discussions)
- Light/dark theme that follows the device and remembers the choice
- Table of contents that tracks the current section, previous/next post links, code copy buttons
- RSS feed, sitemap, `robots.txt`, structured data (JSON-LD)
- Privacy-friendly analytics (GoatCounter or Google Analytics, production only)
- One-way sync to [velog](https://velog.io) through its web editor's GraphQL API, idempotent and with a dry-run mode
- HTML comments (`<!-- -->`) in posts are stripped from the built site and from velog

Every setting is validated with [Zod](https://zod.dev) at build time. A missing or wrong value fails the build with
the file and the field name.

## Repositories

| Repository | Visibility | Contents |
|---|---|---|
| `aporinox/astrolabe` (this one) | public | Code |
| `aporinox/astrolabe-content` | private | Posts, pages, settings, static files, velog sync workflow |
| `aporinox/aporinox.github.io` | public | Build and deploy workflow (source: [`workflows/aporinox.github.io/`](workflows/aporinox.github.io/)), README and giscus Discussions |

Deploying checks out the code and the content side by side, builds the site, and publishes it to GitHub Pages.
The content repository is read with a read-only key (the content read key), so post drafts and edit history never become public.

## Try the example

The real content repository is private, so this repository ships an example content folder,
[`example/`](example/), with made-up posts and pages. To run the site with it:

```sh
npm install
npm run dev:example              # http://localhost:4321
npm run build:example            # build with the example content
npm run preview:example          # serve that build (search works here)
```

These scripts set `ASTROLABE_CONTENT=example`. The plain `npm run dev` and `npm run build` never fall back to the
example: they fail if the content folder is missing, so a wrong path can never publish the example site.

To start your own site, copy `example/` to a sibling folder named `astrolabe-content` (or anywhere, with
`ASTROLABE_CONTENT` pointing at it) and replace the text. Every file explains its fields in comments.

## Content folder

By default the code looks for the content in a sibling folder:

```
astrolabe/            this repository
astrolabe-content/    content
```

To use another location, set the `ASTROLABE_CONTENT` environment variable to a path (absolute, or relative to this
repository). The location is resolved in [`src/content-dir.mjs`](src/content-dir.mjs) and exposed to the code as the
`@content` alias.

The content folder looks like this (every file and field: [docs/settings.md](docs/settings.md)):

```
site.yml              shared values: URL, site name, description, locale, header, footer, labels
pages/<name>/index.md a page at /<name>/ (other files in the folder become /<name>/<file>/)
posts/<number>-<memo>/index.md
                      a post at /posts/<number>/ (cover.png and images sit next to it)
screens/              settings and text for built-in screens: home, posts, tags, search, 404
settings/             non-screen features: rss, robots, comments, analytics, velog, search-engines
static/               files served as is (favicon, default og image)
images/               images shared by several posts
```

Rules the build enforces:

- A post is always a folder; a bare `posts/foo.md` fails the build.
- Post numbers must be unique, and every post needs exactly one language tag.
- A post folder may hold one `cover.*` file.
- A protected post needs a `key` (`npm run share` adds one).
- A page folder cannot use a name that is already a route or a screen (`posts`, `tags`, `search`, ...).

## Development

```sh
npm install
npm run dev                      # http://localhost:4321 (drafts are visible)
npm run build                    # Astro build, strip HTML comments, encrypt protected posts, build the search index
npm run preview                  # serve the build (search works here)
npm run new -- "Post title"      # create the next numbered post folder as a draft, with the first language tag
npm run share -- 7               # create a key for protected post 7 and print its share link (--key, --new, --list)
npm run og                       # regenerate the default og image from site.yml
npm run velog -- --dry-run       # show what the velog sync would change
```

`dev:example`, `build:example`, `preview:example` and `og:example` run the same scripts with the example content.

Requires Node.js 22.23.4 or later (the minimum for Astro).

## Code layout

```
src/content-dir.mjs   where the content folder is
src/site.ts           loads and validates site.yml and settings/*.yml
src/page-config.ts    loads and validates screens and pages
src/content.config.ts content collections (posts, screens, pages)
src/post-files.mjs    post folder naming rules, shared by the site and the scripts
src/protected*.mjs    protected posts: key derivation and encryption (shared with the browser), Node helpers
src/layouts/          base, page and post layouts
src/components/       head, header, footer, post list, table of contents, comments, protected-post lock
src/pages/            routes
scripts/              new post, og image, velog sync, comment stripping, protected posts (protect, share), example runner
workflows/            sources of the workflows that run in the other repositories, one folder per repository
docs/                 guides: writing posts, settings, setup and deploying
example/              example content folder (npm run dev:example)
```

## Guides

- [Writing posts](docs/writing.md): post folders, front matter, images and thumbnails, protected posts, a checklist
  before publishing, and what never to change afterwards
- [Settings](docs/settings.md): which file in the content folder holds what, overrides, site features
- [Setup and deploying](docs/deploying.md): the three repositories, keys and secrets, comments and analytics, the
  deploy routine, renewing tokens

## Deploying

The GitHub Pages repository (`aporinox.github.io`) runs [`build-deploy.yml`](workflows/aporinox.github.io/build-deploy.yml) ("Build and deploy"), which builds the
site, publishes it to GitHub Pages and then deletes its build artifact (a downloadable copy of the whole site). It
needs:

- **Settings → Pages → Source**: GitHub Actions
- **Secret `CONTENT_READ_KEY`**: the private half of a deploy key added (read-only) to `astrolabe-content`

Deploys are started from the private content repository with one manual workflow,
[`publish.yml`](workflows/astrolabe-content/publish.yml) ("Publish"). It starts the GitHub Pages workflow and waits for it, deletes
that repository's run records right away, so no logs stay public, and then runs the velog sync
([`velog-sync.yml`](workflows/astrolabe-content/velog-sync.yml), optional, also runnable on its own). Logs that should not be public (each post's
velog URL, which posts are private, failure logs) stay in the private repository. The content repository needs:

- **Secret `PAGES_ACTIONS_TOKEN`**: a fine-grained personal access token limited to `aporinox.github.io` with only
  **Actions: Read and write** (no Contents permission, so a leaked token cannot change the GitHub Pages workflow)
- **Secret `VELOG_REFRESH_TOKEN`** (and optionally `VELOG_ACCESS_TOKEN`) for the velog sync

The files under `workflows/<repository>/` are the sources; when one changes, copy it to `.github/workflows/` in that
repository. Step-by-step setup, the deploy routine and renewing keys are in [docs/deploying.md](docs/deploying.md).

## Built with

Astro, MDX, Pagefind, giscus, Pretendard (SIL Open Font License), sharp, Zod, and
[Claude Code](https://claude.com/claude-code) for AI-assisted development.
