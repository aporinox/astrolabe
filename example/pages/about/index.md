---
# About (/about/). The body is below the closing ---.
# Every file in pages/<folder>/ is a page: index.md is /<folder>/, any other file is /<folder>/<file>/.
# title       Heading at the top, and tab title ("title | site name")
# description Search results and link previews. '' uses description in site.yml
# tabTitle    Sets the whole tab title. '' uses "title | site name"
# ogImage     Link preview image (a path in static/). '' uses ogImage in site.yml
# layout      default = normal text, cv = résumé layout (see pages/cv/index.md)
# languages   Language links above the title. The Korean version is pages/about/ko.md
#             lang tells search engines the pages are translations (hreflang). The first one is the default.

title: About
description: ''
tabTitle: ''
ogImage: ''
layout: default
languages:
  - label: English
    href: /about/
    lang: en
  - label: 한국어
    href: /about/ko/
    lang: ko
---

This is an example site for [Astrolabe](https://github.com/aporinox/astrolabe), a personal website built with Astro.
The author, the posts and this page are all made up.

## What is here

- A few [posts](/posts/) that show covers, images, code blocks, tables and tags
- This page in two languages. Use the links above the title to switch to the Korean version
- A [CV](/cv/) page that uses the résumé layout

## Make it yours

Copy the `example/` folder to a new place, point `ASTROLABE_CONTENT` at it (or name it `astrolabe-content` next to
the code), and replace the text. Every label, heading and button on the site comes from that folder.
