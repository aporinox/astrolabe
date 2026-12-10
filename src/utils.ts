import { getCollection, type CollectionEntry } from 'astro:content';
import { site } from './site';
import { listPostFiles } from './post-files.mjs';
import { getPage } from './page-config';

// 최신 글부터 (같은 날짜면 번호가 큰 글이 먼저)
export async function getPosts() {
  listPostFiles(); // 이름 규칙과 번호 겹침 검사 (겹치면 여기서 오류)
  const posts = await getCollection('posts', ({ data }) => import.meta.env.DEV || !data.draft);
  // 언어 태그 검사: 모든 글에 screens/posts.md의 langTags 중 정확히 하나
  const { langTags } = (await getPage('posts')).data;
  const names = Object.keys(langTags);
  const bad = posts.filter((p) => p.data.tags.filter((t) => names.includes(t)).length !== 1);
  if (bad.length) {
    const list = bad.map((p) => `  - /posts/${p.id}/ (${p.data.title}) 태그: [${p.data.tags.join(', ')}]`).join('\n');
    throw new Error(`언어 태그(${names.join(' / ')})가 없거나 둘 이상인 글이 있어요. tags에 하나만 넣어 주세요:\n${list}`);
  }
  return posts.sort((a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf() || Number(b.id) - Number(a.id));
}

export const postUrl = (id: string) => `/posts/${id}/`;

// 글 폴더의 cover.png(jpg·jpeg·webp). 확장자는 src/post-files.mjs의 COVER_EXT와 같게
// (@content = 내용 폴더, src/content-dir.mjs)
const covers = import.meta.glob<{ default: ImageMetadata }>('@content/posts/*/cover.{png,jpg,jpeg,webp,PNG,JPG,JPEG,WEBP}', { eager: true });

// 글 썸네일: ogImage가 있으면 그것, 없으면 글 폴더의 cover 이미지, 둘 다 없으면 undefined
export function coverOf(post: CollectionEntry<'posts'>): ImageMetadata | string | undefined {
  if (post.data.ogImage) return post.data.ogImage;
  // 글 폴더 이름(예: 001-메모)으로 찾음. 폴더 이름은 글마다 달라요
  const folder = post.filePath?.replace(/\\/g, '/').split('/').at(-2);
  return Object.entries(covers).find(([path]) => path.includes(`/posts/${folder}/cover.`))?.[1].default;
}

// 글 언어 코드: 태그 중 screens/posts.md의 langTags에 있는 것으로 정함 (lang-korean → ko-KR)
export const langOf = (langTags: Record<string, string>, tags: string[]) =>
  langTags[tags.find((t) => t in langTags) ?? ''] ?? '';

// 날짜 표기는 site.yml의 locale을 따름 (en-US → December 5, 2026, ko-KR → 2026년 12월 5일)
export function formatDate(date: Date) {
  return date.toLocaleDateString(site.locale, { year: 'numeric', month: 'long', day: 'numeric' });
}
