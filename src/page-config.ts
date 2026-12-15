// Reads and validates the page settings: pages/<folder>/page.yml holds a page's settings and short text (labels,
// buttons, messages); the .md files next to it hold only the body (no front matter).
// The fields shared by every page (title, description, tabTitle, ogImage) use the common/site.yml value when ''.
import { getCollection, render } from 'astro:content';
import { z } from 'astro/zod';
import { load, site } from './site';

const text = z.string();

// Fields shared by every page, built-in or not
const shared = {
  title: text.default(''),
  description: text.default(''),
  tabTitle: text.default(''),
  ogImage: text.default(''),
};
const layout = z.enum(['default', 'cv']);

// Built-in pages (home, posts, search, 404): screens the code builds. Only index.md (optional) is read as their body.
const screenBase = z.object(shared).strict();

// Other pages: pages/<folder>/index.md → /<folder>/, pages/<folder>/<name>.md → /<folder>/<name>/
export const pageBase = z
  .object({
    ...shared,
    // Body layout: default, or cv (a CV: the left table column is the period, the right one the details)
    layout: layout.default('default'),
    // Language versions, in this order above the title. file is a .md file in the folder; lang is its language
    // (e.g. ko-KR), for its body and for search engines (hreflang; the first is x-default)
    languages: z.array(z.object({ file: text.regex(/\.mdx?$/, 'a .md file in this folder'), label: text.min(1), lang: text.min(1) }).strict()).default([]),
    // Values for one file of the folder that differ from the ones above (e.g. a Korean title for ko.md)
    files: z.record(text, z.object({ ...shared, layout }).partial().strict()).default({}),
  })
  .strict();

// Category tree (categories in pages/posts/page.yml), in the order shown. key is the part of the path a post writes in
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

// Extra fields per built-in page
export const pageSchemas = {
  home: screenBase.extend({
    recent: z.object({ title: text, count: z.number().int().min(0), moreLabel: text, moreHref: text }),
  }),
  posts: screenBase.extend({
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
  search: screenBase.extend({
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

// Built-in pages: their folder names in pages/ and their addresses
export const BUILT_IN: Record<string, string> = { home: '/', posts: '/posts/', search: '/search/', '404': '/404/' };

// pages/<folder>/page.yml of every folder, as text (@content = the content folder, src/content-dir.mjs)
const settingsFiles = import.meta.glob<string>('@content/pages/*/page.yml', { query: '?raw', import: 'default', eager: true });
const settingsText: Record<string, string> = Object.fromEntries(
  Object.entries(settingsFiles).map(([path, raw]) => [path.match(/pages\/([^/]+)\/page\.yml$/)![1], raw]),
);

// A body file's path inside its folder: about/ko → ko.md (from the file itself, so .mdx works too)
const fileOf = (entry: { id: string; filePath?: string }) => {
  const folder = entry.id.split('/')[0];
  return (entry.filePath ?? '').replace(/\\/g, '/').split(`pages/${folder}/`).pop()!;
};
const bodyFiles = async (folder: string) => (await getCollection('pages')).filter((p) => p.id.split('/')[0] === folder);

type Settings = z.infer<typeof pageBase>;
const checked = new Map<string, Settings | z.infer<typeof screenBase>>();

// Reads and checks pages/<folder>/page.yml and the body files next to it, once per folder
async function settingsOf(folder: string) {
  if (checked.has(folder)) return checked.get(folder)!;
  const file = `pages/${folder}/page.yml`;
  const raw = settingsText[folder];
  if (raw === undefined) {
    throw new Error(`${file} is missing (in the content folder). It holds the settings and text of ${BUILT_IN[folder] ?? `/${folder}/`}.`);
  }
  const builtIn = folder in BUILT_IN;
  const schema = (pageSchemas as Record<string, z.ZodType>)[folder] ?? (builtIn ? screenBase : pageBase);
  const data = load(file, raw, schema) as Settings;
  const files = (await bodyFiles(folder)).map(fileOf);
  if (builtIn) {
    const extra = files.filter((f) => f !== 'index.md' && f !== 'index.mdx');
    if (extra.length) throw new Error(`pages/${folder}/: a built-in page has only index.md as its body. Remove or rename: ${extra.join(', ')}`);
  } else {
    if (!files.some((f) => /^index\.mdx?$/.test(f))) throw new Error(`pages/${folder}/ needs an index.md (the body of /${folder}/).`);
    const unknown = [...data.languages.map((l) => l.file), ...Object.keys(data.files)].filter((f) => !files.includes(f));
    if (unknown.length) throw new Error(`${file}: no such file in pages/${folder}/: ${[...new Set(unknown)].join(', ')}`);
  }
  checked.set(folder, data);
  return data;
}

// The pages other than the built-in ones, for the [...page] route. A folder that also has a page.yml but no body
// fails in settingsOf.
export async function otherPages() {
  const folders = new Set([...Object.keys(settingsText), ...(await getCollection('pages')).map((p) => p.id.split('/')[0])]);
  for (const folder of folders) if (!(folder in BUILT_IN)) await settingsOf(folder);
  return (await getCollection('pages')).filter((p) => !(p.id.split('/')[0] in BUILT_IN));
}

// The address of a body file: about + ko.md → /about/ko/, about + index.md → /about/
const hrefOf = (folder: string, file: string) => `/${`${folder}/${file.replace(/\.mdx?$/, '')}`.replace(/\/index$/, '')}/`;

// Reads a page by its address without slashes (home, posts, about, about/ko) and returns its settings and body.
// A missing file or field fails the build.
export async function getPage<N extends Name | (string & {})>(name: N) {
  const folder = name.split('/')[0];
  const settings = await settingsOf(folder);
  // Looked up in the list, not with getEntry, which warns when a built-in page has no body
  const entry = (await getCollection('pages')).find((p) => p.id === name);
  if (!entry && !(folder in BUILT_IN)) throw new Error(`The body of page /${name}/ is missing.`);
  const file = entry ? fileOf(entry) : 'index.md';
  let page;
  if (!(folder in BUILT_IN)) {
    const { languages, files, ...rest } = settings as Settings;
    page = {
      ...rest,
      ...files[file],
      lang: languages.find((l) => l.file === file)?.lang ?? '',
      languages: languages.map((l) => ({ label: l.label, href: hrefOf(folder, l.file), lang: l.lang })),
    };
  } else {
    page = { ...settings, lang: '' };
  }
  type Data = (N extends Name ? z.infer<(typeof pageSchemas)[N]> : Omit<Settings, 'languages' | 'files'> & { languages: { label: string; href: string; lang: string }[] }) & { lang: string };
  const data = page as Data;
  // A body with only memos (<!-- -->) counts as no body
  const hasBody = Boolean(entry?.body?.replace(/<!--[\s\S]*?-->/g, '').trim());
  const Body = entry && hasBody ? (await render(entry)).Content : null;
  return { entry, data, Body };
}

// Values for BaseLayout (BaseHead): screen title, description, tab title, preview image (empty → common/site.yml)
export const headProps = (d: z.infer<typeof screenBase> & { lang: string }, fallbackTitle = site.title) => ({
  title: d.title || fallbackTitle,
  description: d.description || site.description,
  tabTitle: d.tabTitle,
  ogImage: d.ogImage || site.ogImage,
  lang: d.lang,
});
