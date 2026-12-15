// Reads and validates pages/posts/post.yml of the content folder: the post page, and what every post shares wherever it
// shows (the lists, RSS). The settings of one post are in its front matter (src/content.config.ts), those of the post list page
// (/posts/) in pages/posts/page.yml (src/page-config.ts).
import { z } from 'astro/zod';
import postsRaw from '@content/pages/posts/post.yml?raw';
import { load } from './site';

const text = z.string();

// Category tree (categories in pages/posts/post.yml), in the order shown. key is the part of the path a post writes in
// category (security/ctf) and the /posts/ filter uses (?category=security/ctf); name is what visitors see.
// Any depth works; children is optional.
export type Category = { key: string; name: string; children?: Category[] };
const category: z.ZodType<Category> = z.lazy(() =>
  z.object({
    key: z.string().regex(/^[a-z0-9-]+$/, 'use only lowercase letters, digits and - (it is part of the category path)'),
    name: text.min(1),
    children: z.array(category).optional(),
  }),
);

// Every category path in tree order (security, security/ctf, ...) with the names along it. leaf: no subcategories,
// so posts may sit there (posts go only in the last level, like Naver blog)
export function categoryPaths(list: Category[], parent: { path: string; names: string[] } = { path: '', names: [] }) {
  const out: { path: string; names: string[]; leaf: boolean }[] = [];
  for (const c of list) {
    const node = { path: parent.path ? `${parent.path}/${c.key}` : c.key, names: [...parent.names, c.name], leaf: !c.children?.length };
    out.push(node, ...categoryPaths(c.children ?? [], node));
  }
  return out;
}

const categories = z
  .array(category)
  .min(1, 'add at least one category (every post needs one)')
  .superRefine((list, ctx) => {
    const paths = categoryPaths(list).map((c) => c.path);
    const twice = [...new Set(paths.filter((p, i) => paths.indexOf(p) !== i))];
    if (twice.length) ctx.addIssue({ code: 'custom', message: `the same key twice under one parent: ${twice.join(', ')}` });
  });

export const postSettings = load(
  'pages/posts/post.yml',
  postsRaw,
  z
    .object({
      // Language tags: tag name → language code; every post has exactly one
      langTags: z.record(z.string(), z.string()).refine((r) => Object.keys(r).length > 0, 'add at least one language tag'),
      // Symbol before every tag name
      tagPrefix: text,
      categories,
      // Before the updated date
      updatedLabel: text,
      // One post in a list (home, /posts/, search): lines of tags before the rest fold behind a "+N" button, and that
      // button's name for screen readers and on hover ({count} = how many)
      listItem: z.object({ tagLines: z.number().int().min(1), moreTags: text.min(1) }).strict(),
      // The post page. showDescription: under the title of every post, protected posts only, or none (an empty
      // description never shows)
      page: z
        .object({
          tocTitle: text,
          tocMin: z.number().int().min(0),
          prevLabel: text,
          nextLabel: text,
          showDescription: z.enum(['all', 'protected', 'none']),
        })
        .strict(),
      // Protected posts: the mark before the title and the lock screen text in place of the body
      protected: z.object({ mark: text, message: text, placeholder: text, button: text, working: text, error: text }).strict(),
    })
    .strict(),
);
