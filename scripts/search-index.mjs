// 빌드 뒤 검색 색인(dist/pagefind/)을 만듭니다 (npm run build의 마지막 단계, 보호글 암호화 뒤).
//
// 글 페이지(dist/posts/<번호>/index.html)만 색인합니다. 글 목록(posts/index.html)과 다른 화면·페이지는 넣지 않아요.
// pagefind 명령(pagefind --site dist)을 그대로 쓰지 않는 이유: 글이 하나도 없으면 data-pagefind-body가 붙은
// 페이지가 없어서, Pagefind가 사이트 전체(CV, 소개 등)를 색인해 버림.
//
// 글이 0개일 때: Pagefind는 빈 색인을 만들지 못하고(명령은 실패, 단어 없는 기록은 버려짐), 색인이 없으면 검색 화면이
// 오류로 멈춤. 그래서 자리만 채우는 기록 하나를 검색 화면 언어로 넣음. 그 기록의 단어는 아무도 입력하지 않을
// 글자(고트 문자)로만 되어 있어서, 검색창은 그대로 나오고 무엇을 검색해도 결과는 0개.
// (Pagefind 필터로 빼는 방법은 검색 화면의 필터 목록에 그 필터가 보여서 안 씀)
import { readFileSync } from 'node:fs';
import * as pagefind from 'pagefind';

// 자리 기록의 단어: 고트 문자 𐌰𐌸𐍂𐍉 (U+10330 등). 코드에는 이스케이프로 씀
const PLACEHOLDER_WORD = '\u{10330}\u{10338}\u{10342}\u{10349}';

const DIST = 'dist';
const POST_PAGES = 'posts/*/index.html';

const check = (step, errors) => {
  if (errors.length) {
    console.error(`검색 색인 (${step}): ${errors.join('\n')}`);
    process.exit(1);
  }
};

const { index, errors } = await pagefind.createIndex({});
check('준비', errors);

const added = await index.addDirectory({ path: DIST, glob: POST_PAGES });
check('글 읽기', added.errors);

if (added.page_count === 0) {
  const lang = readFileSync(`${DIST}/search/index.html`, 'utf8').match(/<html[^>]*\blang="([^"]+)"/)?.[1];
  if (!lang) {
    console.error('검색 색인: dist/search/index.html에서 <html lang>을 찾지 못했어요');
    process.exit(1);
  }
  const placeholder = await index.addCustomRecord({
    url: '/search/',
    content: PLACEHOLDER_WORD,
    language: lang,
  });
  check('자리 기록', placeholder.errors);
}

const written = await index.writeFiles({ outputPath: `${DIST}/pagefind` });
check('저장', written.errors);

await pagefind.close();
console.log(`검색 색인: 글 ${added.page_count}개${added.page_count ? '' : ' (자리 기록만 넣음, 검색 결과는 항상 0개)'}`);
