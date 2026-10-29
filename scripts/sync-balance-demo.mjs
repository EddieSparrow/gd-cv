import { createRequire } from 'node:module';
import { realpathSync, statSync } from 'node:fs';
import { mkdir, writeFile, readFile } from 'node:fs/promises';
import { resolve, dirname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';

// Usage: node scripts/sync-balance-demo.mjs /absolute/path/to/level-legends
// Build the engine from the actual lab; no game checkout is needed at deploy time.
const game = resolve(process.argv[2] ?? '../level-legends');
const project = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const vite = realpathSync(resolve(game, 'apps/admin/node_modules/vite/package.json'));
const { build } = createRequire(vite)('esbuild');
const out = resolve(project, 'src/lib/balance-lab');
await mkdir(out, { recursive: true });
const result = await build({
  absWorkingDir: game,
  stdin: {
    contents: `export { DEFAULT_BASE, REFERENCES, buildAt, statsOf, totalPicks, nameOf } from './apps/admin/src/balance/model';\nexport { measureCombat, scenariosAtWave } from './apps/admin/src/balance/combat';\nexport { simulateStrategy } from './apps/admin/src/balance/simulation';\nexport { rewardSchedule } from './apps/admin/src/balance/rewards';\nexport { MODIFIER_CATALOG, MODIFIERS_BY_RARITY } from './packages/sim/src/core/catalog';`,
    resolveDir: game, sourcefile: 'portfolio-lab-engine.ts', loader: 'ts',
  },
  bundle: true, format: 'esm', platform: 'browser', target: 'es2022',
  outfile: resolve(out, 'engine.js'), minify: true, metafile: true,
  alias: { '@': resolve(game, 'apps/client/src') },
  banner: { js: '// @ts-nocheck\n// Generated from LEVEL LEGENDS balance lab. Update with scripts/sync-balance-demo.mjs; do not edit formulas here.' },
});
const files = [];
for (const input of Object.keys(result.metafile.inputs)) {
  if (input === 'portfolio-lab-engine.ts' || input === '<stdin>') continue;
  const path = resolve(game, input);
  const bytes = await readFile(path);
  files.push({ path: relative(game, path), sha256: createHash('sha256').update(bytes).digest('hex') });
}
files.sort((a,b)=>a.path.localeCompare(b.path));
await writeFile(resolve(out, 'sources.json'), JSON.stringify({
  description: 'Bundled, unmodified lab formulas and game data. Portfolio controls and aggregation live in comparison.ts.',
  files,
}, null, 2) + '\n');
console.log(`Bundled ${files.length} source files into ${statSync(resolve(out, 'engine.js')).size} bytes.`);
