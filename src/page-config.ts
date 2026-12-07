// 화면 설정(screens/<화면>.md)과 페이지(pages/about/index.md 등)의 frontmatter(맨 위 --- 사이)를 읽어서 검사합니다.
// 모든 화면 공통 항목(title, description, tabTitle, ogImage)은 ''이면 site.yml 값을 씁니다.
import { getEntry, render } from 'astro:content';
import { z } from 'astro/zod';
import { site } from './site';

const text = z.string();

// 모든 화면에 공통인 덮어쓰기 항목
export const pageBase = z.object({
  title: text.default(''),
  description: text.default(''),
  tabTitle: text.default(''),
  ogImage: text.default(''),
  // 본문 모양: default(일반 글) 또는 cv(이력서: 표의 왼쪽 칸이 기간, 오른쪽 칸이 내용)
  layout: z.enum(['default', 'cv']).default('default'),
  // 이 화면 본문의 언어 (예: ko-KR). ''이면 site.yml의 locale
  lang: text.default(''),
  // 언어 전환 링크 (제목 위에 나옴). 예: [{ label: English, href: /about/, lang: en }, { label: 한국어, href: /about/ko/, lang: ko }]
  // lang을 적으면 검색엔진에 "서로 번역 관계"라고 알려요 (hreflang). 첫 번째가 기본 언어(x-default)
  languages: z.array(z.object({ label: text, href: text, lang: text.default('') })).default([]),
});

// 화면별 추가 항목
export const pageSchemas = {
  home: pageBase.extend({
    recent: z.object({ title: text, count: z.number().int().min(0), moreLabel: text, moreHref: text }),
  }),
  posts: pageBase.extend({
    empty: text,
    langTags: z.record(z.string(), z.string()).refine((r) => Object.keys(r).length > 0, '언어 태그를 하나 이상 적어 주세요'),
    post: z.object({
      updatedLabel: text,
      tocTitle: text,
      tocMin: z.number().int().min(0),
      prevLabel: text,
      nextLabel: text,
    }),
    // 보호글: 제목 옆 표시와 본문 자리의 잠금 화면 문구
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
    // 검색창 문구. ''이면 Pagefind 기본 문구
    ui: z.object({
      placeholder: text,
      clearLabel: text,
      searching: text,
      zeroResults: text,
      oneResult: text,
      manyResults: text,
      loadMore: text,
    }),
  }),
} as const;

type Name = keyof typeof pageSchemas;

// screens/ 에 있는 화면 설정 이름. 이 이름은 페이지가 아니라 화면 설정에서 읽어요.
export const SCREENS: string[] = [...Object.keys(pageSchemas), '404'];

// 화면 이름이면 screens/<name>.md, 아니면 페이지(pages/<name>/index.md 등)를 읽어 설정과 본문을 돌려줌.
// 파일이 없거나 항목이 빠지면 빌드 오류.
export async function getPage<N extends Name | (string & {})>(name: N) {
  const isScreen = SCREENS.includes(name);
  const entry = isScreen ? await getEntry('screens', name) : await getEntry('pages', name);
  if (!entry) {
    throw new Error(isScreen ? `screens/${name}.md가 없어요 (내용 폴더 안). 이 화면의 설정과 문구를 담는 파일이에요.` : `페이지 /${name}/ 의 파일이 없어요.`);
  }
  const file = entry.filePath ?? name;
  const schema = (isScreen && (pageSchemas as Record<string, z.ZodType>)[name]) || pageBase;
  const result = schema.safeParse(entry.data);
  if (!result.success) {
    const issues = result.error.issues.map((i) => `  - ${i.path.join('.') || '(전체)'}: ${i.message}`).join('\n');
    throw new Error(`${file} 맨 위 설정이 잘못됐거나 빠졌어요:\n${issues}`);
  }
  type Data = N extends Name ? z.infer<(typeof pageSchemas)[N]> : z.infer<typeof pageBase>;
  const data = result.data as Data;
  // 본문에 메모(<!-- -->)만 있으면 소개글이 없는 것으로 봄
  const hasBody = Boolean(entry.body?.replace(/<!--[\s\S]*?-->/g, '').trim());
  const Body = hasBody ? (await render(entry)).Content : null;
  return { entry, data, Body };
}

// BaseLayout(BaseHead)에 넘길 값: 화면 제목, 설명, 탭 제목, 미리보기 이미지 (비면 site.yml)
export const headProps = (d: z.infer<typeof pageBase>, fallbackTitle = site.title) => ({
  title: d.title || fallbackTitle,
  description: d.description || site.description,
  tabTitle: d.tabTitle,
  ogImage: d.ogImage || site.ogImage,
  lang: d.lang,
});
