// /robots.txt. The rules are set in common/settings/robots.yml.
import { robots } from '../site';

export function GET() {
  const blocks = robots.rules.map((r) =>
    [`User-agent: ${r.userAgent}`, ...r.allow.map((p) => `Allow: ${p}`), ...r.disallow.map((p) => `Disallow: ${p}`)].join('\n'),
  );
  if (robots.sitemap) blocks.push(`Sitemap: ${new URL('sitemap-index.xml', robots.url.replace(/\/?$/, '/')).href}`);
  return new Response(`${blocks.join('\n\n')}\n`);
}
