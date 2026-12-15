// Regenerates the default link preview image (static/og.png).
// Change its text under og in common/site.yml, then run this script.
// Usage: npm run og
import { readFileSync } from 'node:fs';
import { parse } from 'yaml';
import sharp from 'sharp';
import { content, shown } from '../src/content-dir.mjs';

const config = parse(readFileSync(content('common/site.yml'), 'utf8'));
const og = config.og ?? {};
const title = og.title ?? config.title ?? '';
const subtitle = og.subtitle ?? '';
const footer = og.footer ?? '';
const out = content(`static${config.ogImage ?? '/og.png'}`);

const W = 1200;
const H = 630;
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// Stars: a fixed-seed random generator, so they land in the same places every time
let seed = 20261205;
const rand = () => ((seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296);
const stars = Array.from({ length: 90 }, () => {
  const x = rand() * W;
  const y = rand() * H;
  const r = 0.6 + rand() * 1.6;
  const color = rand() < 0.2 ? '#c3a6ff' : rand() < 0.5 ? '#e6edf3' : '#6e7681';
  const opacity = (0.4 + rand() * 0.6).toFixed(2);
  return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(1)}" fill="${color}" opacity="${opacity}"/>`;
}).join('');

// Text lines: only the non-empty ones, centered vertically
const font = "'Segoe UI', 'Malgun Gothic', 'Apple SD Gothic Neo', 'Noto Sans KR', 'DejaVu Sans', sans-serif";
const lines = [
  title && { text: title, size: 120, weight: 700, color: '#e6edf3', gap: 0 },
  subtitle && { text: subtitle, size: 40, weight: 400, color: '#8b949e', gap: 36 },
  footer && { text: footer, size: 40, weight: 400, color: '#8ab4ff', gap: subtitle ? 18 : 40 },
].filter(Boolean);
const total = lines.reduce((h, l) => h + l.gap + l.size, 0);
let y = (H - total) / 2;
const text = lines
  .map((l) => {
    y += l.gap + l.size;
    return `<text x="96" y="${(y - l.size * 0.2).toFixed(0)}" font-family="${font}" font-size="${l.size}" font-weight="${l.weight}" fill="${l.color}">${esc(l.text)}</text>`;
  })
  .join('');

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <defs>
    <mask id="crescent">
      <circle cx="980" cy="220" r="100" fill="#fff"/>
      <circle cx="1030" cy="190" r="92" fill="#000"/>
    </mask>
  </defs>
  <rect width="${W}" height="${H}" fill="#0d1117"/>
  ${stars}
  <rect width="${W}" height="${H}" fill="#8ab4ff" mask="url(#crescent)"/>
  ${text}
</svg>`;

await sharp(Buffer.from(svg)).png().toFile(out);
console.log(`Created: ${shown(out)}`);
