import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { buildTo } from './build-css.mjs';

// Rebuild to a temp path and byte-compare with the committed artefact.
const target = process.argv[2] ?? 'css/app.css';
const dir = mkdtempSync(join(tmpdir(), 'css-check-'));
let failed = false;
try {
  const fresh = join(dir, 'app.css');
  buildTo(fresh);
  let committed = null;
  try { committed = readFileSync(target); } catch { /* missing counts as stale */ }
  if (!committed || !readFileSync(fresh).equals(committed)) {
    console.error(`${target} is out of date. Run: npm run build`);
    failed = true;
  } else {
    console.log(`${target} is up to date`);
  }
} finally {
  rmSync(dir, { recursive: true, force: true });
}
if (failed) process.exit(1);
