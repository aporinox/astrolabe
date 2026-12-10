// Runs an npm script with the example content folder (example/), to try the site without a private content folder.
// Usage: node scripts/example.mjs <script> [args...]   (e.g. npm run dev:example → node scripts/example.mjs dev)
//
// There is no automatic fallback to example/ when the content folder is missing, so a wrong path in the deploy
// settings can never publish the example site (src/content-dir.mjs).
import { spawnSync } from 'node:child_process';

const [script, ...args] = process.argv.slice(2);
if (!script) {
  console.error('Usage: node scripts/example.mjs <script> (e.g. dev, build, preview, og)');
  process.exit(1);
}

const result = spawnSync('npm', ['run', script, ...(args.length ? ['--', ...args] : [])], {
  stdio: 'inherit',
  shell: true,
  env: { ...process.env, ASTROLABE_CONTENT: 'example' },
});
process.exit(result.status ?? 1);
