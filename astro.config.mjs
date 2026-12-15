// @ts-check
import { readFileSync } from 'node:fs';
import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import { parse } from 'yaml';
import { CONTENT_DIR, content } from './src/content-dir.mjs';

// The built code runs from another folder (dist/), so pass the absolute path found here on through the environment
process.env.ASTROLABE_CONTENT = CONTENT_DIR;

// The site address is set in the content folder's common/site.yml (url).
const { url } = parse(readFileSync(content('common/site.yml'), 'utf8'));

export default defineConfig({
  site: url,
  // Files served as is (favicon, og.png, ...)
  publicDir: content('static'),
  integrations: [mdx(), sitemap()],
  markdown: {
    // Code colors: both dark and light are generated; CSS (global.css) picks the one for the theme
    shikiConfig: { themes: { dark: 'github-dark-dimmed', light: 'github-light' }, defaultColor: false },
  },
  vite: {
    // @content = the content folder (src/content-dir.mjs)
    resolve: { alias: { '@content': CONTENT_DIR } },
    // The content folder is outside this repository; let the dev server read it
    server: { fs: { allow: ['.', CONTENT_DIR] } },
  },
});
