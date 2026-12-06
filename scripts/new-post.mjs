// 사용법: npm run new -- "글 제목"
// posts/<번호>-<제목>/index.md 를 만듭니다. 번호는 지금 있는 글 중 가장 큰 번호 + 1 (초안 포함).
// 예: 003-사이트-제작-후기/index.md → 사이트 주소 /posts/3/, velog 주소 /@아이디/사이트-제작-후기
// 이미지는 같은 폴더에 넣고 ![설명](./사진.png) 로 쓰세요.
// 태그에는 언어 태그(korean 또는 english)가 기본으로 들어가요. 영어로 쓰면 english로 바꾸세요.
import { writeFileSync, mkdirSync } from 'node:fs';
import { POSTS_DIR, listPostFiles, toUrlSlug } from '../src/post-files.mjs';
import { shown } from '../src/content-dir.mjs';

const title = process.argv.slice(2).join(' ').trim();
if (!title) {
  console.error('사용법: npm run new -- "글 제목"');
  process.exit(1);
}
const memo = toUrlSlug(title);
const posts = listPostFiles();
const number = Math.max(0, ...posts.map((p) => p.number)) + 1;
const name = `${String(number).padStart(3, '0')}${memo ? `-${memo}` : ''}`;
const file = `${POSTS_DIR}/${name}/index.md`;

mkdirSync(`${POSTS_DIR}/${name}`);
const today = new Date().toLocaleDateString('sv-SE'); // YYYY-MM-DD
writeFileSync(
  file,
  `---\ntitle: '${title.replace(/'/g, "''")}'\ndescription: ''\npubDate: ${today}\ntags: ['korean']\ndraft: true\n---\n\n`,
);
console.log(`만들었어요: ${shown(file)}`);
console.log(`  사이트 주소: /posts/${number}/   velog 주소: /@아이디/${memo || number}`);
console.log('  다 쓰면 draft: false로 바꾸세요. velog에 올린 뒤에는 폴더 이름의 메모 부분을 바꾸지 마세요.');
