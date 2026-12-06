// 예시 내용 폴더(example/)로 npm 스크립트를 실행합니다. 비공개 내용 폴더 없이 사이트를 돌려 볼 때 씁니다.
// 사용: node scripts/example.mjs <스크립트 이름> [인자...]   (예: npm run dev:example → node scripts/example.mjs dev)
//
// 내용 폴더를 찾지 못했을 때 example/로 자동 전환하지는 않습니다.
// 배포 설정의 경로가 틀렸을 때 예시 사이트가 실제로 배포되는 일을 막기 위해서예요 (src/content-dir.mjs).
import { spawnSync } from 'node:child_process';

const [script, ...args] = process.argv.slice(2);
if (!script) {
  console.error('사용법: node scripts/example.mjs <스크립트 이름> (예: dev, build, preview, og)');
  process.exit(1);
}

const result = spawnSync('npm', ['run', script, ...(args.length ? ['--', ...args] : [])], {
  stdio: 'inherit',
  shell: true,
  env: { ...process.env, ASTROLABE_CONTENT: 'example' },
});
process.exit(result.status ?? 1);
