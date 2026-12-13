---
# A protected post (visibility: protected): the title, date, tags and description stay public, the body and its
# image are locked. It sits three categories deep (Guides > Features > Privacy).
title: A protected post
description: The title, date, tags, description and cover stay public. Only the body needs the key
pubDate: 2026-03-01
category: guides/features/privacy
tags: ['lang-english', 'astrolabe']
# Protected post: open it with /posts/5/#k=example-key-open-me (after npm run build:example and npm run preview:example)
visibility: protected
key: 'example-key-open-me'
---

This body is encrypted at build time. Anyone can see that the post exists, but only people with the key can read
this text. In `npm run dev:example` it is shown without a lock.

## How it was opened

You opened it with a share link (`#k=...`) or by typing the key. This tab now remembers the key for this post, so
reloading keeps it open. Close the tab and it is locked again.

## An image in a protected post

Images in the body are moved to a path that cannot be guessed, and only the encrypted body knows it.

![A small chart](./diagram.png)

## Copying code still works

```sh
npm run share -- 5
```
