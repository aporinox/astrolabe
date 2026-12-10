---
# Search (/search/). Searches the title, description, tags and body of posts (protected posts: all but the body). Pages such as About are not searched.
# The search index is made by the build (npm run build). It does not work in npm run dev.
# Text below the closing --- is shown under the title. (Empty = nothing)
# ── Shared by every screen (empty = default) ──
# title       Heading at the top, and tab title ("title | site name")
# description Search results and link previews. '' uses description in site.yml
# tabTitle    Sets the whole tab title. '' follows the rule above
# ogImage     Link preview image (a path in static/). '' uses ogImage in site.yml

title: Search
description: ''
tabTitle: ''
ogImage: ''

devNotice: Search works after a build, in npm run preview:example.  # Shown only in npm run dev
excerptSeparator: '|'          # In the text under each result: between the title, description, date and tags, and body ('' = a period)

# Search box text. '' uses the default text of the search tool (Pagefind), in the site language.
# [SEARCH_TERM] becomes the search words, [COUNT] the number of results.
ui:
  placeholder: Search posts    # Faint text inside the box (default: Search)
  searchLabel: Search posts    # Name of the search box, read by screen readers (default: Search this site)
  searching: ''                # While searching (default: Searching for [SEARCH_TERM]...)
  zeroResults: ''              # No results (default: No results for [SEARCH_TERM])
  oneResult: ''                # One result (default: [COUNT] result for [SEARCH_TERM])
  manyResults: ''              # Several results (default: [COUNT] results for [SEARCH_TERM])
  loadMore: ''                 # Load more button (default: Load more results)
---
