// Where the content folder is (posts, pages and their settings, site settings).
// The site (Astro config), new posts, the og image and the velog sync all use this file.
//
//   Default: the sibling folder ../astrolabe-content
//   Elsewhere: set ASTROLABE_CONTENT to a path (relative to this repository, or absolute).
//   Example content: example/ (npm run dev:example etc., scripts/example.mjs). Never used as a fallback.
//
// Code refers to this folder through the @content alias (astro.config.mjs).
import { existsSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));

export const CONTENT_DIR = resolve(ROOT, process.env.ASTROLABE_CONTENT || '../astrolabe-content');

if (!existsSync(join(CONTENT_DIR, 'common/site.yml'))) {
  throw new Error(
    `Content folder not found: ${CONTENT_DIR}\n` +
      '  Put an astrolabe-content folder next to this repository, or set ASTROLABE_CONTENT to the content folder.\n' +
      '  To try the example content (example/): npm run dev:example (build:example, preview:example)',
  );
}

// A path inside the content folder (e.g. content('posts') → .../astrolabe-content/posts)
export const content = (...parts) => join(CONTENT_DIR, ...parts);

// The same path as a file:// URL (for Astro content loaders, so a Windows path C:... is not read as a URL scheme)
export const contentUrl = (...parts) => pathToFileURL(join(CONTENT_DIR, ...parts, '/'));

// A short path for messages (e.g. astrolabe-content/posts/001)
export const shown = (path) => relative(resolve(CONTENT_DIR, '..'), path).replace(/\\/g, '/');
