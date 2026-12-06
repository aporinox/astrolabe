// @ts-check
import { readFileSync } from 'node:fs';
import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import { parse } from 'yaml';
import { CONTENT_DIR, content } from './src/content-dir.mjs';

// 빌드된 코드는 다른 폴더(dist/)에서 돌아서, 여기서 찾은 절대 경로를 환경 변수로 넘겨 같은 폴더를 쓰게 함
process.env.ASTROLABE_CONTENT = CONTENT_DIR;

// 사이트 주소는 내용 폴더의 site.yml(url)에서 바꿉니다.
const { url } = parse(readFileSync(content('site.yml'), 'utf8'));

export default defineConfig({
  site: url,
  // favicon, og.png 같은 파일을 그대로 올리는 폴더
  publicDir: content('static'),
  integrations: [mdx(), sitemap()],
  markdown: {
    // 코드 색: 다크/라이트 두 가지를 만들어 두고 CSS(global.css)에서 테마에 맞게 고름
    shikiConfig: { themes: { dark: 'github-dark-dimmed', light: 'github-light' }, defaultColor: false },
  },
  vite: {
    // @content = 내용 폴더 (src/content-dir.mjs)
    resolve: { alias: { '@content': CONTENT_DIR } },
    // 내용 폴더는 이 저장소 밖에 있어서, 미리보기 서버가 그 파일을 읽도록 허용
    server: { fs: { allow: ['.', CONTENT_DIR] } },
  },
});
