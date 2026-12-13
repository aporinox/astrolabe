# Astrolabe

The source code of my [personal website](https://aporinox.github.io), built with Astro.

Astrolabe keeps **code and content in separate repositories**. This repository holds only the code: layouts,
components, build scripts and the workflow sources, plus a made-up [example](#try-it). Every piece of visible text,
every setting and every post lives in a separate content folder, so the site can be edited without touching the code.
The content repository is private and read at build time with a read-only key, so drafts and edit history never
become public.

## Features

- Posts written in Markdown, one folder per post, numbered URLs (`/posts/3/`)
- Thumbnails from a `cover.png` in the post folder, used in the post list, at the top of the post, and in link
  previews (Open Graph)
- Categories as a tree of any depth (one per post) and free tags, in a sidebar that filters one post list in the
  browser (`/posts/?category=security/ctf&tag=python&tag=docker`, all picked tags required), with post counts and
  page numbers
- Language tags per post (named in the content, e.g. `lang-korean` / `lang-english`) that set the page language for
  search engines and screen readers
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
- Publishing with one button in the private content repository; no logs or build artifacts stay public

Every setting is validated with [Zod](https://zod.dev) at build time. A missing or wrong value fails the build with
the file and the field name.

## Try it

The real content repository is private, so this repository ships an example content folder,
[`example/`](example/), with made-up posts and pages. Requires Node.js 22.23.4 or later.

```sh
npm install
npm run dev:example              # http://localhost:4321
npm run build:example            # build with the example content
npm run preview:example          # serve that build (search works here)
```

To start your own site, copy `example/` to a sibling folder named `astrolabe-content` and replace the text. Every
file explains its fields in comments.

## Guides

- [Writing posts and pages](docs/writing.md): post folders, front matter, categories and tags, images and
  thumbnails, protected posts, a checklist before publishing, what never to change afterwards, and adding pages
  (About, CV, other languages)
- [Settings](docs/settings.md): the content folder, which file holds what, overrides, site features
- [Setup and publishing](docs/publishing.md): the three repositories, keys and secrets, comments and analytics, the
  publishing routine, renewing keys and tokens
- [Development](docs/development.md): commands, the example content and testing with it, code layout, build steps

## Built with

Astro, MDX, Pagefind, giscus, Pretendard (SIL Open Font License), sharp, Zod, and
[Claude Code](https://claude.com/claude-code) for AI-assisted development.
