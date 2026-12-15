# Settings

Where each setting lives in the content folder. Every file in [`example/`](../example/) explains its fields in
comments; this page is the overview. Writing posts and pages is in [writing.md](writing.md), publishing in
[publishing.md](publishing.md), working on the code in [development.md](development.md).

## Content folder

The content folder sits next to the code folder (`astrolabe-content` beside `astrolabe`; another location is set as
in [development.md](development.md#content-folder-location)). Inside it:

```
common/                  not tied to one page or post
  site.yml               shared by every page: address, site name, description, locale, icon, preview image,
                         header (menu, buttons), footer (text, links), PC/mobile button, language switch, code copy
  settings/              features that show little or nothing on the screen, one file each
    rss.yml              /rss.xml     feed name, description, post count, full content
    robots.yml           /robots.txt  blocked addresses, sitemap line
    comments.yml         giscus values, comment language, comment box position
    analytics.yml        GoatCounter or Google Analytics
    velog.yml            velog ID, line added at the end of each post
    search-engines.yml   Google and Naver site verification values
pages/                   every page, one folder each: page.yml = settings and short text (labels, buttons,
                         messages), .md files = the body only (no front matter)
  home/                  /            big title, recent posts, empty-list text; index.md = intro (none = site description)
  posts/page.yml         /posts/      list title, description, empty-list text, sidebar, filter and page-number text;
                                      index.md = text under the list title (the posts themselves are in posts/)
  posts/post.yml         /posts/<n>/  every post: categories, language tags, tag prefix, updated date, table of
                                      contents, previous/next, protected-post lock screen, a post in a list
  search/                /search/     title, description, preview notice, search box, result and page-number text;
                                      index.md = text under the title
  404/                   unknown addresses; index.md = the text shown
  <folder>/page.yml      any other folder is a page of its own, /<folder>/ (e.g. about/, cv/; add it to
  <folder>/index.md      header.menu in common/site.yml to show it in the menu)
  <folder>/<file>.md     /<folder>/<file>/ (e.g. about/ko.md → /about/ko/, another language version)
posts/                   posts, one folder per post
  001-<memo>/index.md    a post (the number is the address: /posts/1/)
  001-<memo>/cover.png   thumbnail (link preview, post list, top of the post, velog)
  001-<memo>/photo.png   an image used by that post
static/                  files served as is (favicon, default preview image og.png, ...)
images/                  images shared by several posts
```

How to add posts and pages, and the rules for their folders, are in [writing.md](writing.md#writing-a-post) and
[Pages](writing.md#pages).

## Which file

| What | Where |
|---|---|
| Values shared by every page | `common/site.yml` |
| The post page, and what every post shares (categories, language tags, ...) | `pages/posts/post.yml` |
| Settings and short text of one page (built-in or not) | `pages/<folder>/page.yml` |
| The body of a page (About, CV, the home intro, ...) | `pages/<folder>/index.md` (other languages: `pages/<folder>/<lang>.md`) |
| The settings of one post (title, dates, tags, ...) | the top of `posts/<folder>/index.md` |
| Features behind the screens (feed, robots, outside services) | `common/settings/<feature>.yml` |

**Language**: UI text and dates follow `locale` in `common/site.yml`. A post's language comes from its **language tag**
(`langTags` in `pages/posts/post.yml`): every post needs exactly one (otherwise the build fails), and it sets the language
search engines and screen readers are told. Language tags go to velog like other tags. A page can be written in
several languages: list the versions with `languages` in its `page.yml`, each with its `lang`; the `lang` values
tell search engines the pages are translations of each other (hreflang).

**Overrides**: the basic values in `common/site.yml` can be overridden by a field of the same name in other files. `''`
(empty) uses the `common/site.yml` value.

| File | Fields that can override |
|---|---|
| `pages/*/page.yml` | `title` (page title), `description`, `tabTitle` (the whole tab title), `ogImage`; for one file of a page, `files` (e.g. a Korean title for `ko.md`) |
| a post (`posts/*/index.md`) | `ogImage` (a thumbnail other than the post folder's `cover.png`) |
| `common/settings/rss.yml` | `url`, `title`, `description`, `locale` |
| `common/settings/robots.yml` | `url` (sitemap address) |
| `common/settings/comments.yml` | `locale` (comment box language; empty uses `locale` in `common/site.yml`, `en-US` → `en`) |
| `common/settings/velog.yml` | `url` (address for the original-post link and images) |

A missing or wrong value fails the build with **the file and the field name**.

## Site features

| Feature | Where on the site | Setting |
|---|---|---|
| Light/dark theme | sun/moon switch, top right | Follows the device first, then remembers the choice. Button names in `header` of `common/site.yml` (`themeLabel` = read by screen readers, `themeTitle` = tooltip on hover, empty = none) |
| Header bar | top of every page | Hides when scrolling down, shows when scrolling up. Menu in `header.menu` of `common/site.yml` |
| PC/mobile view | button at the bottom (phones only) | `view` in `common/site.yml` |
| Search | magnifier → `/search/`, `/search/?q=…&page=…` | `pages/search/page.yml`. The address follows the words typed, so a search can be shared as a link. `list.perPage` results per page, with the page number text in `list` (the search's own; `/posts/` has its own in `pages/posts/page.yml`), shortened on phones in the same way. Searches posts and lists first those with the words in the title, then in a heading, then in the text (the description and the body, with the alt text of its images), and last those with them only in a tag (protected posts without the body); the category and dates are shown but not searched, and pages such as About are left out. Each result shows the title, the text around the match (the description when only the title or tags match), and up to three headings whose text has a match, each a link with a line of that text (those with the most of the words first, the rest behind a `+N` button, `ui.moreHeadings`), between the category, dates and tags (see "Posts in a list"). The words found are marked in yellow in the title, headings, text and tags (color: `--mark` in `src/styles/global.css`). Search box and result text in `ui`; `excerptSeparator` is the mark in the text under each result between the description and the body, and after headings, table cells, list items and image alt text |
| Table of contents | above the post in a box folded by a small button on the right of its title, open at first (fixed on the right on wide screens) | `page.tocTitle`, `page.tocMin` (0 = off) in `pages/posts/post.yml` |
| Categories | tree under "All posts" in the sidebar of `/posts/`, left of the list on screens 1280px and wider, 220px to 280px wide as the margin allows (on narrower ones in a box above the list, open at first, folded by a small button at the right end of the Categories title row), with post counts (every category is shown; while tags are selected the count reads `matching / all`, and a category with no matching posts is dimmed). Every post also shows its category path above its title (`Posts › Study › Algorithms`, starting with the `/posts/` title; each level a link). The RSS feed lists the category path and the tags of each post | `categories` in `pages/posts/post.yml` (a tree, in the order shown; every post needs one from the last level, see [writing.md](writing.md#categories-and-tags)). Text in `list` of `pages/posts/page.yml`: `filtersLabel` (the title of the folded box and the screen-reader name of that button), `unknownCategory` (a notice above the list when a link names a category that does not exist, for example after a rename; posts of every category are shown), `categoriesTitle`, `allLabel`, `expandLabel` (the ▸ that folds a category open) |
| Tag filter | under the categories in the sidebar, tag links on posts | `list.tagsTitle` in `pages/posts/page.yml`; while something is selected a tag's count reads `posts left if picked / all its posts`, dimmed when nothing would be left; `list.tagLinesNarrow` lines of tags show at first above the list (`list.tagLinesWide` in the wide sidebar) and `list.moreTags` / `list.lessTags` name the button that folds out the rest. Selected tags also show as ✕ chips above the list (`list.removeLabel`, read by screen readers), with a link that removes them all when two or more are selected (`list.clearLabel`); the symbol before tags in `tagPrefix` of `pages/posts/post.yml`. Any number of tags, combined with the category; a post must have all of them. Most used first, tags that leave posts before the others (dimmed); picked tags always show. A tag that does not exist is left out with a notice (`list.unknownTag`) |
| Posts in a list | home, `/posts/`, search results | Same order as the top of the post: category, title, description, dates, tags (the dates and tags on one line, on a phone on their own lines), with the cover on the right (search: the text around the match, no cover). A post's tags take up to `listItem.tagLines` lines in `pages/posts/post.yml`; the rest fold behind a `+N` button (named by `listItem.moreTags`). Tags picked on `/posts/` or found by the search are marked and always show |
| Post list filters and pages | `/posts/?category=…&tag=…&tag=…&page=…` | Filtered in the browser, no page per category or tag. `list.perPage` posts per page; the selected category becomes the heading and the tab title starts with the screen title (`Posts › Study · #python | site name`, so a category named like another page is not mistaken for it), selected tags are marked in the sidebar (picking one again removes it); the number of posts (all of them when nothing is selected), no-match text and page numbers in `list` of `pages/posts/page.yml`. On phones the page numbers are shortened to stay on one line: only the first, current and last page, with `prevLabelNarrow` and `nextLabelNarrow` (keep them to a character or two) for the previous and next links |
| Previous/next post | below the post | `page.prevLabel`, `page.nextLabel` in `pages/posts/post.yml` |
| Post description | under the post title | `page.showDescription` in `pages/posts/post.yml`: `all`, `protected` (protected posts only) or `none`. Search finds the description either way |
| Protected posts | mark before the title, lock screen in place of the body | `visibility: protected` and `key` per post (`npm run share`). Mark and lock screen text in `protected` of `pages/posts/post.yml` (`mark`, `message`, `placeholder`, `button`, `working`, `error`) |
| Code copy button | top right of code blocks | `codeCopy` in `common/site.yml` |
| Comments | below the post | `common/settings/comments.yml` (setup in [publishing.md](publishing.md#comments-giscus-one-time-setup)). Per post: `comments: false` |
| Analytics | not visible | `common/settings/analytics.yml` (see [publishing.md](publishing.md#analytics)) |
| RSS | `/rss.xml` | `common/settings/rss.yml`. Per post: `rss: false` |
| robots.txt | `/robots.txt` | `common/settings/robots.yml` |
| Search engine verification | not visible | `common/settings/search-engines.yml` |
