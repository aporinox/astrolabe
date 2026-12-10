// 설정 파일을 읽어서 검사합니다. 값은 전부 내용 폴더(src/content-dir.mjs) 안의 파일에서 바꾸세요.
//   site.yml            모든 페이지 공통 (기본 정보, 상단, 하단)
//   settings/<기능>.yml  RSS, robots, 댓글, 통계, velog, 검색엔진 인증
//   (화면별 설정은 screens/<화면>.md, 페이지는 pages/<폴더>/index.md → src/page-config.ts)
// 여기에는 기본 문구를 두지 않습니다. 항목이 빠지면 빌드가 어느 파일의 어느 항목인지 알려줘요.
// 설정 파일의 덮어쓰기 항목(url, title 등)이 ''이면 site.yml 값을 씁니다.
import { parse } from 'yaml';
import { z } from 'astro/zod';
import siteRaw from '@content/site.yml?raw';
import rssRaw from '@content/settings/rss.yml?raw';
import robotsRaw from '@content/settings/robots.yml?raw';
import commentsRaw from '@content/settings/comments.yml?raw';
import analyticsRaw from '@content/settings/analytics.yml?raw';
import searchEnginesRaw from '@content/settings/search-engines.yml?raw';

const text = z.string();
const link = z.object({ label: text, href: text });

export function load<T extends z.ZodType>(file: string, raw: string, schema: T): z.infer<T> {
  const result = schema.safeParse(parse(raw) ?? {});
  if (!result.success) {
    const issues = result.error.issues.map((i) => `  - ${i.path.join('.') || '(전체)'}: ${i.message}`).join('\n');
    throw new Error(`${file} 값이 잘못됐거나 빠졌어요:\n${issues}`);
  }
  return result.data;
}

// ── 모든 페이지 공통 ──
export const site = load(
  'site.yml',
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
    // searchLabel·themeLabel = 화면 낭독기가 읽는 버튼 이름, searchTitle·themeTitle = 마우스를 올렸을 때 뜨는 말풍선 ('' = 없음)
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

// ''이면 site.yml 값
const or = (value: string, fallback: string) => value || fallback;

// ── RSS (/rss.xml) ──
const rssFile = load(
  'settings/rss.yml',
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
  'settings/robots.yml',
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

// ── 댓글 (giscus) ──
const commentsFile = load(
  'settings/comments.yml',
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

// ── 방문자 통계 ──
export const analytics = load('settings/analytics.yml', analyticsRaw, z.object({ goatcounter: text, google: text }));

// ── 검색엔진 인증 ──
export const searchEngines = load('settings/search-engines.yml', searchEnginesRaw, z.object({ google: text, naver: text }));

// "{tag}" 같은 자리를 채움
export const fill = (template: string, values: Record<string, string | number>) =>
  template.replace(/\{(\w+)\}/g, (m, key) => (key in values ? String(values[key]) : m));
