---
# A post is a folder: posts/<number>-<memo>/index.md. The number is the address (/posts/1/).
# cover.png in this folder is the thumbnail: post list, top of the post, link previews.
# category is a path from categories in pages/posts/post.yml (required).
title: Welcome to the example site
description: A first post with a cover image and a long description. The description shows in the post list, in search results and in link previews, and it can run over several lines without breaking the layout
pubDate: 2026-01-05
updatedDate: 2026-01-20         # Optional. Shown as "Updated" next to the date
category: notes
tags: ['lang-english', 'astrolabe', 'getting-started']
---

This post has a `cover.png` next to its `index.md`, so the image appears at the top of the post, in the post list and
in link previews.

Every post needs exactly one language tag. This one has `lang-english`, so the page tells browsers and screen readers that
the text is in English. The other tags are free.

<!-- HTML comments like this one are notes: they never reach the built site or velog. -->

## Where things come from

The site name, menu, footer and every label come from `common/site.yml` and the `page.yml` files in `pages/`. Nothing you read on
this site is written in the code.

## Next

The [next post](/posts/2/) tours the Markdown features.
