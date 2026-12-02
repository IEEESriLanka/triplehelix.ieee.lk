import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const require = createRequire(import.meta.url);
const cli = resolve(dirname(require.resolve('@tailwindcss/cli/package.json')), 'dist/index.mjs');

// Build `input` to `output` with the Tailwind CLI. Throws on failure.
export function buildTo(output, input = 'src/app.css') {
  const r = spawnSync(process.execPath, [cli, '-i', input, '-o', output, '--minify'], { encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`tailwind build failed\n${r.stderr}${r.stdout}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  buildTo('css/app.css');
}
