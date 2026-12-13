---
# Posts go only in the last level of the tree: Guides has subcategories, so a post cannot use category: guides.
# Picking Guides in the sidebar still shows this post together with the other posts under it.
title: Posts go in the last level
description: A category with subcategories only gathers their posts
pubDate: 2026-05-10
category: guides/writing
tags: ['lang-english', 'astrolabe', 'getting-started']
---

This post's category is `guides/writing`. `guides` alone would fail the build, because Guides has subcategories:
like a Naver blog, posts sit only in the last level, and a category above them shows the posts of everything under
it.

The tag `getting-started` is shared with the [welcome post](/posts/1/), which sits in Notes: pick the tag to see
both, then pick a category to narrow it down.
