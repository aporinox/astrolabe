// Reads and validates the settings files. Every value is changed in the content folder (src/content-dir.mjs).
//   common/site.yml                shared by every page (basics, header, footer)
//   common/settings/<feature>.yml  RSS, robots, comments, analytics, velog, search engine verification
//   (the post page and what every post shares: pages/posts/post.yml → src/post-settings.ts;
//   page settings: pages/<folder>/page.yml → src/page-config.ts)
// No default text lives here. A missing field fails the build with the file and the field name.
// Override fields in settings files (url, title, ...) use the common/site.yml value when ''.
import { parse } from 'yaml';
import { z } from 'astro/zod';
import siteRaw from '@content/common/site.yml?raw';
import rssRaw from '@content/common/settings/rss.yml?raw';
import robotsRaw from '@content/common/settings/robots.yml?raw';
import commentsRaw from '@content/common/settings/comments.yml?raw';
import analyticsRaw from '@content/common/settings/analytics.yml?raw';
import searchEnginesRaw from '@content/common/settings/search-engines.yml?raw';

const text = z.string();
const link = z.object({ label: text, href: text });

export function load<T extends z.ZodType>(file: string, raw: string, schema: T): z.infer<T> {
  const result = schema.safeParse(parse(raw) ?? {});
  if (!result.success) {
    const issues = result.error.issues.map((i) => `  - ${i.path.join('.') || '(whole file)'}: ${i.message}`).join('\n');
    throw new Error(`${file}: values are wrong or missing:\n${issues}`);
  }
  return result.data;
}

// ── Shared by every page ──
export const site = load(
  'common/site.yml',
  siteRaw,
  z.object({
    url: z.string().url(),
    title: text,
    description: text,
    author: text,
    authorUrl: text,
    locale: text,
    favicon: text,
    ogImage: text,
    // searchLabel, themeLabel = button names read by screen readers; searchTitle, themeTitle = tooltips on hover ('' = none)
    header: z.object({
      logoLabel: text,
      menu: z.array(link),
      searchLabel: text,
      searchTitle: text,
      themeLabel: text,
      themeTitle: text,
    }),
    footer: z.object({ tagline: text, copyright: text, links: z.array(link) }),
    view: z.object({ pcLabel: text, mobileLabel: text, pcWidth: z.number().int().min(320) }),
    languageSwitch: z.object({ label: text }),
    codeCopy: z.object({ label: text, doneLabel: text }),
  }),
);

// '' → the common/site.yml value
const or = (value: string, fallback: string) => value || fallback;

// ── RSS (/rss.xml) ──
const rssFile = load(
  'common/settings/rss.yml',
  rssRaw,
  z.object({
    url: text,
    title: text,
    description: text,
    locale: text,
    limit: z.number().int().min(0),
    fullContent: z.boolean(),
  }),
);
export const rss = {
  ...rssFile,
  url: or(rssFile.url, site.url),
  title: or(rssFile.title, site.title),
  description: or(rssFile.description, site.description),
  locale: or(rssFile.locale, site.locale),
};

// ── robots.txt ──
const robotsFile = load(
  'common/settings/robots.yml',
  robotsRaw,
  z.object({
    url: text,
    sitemap: z.boolean(),
    rules: z.array(
      z.object({
        userAgent: text,
        allow: z.array(text).default([]),
        disallow: z.array(text).default([]),
      }),
    ),
  }),
);
export const robots = { ...robotsFile, url: or(robotsFile.url, site.url) };

// ── Comments (giscus) ──
const commentsFile = load(
  'common/settings/comments.yml',
  commentsRaw,
  z.object({
    repo: text,
    repoId: text,
    category: text,
    categoryId: text,
    locale: text,
    inputPosition: z.enum(['top', 'bottom']),
  }),
);
export const comments = {
  ...commentsFile,
  locale: or(commentsFile.locale, site.locale.split('-')[0]),
  enabled: Boolean(commentsFile.repo && commentsFile.repoId && commentsFile.category && commentsFile.categoryId),
};

// ── Analytics ──
export const analytics = load('common/settings/analytics.yml', analyticsRaw, z.object({ goatcounter: text, google: text }));

// ── Search engine verification ──
export const searchEngines = load('common/settings/search-engines.yml', searchEnginesRaw, z.object({ google: text, naver: text }));

// Fills placeholders such as "{tag}"
export const fill = (template: string, values: Record<string, string | number>) =>
  template.replace(/\{(\w+)\}/g, (m, key) => (key in values ? String(values[key]) : m));
