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
langTags:
  korean: ko-KR
  english: en-US

# Post page (/posts/<number>/)
post:
  updatedLabel: Updated        # "· Updated <date>" next to the post date
  tocTitle: Contents           # Table of contents heading (pinned on the right on wide screens)
  tocMin: 2                    # Show a table of contents only with at least this many headings (##, ###). 0 = never
  prevLabel: ← Previous        # Link below the post: the post written before this one
  nextLabel: Next →            # Link below the post: the post written after this one
---

Sample posts that show the features of Astrolabe.
