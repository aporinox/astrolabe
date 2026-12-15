import rssFeed from '@astrojs/rss';
import { rss } from '../site';
import { getPosts, postUrl, getCategories } from '../utils';

// Feed settings are in common/settings/rss.yml (empty address, name, description or language → the common/site.yml value).
// To leave a post out of the feed, add rss: false to its front matter.
// Protected posts get only title, description, tags and link; never the body, whatever fullContent says.
export async function GET() {
  const all = (await getPosts()).filter((post) => post.data.rss);
  const posts = rss.limit > 0 ? all.slice(0, rss.limit) : all;
  const categories = await getCategories();
  return rssFeed({
    title: rss.title,
    description: rss.description,
    site: rss.url,
    items: posts.map((post) => ({
      title: post.data.title,
      description: post.data.description,
      pubDate: post.data.pubDate,
      // The category path (Study/Algorithms), then the tags; feed readers can group posts by them
      categories: [(categories.get(post.data.category) ?? [post.data.category]).join('/'), ...post.data.tags],
      link: postUrl(post.id),
      // .md posts include the body HTML (.mdx posts only the description). Memos (<!-- -->) are removed
      ...(rss.fullContent && post.data.visibility !== 'protected' && post.rendered?.html ? { content: post.rendered.html.replace(/<!--[\s\S]*?-->/g, '') } : {}),
    })),
    customData: `<language>${rss.locale.toLowerCase()}</language>`,
  });
}
