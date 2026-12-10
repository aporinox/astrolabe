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

// Extra fields per screen
export const pageSchemas = {
  home: pageBase.extend({
    recent: z.object({ title: text, count: z.number().int().min(0), moreLabel: text, moreHref: text }),
  }),
  posts: pageBase.extend({
    empty: text,
    langTags: z.record(z.string(), z.string()).refine((r) => Object.keys(r).length > 0, 'add at least one language tag'),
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
  tags: pageBase.extend({
    empty: text,
    prefix: text,
    tagPage: z.object({ title: text, description: text, backLabel: text }),
  }),
  search: pageBase.extend({
    devNotice: text,
    // Mark between the title, description, date and tags and the body in search excerpts. '' = Pagefind's period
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
