import rssFeed from '@astrojs/rss';
import { rss } from '../site';
import { getPosts, postUrl } from '../utils';

// 피드 설정은 settings/rss.yml에서 바꾸세요. (주소·이름·설명·언어가 비어 있으면 site.yml 값)
// 글마다 피드에서 빼고 싶으면 그 글 frontmatter에 rss: false 를 넣으세요.
// 보호글은 제목·설명·태그·링크만 넣고 본문은 fullContent와 상관없이 절대 넣지 않아요.
export async function GET() {
  const all = (await getPosts()).filter((post) => post.data.rss);
  const posts = rss.limit > 0 ? all.slice(0, rss.limit) : all;
  return rssFeed({
    title: rss.title,
    description: rss.description,
    site: rss.url,
    items: posts.map((post) => ({
      title: post.data.title,
      description: post.data.description,
      pubDate: post.data.pubDate,
      categories: post.data.tags,
      link: postUrl(post.id),
      // .md 글은 본문 HTML을 넣음 (.mdx 글은 설명만 들어감). 메모(<!-- -->)는 뺌
      ...(rss.fullContent && post.data.visibility !== 'protected' && post.rendered?.html ? { content: post.rendered.html.replace(/<!--[\s\S]*?-->/g, '') } : {}),
    })),
    customData: `<language>${rss.locale.toLowerCase()}</language>`,
  });
}
