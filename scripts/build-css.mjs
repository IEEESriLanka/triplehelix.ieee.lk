import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);

// Resolve the CLI through its declared `bin`, not an internal dist path.
function cliPath() {
  const pkgPath = require.resolve('@tailwindcss/cli/package.json');
  const { bin } = require(pkgPath);
  return resolve(dirname(pkgPath), typeof bin === 'string' ? bin : bin.tailwindcss);
}

// Build `input` to `output` with the Tailwind CLI. Relative paths are
// resolved against the repo root, so the cwd of the caller never matters.
export function buildTo(output, input = 'src/app.css') {
  const r = spawnSync(
    process.execPath,
    [cliPath(), '-i', resolve(root, input), '-o', resolve(root, output), '--minify'],
    { encoding: 'utf8', cwd: root },
  );
  if (r.status !== 0) throw new Error(`tailwind build failed\n${r.stderr}${r.stdout}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  buildTo('css/app.css');
}
