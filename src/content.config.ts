import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { parsePostName, postNameError } from './post-files.mjs';
import { contentUrl } from './content-dir.mjs';

// Posts: posts/<number>-<memo>/index.md (one folder per post; images and cover.png sit in the same folder)
// The address uses the number only: 001-building-this-site → /posts/1/  (naming rules in src/post-files.mjs)
const posts = defineCollection({
  loader: glob({
    base: contentUrl('posts'),
    pattern: '*/index.{md,mdx}',
    generateId: ({ entry }) => {
      const name = entry.replace(/\/index\.mdx?$/, '');
      const parsed = parsePostName(name);
      if (!parsed) throw new Error(postNameError(name));
      return String(parsed.number);
    },
  }),
  schema: ({ image }) => z.object({
    // protected: title, date, tags, description and thumbnail stay public; the body needs the key (scripts/protect.mjs)
    visibility: z.enum(['public', 'protected']).default('public'),
    // Key of a protected post, added by npm run share -- <number> (or chosen by hand). Never sent to the site or velog
    key: z.string().min(1).optional(),
    title: z.string(),
    description: z.string().default(''),
    pubDate: z.coerce.date(),
    updatedDate: z.coerce.date().optional(),
    // The post's category: a path of keys in categories of pages/posts/post.yml, e.g. security/ctf (required; a path
    // that is not in the tree fails the build, checked in getPosts in src/utils.ts)
    category: z.string().min(1),
    tags: z.array(z.string()).default([]),
    draft: z.boolean().default(false),
    // false: left out of the RSS feed
    rss: z.boolean().default(true),
    // false: not synced to velog; private: synced as a private velog post (only the owner sees it)
    velog: z.union([z.boolean(), z.literal('private')]).default(true),
    // false: no comment box on this post
    comments: z.boolean().default(true),
    // Sets the velog address by hand (default: the memo part of the folder name)
    velogSlug: z.string().optional(),
    // The thumbnail is automatic with a cover.png (jpg, jpeg, webp) in the post folder (link preview, post list,
    // top of the post, velog). ogImage only to use another image (it wins over the cover):
    //   ./photo.png      → an image in the post folder (a wrong path fails the build)
    //   /og-shared.png   → a file in static/
    ogImage: z.union([z.string().startsWith('/'), image()]).optional(),
    // false: no thumbnail at the top of the post (link preview, list and velog thumbnail stay)
    showCover: z.boolean().default(true),
    // A separate velog thumbnail (full address)
    velogThumbnail: z.string().url().optional(),
  }).refine((d) => d.visibility !== 'protected' || d.key, {
    path: ['key'],
    message: 'A protected post (visibility: protected) needs a key. Run npm run share -- <post number> in a terminal.',
  }),
});

// Page bodies: pages/<folder>/index.md → /<folder>/, pages/<folder>/<name>.md → /<folder>/<name>/
//   e.g. about/index.md → /about/, about/ko.md → /about/ko/. Built-in pages (home, posts, search, 404) have only an
//   optional index.md. One folder per page, like posts; files directly in pages/ are not read.
// The settings are in pages/<folder>/page.yml (read and checked in src/page-config.ts), so a body has no front matter.
const pages = defineCollection({
  loader: glob({
    base: contentUrl('pages'),
    pattern: '*/**/*.{md,mdx}',
    generateId: ({ entry }) => entry.replace(/\.mdx?$/, '').replace(/\/index$/, ''),
  }),
  schema: z.looseObject({}).refine((d) => Object.keys(d).length === 0, {
    message: 'a page body has no front matter: move these values to page.yml in the same folder',
  }),
});

export const collections = { posts, pages };
