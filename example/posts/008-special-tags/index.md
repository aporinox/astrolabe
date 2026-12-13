---
# Tags with symbols and a lowercase tag that velog rewrites (ctf → CTF). Tag filters are addresses like
# /posts/?tag=C%23, so symbols are encoded in the address and work as filters.
title: Tags with symbols
description: A post tagged C# and ctf to check that unusual tags work as filters
pubDate: 2026-04-22
category: notes
tags: ['lang-english', 'C#', 'ctf']
---

Pick the `#C#` tag in the sidebar of the post list: the address becomes `/posts/?tag=C%23`, and only this post is
left.

velog keeps one spelling per tag across the whole service, so `ctf` may come back as `CTF` there. The sync compares
tags without caring about case, so this does not count as a change.
