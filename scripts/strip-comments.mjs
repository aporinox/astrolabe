// After the build, removes <!-- memos --> from the HTML in dist/ (part of npm run build).
// Memos in posts and pages are not shown, but anyone could read them with view-source if they stayed.
// A <!-- --> inside a code block is already escaped as &lt;!-- and is left alone.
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
console.log(`Memos removed: ${removed} in ${files} file(s)`);
