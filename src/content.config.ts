import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { parsePostName, postNameError } from './post-files.mjs';
import { contentUrl } from './content-dir.mjs';

// 글: posts/<번호>-<메모>/index.md (글 하나에 폴더 하나. 이미지·cover.png도 같은 폴더)
// 글 주소(URL)는 번호만 씁니다: 001-사이트-제작-후기 → /posts/1/  (이름 규칙은 src/post-files.mjs)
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
    // protected: 보호글. 제목·날짜·태그·설명·썸네일은 공개, 본문만 키가 있어야 열림 (scripts/protect.mjs)
    visibility: z.enum(['public', 'protected']).default('public'),
    // 보호글의 키. npm run share -- <번호> 가 만들어 넣어요 (직접 정해도 됨). 사이트·velog에는 나가지 않아요
    key: z.string().min(1).optional(),
    title: z.string(),
    description: z.string().default(''),
    pubDate: z.coerce.date(),
    updatedDate: z.coerce.date().optional(),
    tags: z.array(z.string()).default([]),
    draft: z.boolean().default(false),
    // false면 RSS 피드에 넣지 않음
    rss: z.boolean().default(true),
    // false면 velog에 올리지 않음, private면 velog에 비공개 글로 올림 (나만 보임)
    velog: z.union([z.boolean(), z.literal('private')]).default(true),
    // false면 이 글에 댓글 창을 안 보여 줌
    comments: z.boolean().default(true),
    // velog 글 주소를 직접 정할 때 (없으면 폴더 이름의 메모 부분)
    velogSlug: z.string().optional(),
    // 썸네일은 글 폴더에 cover.png(jpg·jpeg·webp)를 넣으면 자동이에요 (링크 미리보기, 글 목록, 글 맨 위, velog).
    // 다른 이미지를 쓰고 싶을 때만 ogImage (cover보다 우선):
    //   ./사진.png    → 글 폴더 안의 이미지 (경로가 틀리면 빌드 오류)
    //   /og-공용.png  → static/ 안의 파일
    ogImage: z.union([z.string().startsWith('/'), image()]).optional(),
    // false면 썸네일을 글 맨 위에 보여 주지 않음 (링크 미리보기·목록·velog 썸네일은 그대로)
    showCover: z.boolean().default(true),
    // velog 썸네일을 따로 정할 때 (전체 주소)
    velogThumbnail: z.string().url().optional(),
  }).refine((d) => d.visibility !== 'protected' || d.key, {
    path: ['key'],
    message: '보호글(visibility: protected)에는 key가 있어야 해요. 터미널에서 npm run share -- <글 번호> 를 실행하세요.',
  }),
});

// 화면 설정: screens/<이름>.md (home, posts, tags, search, 404). 그 화면의 설정·문구.
const screens = defineCollection({
  loader: glob({ base: contentUrl('screens'), pattern: '*.{md,mdx}' }),
  schema: z.looseObject({}),
});

// 페이지: pages/<폴더>/index.md → /<폴더>/, pages/<폴더>/<이름>.md → /<폴더>/<이름>/
//   예: about/index.md → /about/, about/ko.md → /about/ko/
// 글처럼 페이지 하나에 폴더 하나. pages/ 바로 아래 파일은 페이지가 되지 않아요.
// 항목 검사는 src/page-config.ts에서 합니다.
const pages = defineCollection({
  loader: glob({
    base: contentUrl('pages'),
    pattern: '*/**/*.{md,mdx}',
    generateId: ({ entry }) => entry.replace(/\.mdx?$/, '').replace(/\/index$/, ''),
  }),
  schema: z.looseObject({}),
});

export const collections = { posts, screens, pages };
