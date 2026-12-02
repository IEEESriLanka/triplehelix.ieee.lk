import { KINDS } from './content-inventory.mjs';

const count = (list) => {
  const m = new Map();
  for (const v of list ?? []) m.set(v, (m.get(v) ?? 0) + 1);
  return m;
};

// Baseline entries missing from `current`, split into unwaived losses and waived ones.
// Each waiver is consumed as it is used: it covers `count` (default 1) lost entries
// whose page, kind and value all match, so extra lost duplicates still fail.
export function comparePage(page, baseline, current, waivers) {
  const lost = [];
  const waived = [];
  const remaining = waivers.map((w) => w.count ?? 1);
  for (const kind of KINDS) {
    const have = count(current[kind]);
    for (const [value, n] of count(baseline[kind])) {
      const missing = n - (have.get(value) ?? 0);
      for (let i = 0; i < missing; i++) {
        const wi = waivers.findIndex((x, j) => remaining[j] > 0 && x.page === page && x.kind === kind && x.value === value);
        if (wi === -1) {
          lost.push({ kind, value });
        } else {
          remaining[wi]--;
          waived.push({ kind, value, reason: waivers[wi].reason });
        }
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
