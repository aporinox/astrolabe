// 빌드 뒤 dist/의 HTML에서 <!-- 메모 -->를 지웁니다 (npm run build에 포함).
// 글이나 페이지에 적은 메모는 화면에 안 보여도, 지우지 않으면 페이지 소스 보기로 누구나 읽을 수 있어요.
// 코드 블록 안에 적은 <!-- -->는 &lt;!-- 로 바뀌어 있어서 지워지지 않아요.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

let files = 0;
let removed = 0;
const walk = (dir) => {
  for (const d of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, d.name);
    if (d.isDirectory()) walk(p);
    else if (d.name.endsWith('.html')) {
      const html = readFileSync(p, 'utf8');
      let n = 0;
      const out = html.replace(/<!--[\s\S]*?-->/g, () => (n++, ''));
      if (n) {
        writeFileSync(p, out);
        files++;
        removed += n;
      }
    }
  }
};
walk('dist');
console.log(`메모 지우기: ${files}개 파일에서 ${removed}개`);
