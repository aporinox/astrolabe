// 내용 폴더(글, 페이지, 화면 설정, 사이트 설정)의 위치.
// 사이트(Astro 설정), 새 글 만들기, og 이미지, velog 동기화가 모두 이 파일을 씁니다.
//
//   기본값: 이 저장소 옆 폴더 ../astrolabe-content
//   다른 곳에 두려면 환경 변수 ASTROLABE_CONTENT에 경로를 적으세요 (이 저장소 기준 상대 경로 또는 절대 경로).
//   예시 내용: example/ (npm run dev:example 등, scripts/example.mjs). 폴더가 없을 때 예시로 자동 전환하지 않아요.
//
// 코드에서는 경로 별칭 @content 로 이 폴더를 가리킵니다 (astro.config.mjs).
import { existsSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));

export const CONTENT_DIR = resolve(ROOT, process.env.ASTROLABE_CONTENT || '../astrolabe-content');

if (!existsSync(join(CONTENT_DIR, 'site.yml'))) {
  throw new Error(
    `내용 폴더를 찾지 못했어요: ${CONTENT_DIR}\n` +
      '  이 저장소 옆에 astrolabe-content 폴더를 두거나, 환경 변수 ASTROLABE_CONTENT에 내용 폴더 경로를 적어 주세요.\n' +
      '  예시 내용(example/)으로 실행해 보려면: npm run dev:example (build:example, preview:example)',
  );
}

// 내용 폴더 안의 경로 (예: content('posts') → .../astrolabe-content/posts)
export const content = (...parts) => join(CONTENT_DIR, ...parts);

// 같은 경로의 file:// 주소 (Astro 콘텐츠 로더용. Windows 경로 C:...를 주소로 잘못 읽지 않게)
export const contentUrl = (...parts) => pathToFileURL(join(CONTENT_DIR, ...parts, '/'));

// 오류 메시지에 보여 줄 짧은 경로 (예: astrolabe-content/posts/001)
export const shown = (path) => relative(resolve(CONTENT_DIR, '..'), path).replace(/\\/g, '/');
