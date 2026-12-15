# Writing posts and pages

How to write, publish, change and delete posts, and how to add pages. Setup and publishing are in
[publishing.md](publishing.md); every setting file is in [settings.md](settings.md); all commands in
[development.md](development.md).

Run every command from the code folder (`astrolabe`). The content folder is the sibling `astrolabe-content` unless
`ASTROLABE_CONTENT` points elsewhere (see [development.md](development.md#content-folder-location)).

## Writing a post

1. Run `npm run new -- "Post title"`. It creates the next numbered folder, e.g. `posts/003-post-title/index.md`, as a
   draft with the first language tag and the first last-level category. The categories and language tags you can pick
   from are listed above them in `#` lines (notes in the file only; delete them if you like).
   - You can also make the folder by hand. The folder name is `<number>-<memo>` and the post is the `index.md` inside.
     Duplicate numbers fail the build.
   - A post is always a folder, even without images. A bare `posts/003-memo.md` fails the build.
   - For a thumbnail, put `cover.png` in the same folder (see [Thumbnail](#thumbnail-cover)).
2. Fill in the front matter at the top and write the body in Markdown below it.

```markdown
---
title: 'Building this site'
description: 'One line shown under the title, in the post list, search results and link previews'
pubDate: 2026-12-05
updatedDate: 2026-12-06   # When you changed it (optional)
category: dev/astro       # Required: a last-level path in categories of pages/posts/post.yml (see Categories and tags)
tags: ['lang-english', 'blog'] # Exactly one language tag (a key of langTags in pages/posts/post.yml), in any position
draft: true               # true: not on the deployed site (visible only in npm run dev)
rss: true                 # false: left out of the RSS feed
velog: true               # false: not synced to velog; private: synced as a private velog post
comments: true            # false: no comment box on this post
showCover: true           # false: no thumbnail at the top of the post (list, link preview and velog keep it)
visibility: public        # protected: only the body is locked behind a key (see Protected posts)
---

Body...

<!-- A memo: not shown on the site, removed from the built HTML, not sent to velog -->
```

### Folder name and addresses

For `posts/003-building-this-site/`:

| | Address | Comes from |
|---|---|---|
| Site | `/posts/3/` | the **number** (leading zeros dropped) |
| Comments | discussion titled `posts/3/` | the site address |
| velog | `velog.io/@<velog ID>/building-this-site` | the **memo** (the number if there is none), or `velogSlug` in front matter |

velog addresses keep only letters, digits, Hangul, Japanese and CJK characters, `-` and `.`; other symbols are
dropped.

### Categories and tags

Every post sits in **one category** and can have any number of **tags**. Both filter the post list on `/posts/`
from a sidebar: left of the list on screens 1280px and wider, above it on narrower ones (open at first, folded by a small
button on the right of the Categories title). A link to a category or tag that no longer exists shows the other posts with a notice. Each post shows its category above its title, after the post list's title (`Posts › Study`; each level is a link); lists of posts show it above the title too.
The build warns about tags that differ only in case, spaces, `-` or `_`
(`ctf` / `CTF`): they are two tags on the site but one on velog, so pick one spelling.

- **Category**: where the post lives. The categories are a tree you set in `categories` of `pages/posts/post.yml`, in
  the order they are shown. A post writes the path of keys from the top, `category: security/ctf`. Posts go only in
  the last level, a category with no subcategories, like a Naver blog: if Security has subcategories,
  `category: security` fails the build (a top category with none, such as `category: notes`, is fine). A missing
  category or a path that is not in the tree fails the build too. A category with subcategories shows all their
  posts, and the count next to it adds them up.
- **Tags**: what cuts across categories, such as tools, languages or the kind of post (`python`, `docker`, `til`).
  Do not repeat the category as a tag: a `security/ctf` post tagged `ctf` adds nothing, and the build prints a
  warning for it.

Visitors pick one category and any number of tags; the list shows the posts in that category that have **all**
the picked tags. The tag list shows only tags of the posts shown, with how many posts each would leave. The list is
filtered in the browser, and the address keeps the choice so it can be shared or bookmarked:
`/posts/?category=security/ctf`, `/posts/?tag=python&tag=docker`, both together, and `&page=2` for later pages.
Tag links on posts open `/posts/?tag=<tag>`. There are no separate category or tag pages, so these addresses have no
link previews of their own (a shared link shows the preview of `/posts/`).

### Images

- Used by one post: put it in the post folder and write `![alt](./photo.png)`.
- Shared by several posts: put it in `images/` and write `![alt](../../images/photo.png)`.

The build resizes images and converts them to webp. A wrong path fails the build.

### Thumbnail (cover)

A **`cover.png`** in the post folder becomes the post's thumbnail (`cover.jpg`, `cover.jpeg` and `cover.webp` work
too; only one per post). Nothing else to set. It is used for:

- the link preview image (Open Graph), resized to 1200px wide, kept as PNG for a png and converted to JPG otherwise
- the thumbnail on the right of the post list
- the top of the post (`showCover: false` hides it there only)
- the velog thumbnail

1200×630 (1.91:1) works best; the list and previews crop to that ratio. A post without a cover has no thumbnail in
the list or at the top, uses the site's default preview image (`static/og.png`), and has no velog thumbnail.

To use another image instead (it wins over the cover):

- `ogImage: ./other-photo.png`: another image in the post folder (a wrong path fails the build)
- `ogImage: /og-shared.png`: a file in `static/` (when several posts share it)
- `velogThumbnail: https://...`: the velog thumbnail only

Put in `static/` only files whose address must not change (site icon, default preview image, PDFs linked from
elsewhere).

### Protected posts

A protected post is a normal post whose **body is locked**. The title, date, tags, description and cover stay public
(post list and its filters, search, link previews); the body, with its table of contents and images, opens only with the
key. A lock mark is shown before the title.

1. Add `visibility: protected` to the front matter.
2. Run `npm run share -- <number>`. It writes a random key into the post's `key:` and prints the **share link**.
   - Whoever opens the link (`.../posts/7/#k=<key>`) sees the body at once. Without the link, they can type the key
     on the lock screen.
   - The `#k=...` part is removed from the address bar right away. The post stays open in that tab (reloading,
     going back and forth), and is locked again once the tab is closed, so no unlock is left on a shared device.
     One exception: reopening a closed tab (Ctrl+Shift+T, or a browser that restores its last session) brings back
     the open post, since browsers restore the tab's storage with it. On a shared device, read it in a private
     window and close the window afterwards.
3. The link works from the next deploy on.

| Command | What it does |
|---|---|
| `npm run share -- 7` | Adds a key if there is none and prints the share link (the same link again if there is one) |
| `npm run share -- 7 --key "our secret"` | Uses your own key. A weak key prints a warning but is allowed |
| `npm run share -- 7 --new` | Makes a new key. From the next deploy the old link and key no longer open it |
| `npm run share -- --list` | All protected posts with their share links |

Good to know:

- **The title, tags, description and cover are public.** Put what must stay hidden in the body only; leave out the
  description and `cover.png` if they would give it away.
- A self-chosen key that is short or common can be cracked with enough time (the build and `share` print an
  estimate). A random key from `npm run share` cannot in practice.
- Changing the key **cannot take back** what someone already opened and saved.
- Body images sit at addresses that cannot be guessed, so only people who opened the body can find them.
- No comments (giscus stores them in the public comments repository, where they could leak the body).
- Not indexed by search engines (`noindex`, left out of the sitemap). The RSS feed gets the title and description
  only.
- On velog the post is always **private**, so the owner can still read it there without the key.
- `npm run dev` shows the body unlocked. Check the lock screen with `npm run build` and `npm run preview`.
- The build ends with a **leak check**: if body text (runs of 40+ characters) or original images of a protected post
  appear anywhere public, the build fails.

### Previewing

- `npm run dev` → http://localhost:4321 (drafts visible, search does not work)
- `npm run build`, then `npm run preview` → exactly what will be deployed (no drafts, search works)
- `npm run velog -- --dry-run` → which posts and addresses the velog sync would change, without changing anything

## Before publishing

- [ ] **draft**: `draft: true` until it is finished. Drafts committed to the private content repository never reach
      the site.
- [ ] **pubDate**: the publishing date. It orders the post list and the previous/next links.
- [ ] **description**: shown as is under the post title (see `page.showDescription`), in the post list, search
  results and link previews.
- [ ] **Language tag**: exactly one (none or two fails the build). `npm run new` adds the first one in `langTags`.
- [ ] **Category**: `npm run new` puts in the first category; change it to the post's own.
- [ ] **Tags**: `Astro` and `astro` are different tags, so keep one spelling. Do not repeat the category as a tag.
- [ ] **Images and screenshots**: no email addresses, tokens, address bars, other tabs or notifications in them.
- [ ] **Code blocks**: no API keys, tokens, passwords or real server addresses. The copy button copies them as is.
- [ ] **Protected posts**: a `key:` is set (`npm run share -- <number>`), and the description and `cover.png` give
      nothing away. The share link works only after deploying.
- [ ] **velog**: `velog: false` for posts that should not go there. Setting it later does not delete a post that is
      already on velog.
- [ ] **Preview**: check with `npm run dev`; for search, `npm run build` → `npm run preview`.

Memos (`<!-- -->`) are not published: the build removes them from the HTML and the velog sync leaves them out. They
do stay in the content repository, so never write passwords or other secrets in them.

## After publishing

### Never change the number

The number is the post's address and what its comments are linked to. Changing it:

- breaks shared links and the address search engines know
- makes the post's comments look lost (the discussion stays under the old address)

### Never reuse a deleted post's number

Deleting a post leaves its comment discussion (`posts/3/`). A new post with the same number **inherits the old
comments**. Always create posts with `npm run new` (highest number + 1, so deleted numbers are not reused). Only when
you delete the post with the highest number does `npm run new` give that number again; then raise the folder number
by one.

### Do not change the memo after syncing to velog

The velog sync finds a post on velog by its memo (the velog address). A new memo creates a **second post** on velog.
If you must rename the folder, keep the old address with `velogSlug: 'old-memo'` in front matter.

### Changing categories

Category keys are part of the filter addresses (`/posts/?category=security/ctf`). Renaming or moving a key breaks
links that were shared with the old path (they show "no posts match"), and every post in it must get the new path.
The display `name` can change freely.

### Changing a post

- Put the date in `updatedDate`; it is shown above the post.
- The site always shows the latest version. The edit history in the private content repository is never published.
- Older versions can remain where the post already spread:
  - **RSS readers** keep the title and description (and the body if `fullContent` is on in `common/settings/rss.yml`)
  - **Search engines** may show the old description until they visit again
  - **velog** is overwritten at the next sync
  - **Publish deletes the run records** automatically, so nothing stays there
- Edits made directly on velog are **overwritten** at the next sync. Always edit in the content folder.

### Deleting a post

Deleting the folder and deploying removes the post from the site. Not removed automatically:

- **The velog post**: delete it on velog
- **The comment discussion**: delete the `posts/<number>/` discussion in the comments repository's Discussions
  (otherwise it attaches to a new post that reuses the number)
- **RSS readers and search engines**: may keep it for a while (nothing to do about it)

## Pages

Pages are standalone pages such as About or CV. Unlike posts they have no number or date, and they are not in the
post list, search, the RSS feed or velog, have no category or tags, and have no comments.

1. Make a folder in `pages/` with a `page.yml` and an `index.md`: `pages/now/` becomes `/now/`. The folder name is
   the address.
   - Other `.md` files in the folder are more pages: `pages/now/ko.md` becomes `/now/ko/`. They share the folder's
     `page.yml`.
   - Files directly in `pages/` (not in a folder) are ignored.
   - `home`, `posts`, `search` and `404` are the built-in pages (`/`, `/posts/`, `/search/`, unknown addresses), and
     a folder cannot use a name the site already uses as an address (`_astro`, `pagefind`, `rss.xml`, ...); the
     build fails and names the file.
2. Put the settings in `page.yml`, and write the body in Markdown in `index.md`, with no front matter (the build
   fails if it has one).

```yaml
# pages/now/page.yml
title: Now                 # heading at the top, and the tab title ("title | site name")
description: ''            # search results and link previews ('' = description in common/site.yml)
tabTitle: ''               # the whole tab title ('' = "title | site name")
ogImage: ''                # link preview image, a path in static/ ('' = ogImage in common/site.yml)
layout: default            # default, or cv (see below)
```

3. A page is not in the menu by itself. Add it to `header.menu` in `common/site.yml`, or link to it from another page.

**Other languages**: put each version in the same folder (`index.md` and `ko.md`) and list them in `languages` in
`page.yml`, each with the language of its body. The list is shown as links above the title, and search engines are
told the pages are translations of each other; the first one is the default. A value that differs for one file
(a title in Korean) goes in `files`.

```yaml
languages:
  - file: index.md         # /about/
    label: English
    lang: en-US
  - file: ko.md            # /about/ko/
    label: 한국어
    lang: ko-KR
files:
  ko.md:
    title: 소개
```

**CV layout**: `layout: cv` shows each Markdown table as rows of period (left) and details (right), with the header
row hidden. `*Text in asterisks*` is dimmed instead of italic, for roles and places. See `pages/cv/` in
[`example/`](../example/pages/cv/page.yml).

## Comments

- **Do not comment on a local preview (`npm run dev`).** It still creates a discussion in the real comments
  repository, attached to the real post with the same address (`/posts/1/`). Delete it in Discussions if it happens.
- Comments are stored **publicly** in the Discussions of the comments repository (`repo` in
  `common/settings/comments.yml`; see [publishing.md](publishing.md#comments-giscus-one-time-setup)). Making that
  repository private hides all comments.
- Hide or delete other people's comments in Discussions (the `⋯` menu on the comment).
- Changing a discussion's **title** (`posts/1/`) or **category** unlinks it from the post.
- `comments: false` only hides the comment box; existing discussions and comments stay.

## velog

- **Publish syncs velog after deploying** (unless its checkbox is off).
- When you run **Sync to velog** on its own, do it **after the site is deployed**: image and thumbnail addresses are
  read from the deployed site.
- Protected posts are always synced as **private**, whatever `velog:` says. Making a public post protected makes it
  private on velog at the next sync.
- The sync goes one way, content folder → velog. Edits on velog are overwritten, and velog comments do not come back
  to the site.
- `.mdx` posts are skipped, since they can break on velog.
- The velog ID and the line added at the end of each post are set in `common/settings/velog.yml`.
- If the sync fails with a login error, renew the token (see [publishing.md](publishing.md#velog-token)).
