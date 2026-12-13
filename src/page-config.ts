// Reads and validates the front matter of screen settings (screens/<screen>.md) and pages (pages/about/index.md etc.).
// The fields shared by every screen (title, description, tabTitle, ogImage) use the site.yml value when ''.
import { getEntry, render } from 'astro:content';
import { z } from 'astro/zod';
import { site } from './site';

const text = z.string();

// Override fields shared by every screen
export const pageBase = z.object({
  title: text.default(''),
  description: text.default(''),
  tabTitle: text.default(''),
  ogImage: text.default(''),
  // Body layout: default, or cv (a CV: the left table column is the period, the right one the details)
  layout: z.enum(['default', 'cv']).default('default'),
  // Language of this screen's body (e.g. ko-KR). '' uses locale in site.yml
  lang: text.default(''),
  // Language switch links (above the title). e.g. [{ label: English, href: /about/, lang: en }, { label: 한국어, href: /about/ko/, lang: ko }]
  // With lang set, search engines are told the pages are translations of each other (hreflang). The first is x-default
  languages: z.array(z.object({ label: text, href: text, lang: text.default('') })).default([]),
});

// Category tree (categories in screens/posts.md), in the order shown. key is the part of the path a post writes in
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

// Extra fields per screen
export const pageSchemas = {
  home: pageBase.extend({
    recent: z.object({ title: text, count: z.number().int().min(0), moreLabel: text, moreHref: text }),
  }),
  posts: pageBase.extend({
    empty: text,
    langTags: z.record(z.string(), z.string()).refine((r) => Object.keys(r).length > 0, 'add at least one language tag'),
    // Symbol before every tag name (post list, post page, tag filter)
    tagPrefix: text,
    categories,
    // The sidebar, selected filters, result count and page numbers on /posts/ ({name}, {count}, {page} are filled in)
    list: z.object({
      perPage: z.number().int().min(1),
      filtersLabel: text.min(1),
      categoriesTitle: text.min(1),
      allLabel: text.min(1),
      expandLabel: text,
      tagsTitle: text.min(1),
      // How many lines of tags show before the rest fold behind the "more" button: above the list on narrower
      // screens, and in the sidebar on screens 1280px and wider
      tagLinesNarrow: z.number().int().min(1),
      tagLinesWide: z.number().int().min(1),
      // The button that folds out the other tags ({count} = how many), and folds them back
      moreTags: text.min(1),
      lessTags: text.min(1),
      // Above the list: the screen-reader name of a selected tag's ✕ chip ({name} = the tag) and the link that
      // removes every selected tag (shown with two or more)
      removeLabel: text.min(1),
      clearLabel: text.min(1),
      countOne: text,
      countMany: text,
      noMatch: text,
      // Above the list when the address names a category or tag that does not exist (an old link after a rename);
      // it is dropped and the rest is shown ({name} = what was asked for)
      unknownCategory: text.min(1),
      unknownTag: text.min(1),
      pagesLabel: text,
      pageLabel: text,
      prevLabel: text.min(1),
      nextLabel: text.min(1),
    }),
    post: z.object({
      updatedLabel: text,
      tocTitle: text,
      tocMin: z.number().int().min(0),
      prevLabel: text,
      nextLabel: text,
      // Description under the post title: every post, protected posts only, or none (empty descriptions never show)
      showDescription: z.enum(['all', 'protected', 'none']),
    }),
    // Protected posts: the mark before the title and the lock screen text in place of the body
    protected: z.object({
      mark: text,
      message: text,
      placeholder: text,
      button: text,
      working: text,
      error: text,
    }),
  }),
  search: pageBase.extend({
    devNotice: text,
    // Mark between the description, the date and tags, and the body in search excerpts. '' = Pagefind's period
    excerptSeparator: text,
    // Search box text. '' uses Pagefind's default
    ui: z.object({
      placeholder: text,
      searchLabel: text,
      searching: text,
      zeroResults: text,
      oneResult: text,
      manyResults: text,
      loadMore: text,
    }),
  }),
} as const;

type Name = keyof typeof pageSchemas;

// Names of the screen settings in screens/. These are read from screens, never from pages.
export const SCREENS: string[] = [...Object.keys(pageSchemas), '404'];

// Reads screens/<name>.md for a screen name, otherwise the page (pages/<name>/index.md etc.), and returns its
// settings and body. A missing file or field fails the build.
export async function getPage<N extends Name | (string & {})>(name: N) {
  const isScreen = SCREENS.includes(name);
  const entry = isScreen ? await getEntry('screens', name) : await getEntry('pages', name);
  if (!entry) {
    throw new Error(isScreen ? `screens/${name}.md is missing (in the content folder). It holds this screen's settings and text.` : `The file of page /${name}/ is missing.`);
  }
  const file = entry.filePath ?? name;
  const schema = (isScreen && (pageSchemas as Record<string, z.ZodType>)[name]) || pageBase;
  const result = schema.safeParse(entry.data);
  if (!result.success) {
    const issues = result.error.issues.map((i) => `  - ${i.path.join('.') || '(whole file)'}: ${i.message}`).join('\n');
    throw new Error(`${file}: front matter values are wrong or missing:\n${issues}`);
  }
  type Data = N extends Name ? z.infer<(typeof pageSchemas)[N]> : z.infer<typeof pageBase>;
  const data = result.data as Data;
  // A body with only memos (<!-- -->) counts as no intro text
  const hasBody = Boolean(entry.body?.replace(/<!--[\s\S]*?-->/g, '').trim());
  const Body = hasBody ? (await render(entry)).Content : null;
  return { entry, data, Body };
}

// Values for BaseLayout (BaseHead): screen title, description, tab title, preview image (empty → site.yml)
export const headProps = (d: z.infer<typeof pageBase>, fallbackTitle = site.title) => ({
  title: d.title || fallbackTitle,
  description: d.description || site.description,
  tabTitle: d.tabTitle,
  ogImage: d.ogImage || site.ogImage,
  lang: d.lang,
});
