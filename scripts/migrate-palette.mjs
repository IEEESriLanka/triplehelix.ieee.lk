// One-off substitution pass: hard-coded palette classes (Tailwind grays and the
// old brand-* colours from js/tailwinf.config.js) become the semantic token
// classes defined in src/app.css, so a page follows the light and night themes.
//
// It only rewrites class="..." attribute values, never prose, and keeps any
// variant prefix (hover:, md:) and opacity suffix (/50) on the class.
//
//   node scripts/migrate-palette.mjs                 the five track pages
//   node scripts/migrate-palette.mjs a.html b.html   named files only
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const TRACK_PAGES = ['computing.html', 'electronics.html', 'power-energy.html', 'telecommunications.html', 'biomed.html'];

// Old colour -> token, per utility family. Families not listed fall back to `other`.
const BRAND = {
  'brand-dark': { bg: 'paper', text: 'ink', border: 'rule', other: 'paper' },
  'brand-medium': { bg: 'raised', text: 'ink-muted', border: 'rule', other: 'raised' },
  'brand-light': { bg: 'raised', text: 'ink-muted', border: 'rule', other: 'rule' },
  'brand-accent-blue': { bg: 'accent', text: 'accent', border: 'accent', other: 'accent' },
  'brand-accent-teal': { bg: 'accent', text: 'accent', border: 'accent', other: 'accent' },
};

function neutral(family, shade) {
  const n = Number(shade);
  if (family === 'text') return n <= 200 ? 'ink' : 'ink-muted';
  if (family === 'bg') return n <= 300 ? 'raised' : 'paper';
  return 'rule';
}

const FAMILIES = 'text|bg|border|from|via|to|ring|divide|outline|fill|stroke|placeholder|shadow';
const CLASS = new RegExp(
  `(^|\\s)((?:[a-z0-9-]+:)*)(${FAMILIES})-(brand-(?:dark|medium|light|accent-blue|accent-teal)|(gray|slate|zinc)-(\\d{2,3}))(\\/\\d{1,3})?(?=\\s|$)`,
  'g'
);

export function migrateClassList(value) {
  let count = 0;
  const out = value.replace(CLASS, (_, lead, variants, family, colour, scale, shade, opacity = '') => {
    count++;
    const token = scale
      ? neutral(family, shade)
      : BRAND[colour][family === 'bg' || family === 'text' || family === 'border' ? family : 'other'];
    return `${lead}${variants}${family}-${token}${opacity}`;
  });
  return { out, count };
}

// `text-white` is the old dark template's body ink; it becomes text-ink.
// Only in class lists, and only the bare class (photo overlays keep theirs).
const WHITE = /(^|\s)((?:[a-z0-9-]+:)*)text-white(?=\s|$)/g;

export function migrateHtml(html) {
  let count = 0;
  const out = html.replace(/(\sclass\s*=\s*")([^"]*)(")/g, (_, open, value, close) => {
    const r = migrateClassList(value);
    count += r.count;
    const v = r.out.replace(WHITE, (m, lead, variants) => {
      count++;
      return `${lead}${variants}text-ink`;
    });
    return open + v + close;
  });
  return { out, count };
}

function main(argv) {
  const files = argv.length ? argv : TRACK_PAGES;
  for (const file of files) {
    const { out, count } = migrateHtml(readFileSync(file, 'utf8'));
    writeFileSync(file, out);
    console.log(`${file}: ${count} substitution${count === 1 ? '' : 's'}`);
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main(process.argv.slice(2));
