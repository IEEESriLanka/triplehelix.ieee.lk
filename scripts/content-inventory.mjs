import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const PAGES = [
  'index.html',
  'computing.html',
  'electronics.html',
  'power-energy.html',
  'telecommunications.html',
  'biomed.html',
];

const ENTITIES = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&apos;': "'", '&nbsp;': ' ', '&#39;': "'" };

function decode(s) {
  return s.replace(/&(?:amp|lt|gt|quot|apos|nbsp|#39);/g, (m) => ENTITIES[m]);
}

const normalise = (s) => decode(s).replace(/\s+/g, ' ').trim();

// A tag: '<' + name, then attributes whose quoted values may contain '>'.
const TAG = /<[a-zA-Z!\/?][^>"']*(?:(?:"[^"]*"|'[^']*')[^>"']*)*>/g;
export const KINDS = ['text', 'hrefs', 'srcs', 'alts', 'title', 'metas', 'links', 'jsonld', 'attrs', 'styleurls'];
const ANY_ATTR = /\s([a-zA-Z:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/g;
const ATTR = /\s(href|src|alt)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/gi;

const EXTRA_ATTR = /^(?:data-youtube[\w-]*|aria-label|srcset|title|value|placeholder)$/;
const CSS_URL = /url\(\s*(?:"([^"]*)"|'([^']*)'|([^)\s"']*))\s*\)/gi;

function collectExtras(tag, out) {
  for (const m of tag.matchAll(ANY_ATTR)) {
    const name = m[1].toLowerCase();
    const value = decode(m[2] ?? m[3] ?? m[4] ?? '').replace(/\s+/g, ' ').trim();
    if (!value) continue;
    if (EXTRA_ATTR.test(name)) out.attrs.push(`${name}|${value}`);
    else if (name === 'style') {
      for (const u of value.matchAll(CSS_URL)) {
        const ref = decode(u[1] ?? u[2] ?? u[3] ?? '').trim();
        if (ref) out.styleurls.push(ref);
      }
    }
  }
}

const canonical = (v) =>
  Array.isArray(v)
    ? v.map(canonical)
    : v && typeof v === 'object'
      ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, canonical(v[k])]))
      : v;

export function extractInventory(html) {
  const uncommented = html.replace(/<!--[\s\S]*?-->/g, '');
  const cleaned = uncommented
    .replace(/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi, '')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style\s*>/gi, '');

  const jsonldBlocks = [...uncommented.matchAll(/<script\b[^>]*\btype\s*=\s*["']?application\/ld\+json["']?[^>]*>([\s\S]*?)<\/script\s*>/gi)];
  const out = { text: [], hrefs: [], srcs: [], alts: [], title: [], metas: [], links: [], jsonld: [], attrs: [], styleurls: [] };
  const bucket = { href: out.hrefs, src: out.srcs, alt: out.alts };

  const attrsOf = (tag) => {
    const o = {};
    for (const m of tag.matchAll(ANY_ATTR)) o[m[1].toLowerCase()] ??= decode(m[2] ?? m[3] ?? m[4] ?? '').trim();
    return o;
  };

  for (const tag of cleaned.match(TAG) ?? []) {
    collectExtras(tag, out);
    const name = /^<([a-zA-Z]+)/.exec(tag)?.[1].toLowerCase();
    if (name === 'meta') {
      const a = attrsOf(tag);
      const key = a.name ?? a.property ?? a['http-equiv'] ?? (a.charset !== undefined ? 'charset' : undefined);
      if (key) out.metas.push(`${key}|${a.charset ?? a.content ?? ''}`);
    } else if (name === 'link') {
      const a = attrsOf(tag);
      if (a.rel && a.href) out.links.push(`${a.rel}|${a.href}`);
    }
    for (const m of tag.matchAll(ATTR)) {
      const value = decode(m[2] ?? m[3] ?? m[4] ?? '').trim();
      if (value) bucket[m[1].toLowerCase()].push(value);
    }
  }

  for (const chunk of cleaned.replace(TAG, '\u0000').split('\u0000')) {
    const t = normalise(chunk);
    if (t) out.text.push(t);
  }
  for (const m of cleaned.matchAll(/<title\b[^>]*>([\s\S]*?)<\/title\s*>/gi)) {
    const t = normalise(m[1]);
    if (t) out.title.push(t);
  }
  for (const m of jsonldBlocks) {
    try {
      out.jsonld.push(JSON.stringify(canonical(JSON.parse(m[1]))));
    } catch {
      const raw = normalise(m[1]);
      if (raw) out.jsonld.push(raw);
    }
  }
  return out;
}

export function inventoryPages(readPage) {
  const pages = {};
  for (const page of PAGES) pages[page] = extractInventory(readPage(page));
  return pages;
}

function main(argv) {
  const arg = (name) => {
    const i = argv.indexOf(name);
    return i === -1 ? undefined : argv[i + 1];
  };
  const ref = arg('--from-git');
  const outPath = arg('--out');
  const readPage = ref
    ? (p) => execFileSync('git', ['show', `${ref}:${p}`], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 })
    : (p) => readFileSync(p, 'utf8');
  const json = JSON.stringify({ pages: inventoryPages(readPage) }, null, 2) + '\n';
  if (outPath) {
    mkdirSync(dirname(resolve(outPath)), { recursive: true });
    writeFileSync(outPath, json);
  } else {
    process.stdout.write(json);
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main(process.argv.slice(2));
