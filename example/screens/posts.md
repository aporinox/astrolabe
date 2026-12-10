---
# Post list (/posts/) and post pages (/posts/<number>/).
# Text below the closing --- is shown under the list title. (Empty = nothing)
# ── Shared by every screen (empty = default) ──
# title       Heading at the top, and tab title ("title | site name")
# description Search results and link previews. '' uses description in site.yml
# tabTitle    Sets the whole tab title. '' follows the rule above
# ogImage     Link preview image (a path in static/). '' uses ogImage in site.yml

title: Posts
description: ''
tabTitle: ''
ogImage: ''

empty: No posts yet.           # Shown when there are no posts (also in the home recent list)

# Language tags: every post must have exactly one of these in its tags (none or two fails the build).
# The tag sets the post's language (lang) for search engines and screen readers.
# Left = tag name, right = language code. They are uploaded to velog like any other tag.
# npm run new puts the first one into a new post.
langTags:
  lang-korean: ko-KR
  lang-english: en-US

# Post page (/posts/<number>/)
post:
  updatedLabel: Updated        # "· Updated <date>" next to the post date
  tocTitle: Contents           # Table of contents heading (pinned on the right on wide screens)
  tocMin: 2                    # Show a table of contents only with at least this many headings (##, ###). 0 = never
  prevLabel: ← Previous        # Link below the post: the post written before this one
  nextLabel: Next →            # Link below the post: the post written after this one
  showDescription: all         # Description under the post title: all (every post), protected (protected posts only), none

# Protected posts (visibility: protected). Title, date, tags, description and cover stay public; only the body is locked
protected:
  mark: 🔒                     # Shown before a protected post's title (lists, tags, post page, previous/next links)
  message: This post is protected. Open it with the link or key you were given.  # Shown where the body would be
  placeholder: Key             # Placeholder of the key field (also read by screen readers)
  button: Open                 # Button after typing the key
  working: Opening…            # Button text while the key is checked (takes about a second)
  error: That key does not open this post.  # Shown when the key is wrong
---

Sample posts that show the features of Astrolabe.
