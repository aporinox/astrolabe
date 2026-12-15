---
# No cover and several headings: the list shows no thumbnail, and the post gets a table of contents.
# The body shows code blocks, tables, images next to the post and a shared image.
title: A tour of Markdown features
description: Code blocks, tables, images and a table of contents
pubDate: 2026-02-10
category: guides/writing
tags: ['lang-english', 'markdown', 'astro']
---

This post has no cover image, so the list shows it without a thumbnail. It has several headings, so a table of
contents appears (on wide screens, on the right).

## Code

Code blocks are highlighted for the light and dark themes, and have a copy button.

```ts
// Count words in a string
export function countWords(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}
```

```sh
npm run dev:example
```

Inline code looks like `npm run build`.

## Tables

| Feature | Where it is set |
|---|---|
| Site name | `common/site.yml` |
| Post list text | `pages/posts/page.yml` |
| Comments | `common/settings/comments.yml` |

## Images

### Next to the post

An image in the post folder is linked with `./`:

![A bar chart stored next to the post](./chart.png)

### Shared by several posts

Images used by more than one post go in `images/` at the top of the content folder:

![A banner from the shared images folder](../../images/shared-banner.png)

## Quotes and lists

> A quote looks like this.

1. Numbered lists
2. work as usual
   - and can be nested
