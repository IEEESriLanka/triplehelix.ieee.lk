import { readFileSync, existsSync } from 'node:fs';
import { PAGES, KINDS, extractInventory } from './content-inventory.mjs';
import { comparePage, parseWaivers } from './content-compare.mjs';

const baseline = JSON.parse(readFileSync('docs/content-baseline.json', 'utf8')).pages;
const waivers = parseWaivers(
  existsSync('docs/content-waivers.json') ? readFileSync('docs/content-waivers.json', 'utf8') : undefined
);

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
  if (!baseline[page]) {
    console.log(`FAIL ${page}: baseline has no entry for ${page} (regenerate with content-inventory.mjs --from-git)`);
    failed = true;
    continue;
  }
  const { lost, waived } = comparePage(page, baseline[page], current, waivers);
  const total = KINDS.reduce((s, k) => s + (baseline[page][k]?.length ?? 0), 0);
  console.log(`${lost.length ? 'FAIL' : 'ok  '} ${page}: ${lost.length} lost, ${waived.length} waived, ${total} baseline entries`);
  for (const l of lost) console.log(`  LOST [${l.kind}] ${l.value}`);
  for (const w of waived) console.log(`  WAIVED [${w.kind}] ${w.value} (${w.reason})`);
  if (lost.length) failed = true;
}
process.exit(failed ? 1 : 0);
