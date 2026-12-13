---
# Post list (/posts/) and post pages (/posts/<number>/).
# /posts/ lists every post and filters them by a category and any number of tags, all of which a post must have
# (/posts/?category=guides/writing&tag=astro&tag=markdown&page=2). The categories and tags are in a sidebar.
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

tagPrefix: '#'                 # Symbol before every tag name (post list, post page, tag filter)

# Categories, in the order shown in the sidebar of /posts/. Every post needs one: category: guides/writing in its front matter
# (a path of keys from the top). Posts go only in the last level, a category with no subcategories (notes, guides/writing),
# like a Naver blog. A missing or unknown category, or one with subcategories, fails the build.
#   key       part of the path (lowercase letters, digits, -). Changing it changes the path in every post
#   name      shown to visitors
#   children  subcategories (optional). A category with subcategories shows all their posts
# Categories with no posts are shown too, dimmed. With tags picked, counts read "matching / all". npm run new puts the first last-level one into a new post (guides/writing).
# Any depth works; this example goes three levels deep (Guides > Features > Privacy).
categories:
  - key: guides
    name: Guides
    children:
      - key: writing
        name: Writing
      - key: features
        name: Features
        children:
          - key: privacy
            name: Privacy
          - key: search
            name: Search
  - key: notes
    name: Notes
  - key: projects             # No posts yet, so it shows 0 in the sidebar
    name: Projects

# Sidebar, selected filters and page numbers on /posts/. {name}, {count} and {page} are filled in
list:
  perPage: 5                   # Posts per page (small here so the example shows page numbers)
  filtersLabel: Categories and tags  # Narrow screens: the title of the folded sidebar, and the screen-reader name of the small ▴ button on the right of the Categories title that folds it (open at first)
  categoriesTitle: Categories  # Heading of the category tree in the sidebar
  allLabel: All posts          # First item of the category tree: every post
  expandLabel: 'Subcategories of {name}'  # Read by screen readers on the ▸ that folds a category open
  tagsTitle: Tags              # Heading of the tag list in the sidebar
  tagLinesNarrow: 3            # Lines of tags shown at first above the list (narrower screens), the button included
  tagLinesWide: 3              # The same in the sidebar on screens 1280px and wider (kept small here so the
                               # few example tags still fold; a real site with many tags might use 10)
  moreTags: 'More tags ({count})'  # Button under the tags that folds out the rest ({count} = how many)
  lessTags: Fewer tags         # The same button once they are shown
  removeLabel: 'Remove {name}' # Read by screen readers on a selected tag's ✕ chip above the list ({name} = the tag)
  clearLabel: Clear tags       # Link after the chips that removes every selected tag (shown with two or more)
  countOne: '{count} post'     # Number of matching posts (all posts when nothing is selected), above the list
  countMany: '{count} posts'
  noMatch: No posts match these filters.  # When the filters match nothing
  unknownCategory: 'There is no category "{name}" (it may have been renamed), so posts of every category are shown.'  # Above the list when a link names a category that does not exist
  unknownTag: 'There is no tag {name} (it may have been renamed), so it was left out.'  # The same for tags ({name} = the tags, with tagPrefix)
  pagesLabel: Pages            # Name of the page numbers, read by screen readers
  pageLabel: 'Page {page}'     # Each page number, read by screen readers
  prevLabel: ← Previous        # Link to the previous page
  nextLabel: Next →            # Link to the next page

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
