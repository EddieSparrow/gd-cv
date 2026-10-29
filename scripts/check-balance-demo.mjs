import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { calculateComparison,DEFAULT_INPUT,SETTINGS,ORIGINAL_RARITY,PICKS,normalizeInput } from '../src/lib/balance-lab/comparison.ts';
import { DEFAULT_BASE,REFERENCES,MODIFIER_CATALOG,MODIFIERS_BY_RARITY,simulateStrategy } from '../src/lib/balance-lab/engine.js';
const catalogBefore=JSON.stringify(MODIFIER_CATALOG),poolsBefore=JSON.stringify(MODIFIERS_BY_RARITY),baseBefore=JSON.stringify(DEFAULT_BASE);
const common=calculateComparison(DEFAULT_INPUT);
assert.equal(PICKS,11);
assert.deepEqual(calculateComparison(DEFAULT_INPUT),common,'Repeated calculations must match');
assert.equal(JSON.stringify(MODIFIER_CATALOG),catalogBefore,'Restore original catalog');
assert.equal(JSON.stringify(MODIFIERS_BY_RARITY),poolsBefore,'Restore all original rarity pools');
for(const row of common.current)assert.equal(row.picks,11);
// Confirm the baseline against direct, unmodified lab calls.
for(const id of ['blood','venom']){
 const direct=simulateStrategy({run:SETTINGS.run,base:DEFAULT_BASE,strategies:[],trials:SETTINGS.trials,seed:SETTINGS.seed,combat:true,combatSeconds:SETTINGS.seconds,pickPolicy:'target'}, {id,name:id,reference:REFERENCES.find(r=>r.id===id)});
 const actual=common.baseline.find(r=>r.id===id);
 assert.equal(actual.goalRate,direct.goalRate);
 for(const scenario of ['single','crowd','boss'])assert.deepEqual(actual.dps[scenario],direct.combat[scenario].dps);
}
const original=calculateComparison({...DEFAULT_INPUT,rarity:ORIGINAL_RARITY});
assert.deepEqual(original.current,original.baseline,'Reset restores baseline exactly');
const epic=calculateComparison({...DEFAULT_INPUT,rarity:'EPIC'});
assert(common.current[0].goalRate>original.current[0].goalRate,'Common Bloodletting should be more available in this fixed experiment');
assert(epic.current[0].goalRate<original.current[0].goalRate,'Epic Bloodletting should be less available in this fixed experiment');
assert.notDeepEqual(common.current[1],common.baseline[1],'The shared pool affects the poison strategy too');
for(const rarity of ['COMMON','RARE','EPIC'])for(const scenario of ['single','crowd','boss']){
 const value=calculateComparison({rarity,scenario});
 for(const row of value.current){
  assert.equal(row.picks,PICKS);
  assert(row.goalRate>=0&&row.goalRate<=1);
  assert(Math.abs(row.goalRate*SETTINGS.trials-Math.round(row.goalRate*SETTINGS.trials))<1e-8);
  const dps=row.dps[scenario];assert(Number.isFinite(dps.median)&&dps.low<=dps.median&&dps.median<=dps.high);
 }
 assert.deepEqual(value.baseline,common.baseline,'Hypotheses must not contaminate baseline');
}
assert.equal(JSON.stringify(MODIFIER_CATALOG),catalogBefore);
assert.equal(JSON.stringify(MODIFIERS_BY_RARITY),poolsBefore);
assert.equal(JSON.stringify(DEFAULT_BASE),baseBefore);
assert.throws(()=>normalizeInput({rarity:'LEGENDARY',scenario:'boss'}));
assert.throws(()=>normalizeInput({rarity:'COMMON',scenario:'unknown'}));
assert.deepEqual(calculateComparison(DEFAULT_INPUT),common,'Order of experiments must not change results');
if(process.argv[2]){
 const manifest=JSON.parse(await readFile(new URL('../src/lib/balance-lab/sources.json',import.meta.url),'utf8'));
 for(const entry of manifest.files){const bytes=await readFile(resolve(process.argv[2],entry.path));assert.equal(createHash('sha256').update(bytes).digest('hex'),entry.sha256,`Source changed: ${entry.path}`);}
 console.log(`Source parity: ${manifest.files.length} game/lab files match the bundled snapshot.`);
}
console.log('Passed: direct lab baseline, actual acquisition simulation, three rarities/scenarios, shared budget, cross-build effects, catalog/pool restoration, reset, determinism and invalid inputs.');
