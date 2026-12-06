---
# Tag list (/tags/) and tag pages (/tags/<tag>/).
# Text below the closing --- is shown under the tag list title. (Empty = nothing)
# ── Shared by every screen (empty = default) ──
# title       Heading at the top, and tab title ("title | site name")
# description Search results and link previews. '' uses description in site.yml
# tabTitle    Sets the whole tab title. '' follows the rule above
# ogImage     Link preview image (a path in static/). '' uses ogImage in site.yml

title: Tags
description: ''
tabTitle: ''
ogImage: ''

empty: No tags yet.            # Shown when there are no tags
prefix: '#'                    # Symbol before every tag name (on every screen)

# Tag page (/tags/<tag>/). {tag} becomes the tag name
tagPage:
  title: '#{tag}'
  description: ''
  backLabel: ← All tags        # Link above the title (goes to /tags/). '' hides it
---
