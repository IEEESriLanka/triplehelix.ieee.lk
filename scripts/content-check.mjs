import { readFileSync, existsSync } from 'node:fs';
import { PAGES, extractInventory } from './content-inventory.mjs';

const KINDS = ['text', 'hrefs', 'srcs', 'alts'];
const baseline = JSON.parse(readFileSync('docs/content-baseline.json', 'utf8')).pages;
const waivers = existsSync('docs/content-waivers.json')
  ? JSON.parse(readFileSync('docs/content-waivers.json', 'utf8'))
  : [];

const count = (list) => {
  const m = new Map();
  for (const v of list) m.set(v, (m.get(v) ?? 0) + 1);
  return m;
};

let failed = false;
for (const page of PAGES) {
  let current;
  try {
    current = extractInventory(readFileSync(page, 'utf8'));
  } catch {
    console.log(`FAIL ${page}: page missing`);
    failed = true;
    continue;
  }
  const lost = [];
  const waived = [];
  for (const kind of KINDS) {
    const have = count(current[kind]);
    for (const [value, n] of count(baseline[page][kind])) {
      if ((have.get(value) ?? 0) >= n) continue;
      const w = waivers.find((x) => x.page === page && x.kind === kind && x.value === value);
      (w ? waived : lost).push({ kind, value, reason: w?.reason });
    }
  }
  const total = KINDS.reduce((s, k) => s + baseline[page][k].length, 0);
  console.log(`${lost.length ? 'FAIL' : 'ok  '} ${page}: ${lost.length} lost, ${waived.length} waived, ${total} baseline entries`);
  for (const l of lost) console.log(`  LOST [${l.kind}] ${l.value}`);
  for (const w of waived) console.log(`  WAIVED [${w.kind}] ${w.value} (${w.reason})`);
  if (lost.length) failed = true;
}
process.exit(failed ? 1 : 0);
