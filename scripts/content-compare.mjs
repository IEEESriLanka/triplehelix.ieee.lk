import { KINDS } from './content-inventory.mjs';

const count = (list) => {
  const m = new Map();
  for (const v of list ?? []) m.set(v, (m.get(v) ?? 0) + 1);
  return m;
};

// Baseline entries missing from `current`, split into unwaived losses and waived ones.
// Each waiver covers one lost entry (page, kind and value must all match).
export function comparePage(page, baseline, current, waivers) {
  const lost = [];
  const waived = [];
  for (const kind of KINDS) {
    const have = count(current[kind]);
    for (const [value, n] of count(baseline[kind])) {
      const missing = n - (have.get(value) ?? 0);
      for (let i = 0; i < missing; i++) {
        const w = waivers.find((x) => x.page === page && x.kind === kind && x.value === value);
        (w ? waived : lost).push({ kind, value, reason: w?.reason });
      }
    }
  }
  return { lost, waived };
}

export function parseWaivers(raw) {
  if (raw === undefined || raw.trim() === '') return [];
  const parsed = JSON.parse(raw);
  if (!Array.isArray(parsed)) throw new Error('docs/content-waivers.json must be a JSON array');
  return parsed;
}
