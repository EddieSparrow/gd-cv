import { DEFAULT_BASE, REFERENCES, simulateStrategy, rewardSchedule, MODIFIER_CATALOG, MODIFIERS_BY_RARITY, type Rarity } from './engine.js';
export type ScenarioId = 'single' | 'crowd' | 'boss';
export type EditableRarity = 'COMMON' | 'RARE' | 'EPIC';
export interface Inputs { rarity: EditableRarity; scenario: ScenarioId }
export interface Spread { low: number; median: number; high: number }
export interface BuildResult { id: 'blood' | 'venom'; picks: number; goalRate: number; dps: Record<ScenarioId,Spread> }
export interface Comparison { input: Inputs; baseline: BuildResult[]; current: BuildResult[] }
export const DEFAULT_INPUT: Inputs = { rarity:'COMMON', scenario:'boss' };
export const SETTINGS = { trials:1000, seconds:30, seed:743219, run:{waves:12,bosses:[12],director:'low' as const,normalEvery:1,crowdStart:1} };
const meta=MODIFIER_CATALOG.find(m=>m.code==='bloodletting')!;
export const ORIGINAL_RARITY=meta.rarity as EditableRarity;
if(!['COMMON','RARE','EPIC'].includes(ORIGINAL_RARITY)) throw new Error('Unsupported source rarity');
export const PICKS=rewardSchedule(SETTINGS.run).filter(e=>e.beforeFinal).length;
const cache=new Map<EditableRarity,BuildResult[]>();
export function normalizeInput(input:Inputs):Inputs {
 if(!['COMMON','RARE','EPIC'].includes(input.rarity)||!['single','crowd','boss'].includes(input.scenario))throw new Error('Invalid rarity experiment');
 return {rarity:input.rarity,scenario:input.scenario};
}
function sample(rarity:EditableRarity):BuildResult[]{
 const savedRarity=meta.rarity;
 const savedPools={...MODIFIERS_BY_RARITY};
 // Only the isolated, bundled lab catalog is edited. Keep its metadata and
 // derived pools consistent, then restore both even when a simulation fails.
 try{
  meta.rarity=rarity;
  for(const key of Object.keys(MODIFIERS_BY_RARITY) as Rarity[]){
   MODIFIERS_BY_RARITY[key]=MODIFIER_CATALOG.filter(m=>m.rarity===key).map(m=>m.code);
  }
  return (['blood','venom'] as const).map(id=>{
   const reference=REFERENCES.find(r=>r.id===id)!;
   const result=simulateStrategy({run:SETTINGS.run,base:DEFAULT_BASE,strategies:[],trials:SETTINGS.trials,seed:SETTINGS.seed,combat:true,combatSeconds:SETTINGS.seconds,pickPolicy:'target'}, {id,name:id,reference});
   return {id,picks:result.picks,goalRate:result.goalRate,dps:{single:result.combat!.single.dps,crowd:result.combat!.crowd.dps,boss:result.combat!.boss.dps}};
  });
 }finally{
  meta.rarity=savedRarity;
  Object.assign(MODIFIERS_BY_RARITY,savedPools);
 }
}
function at(rarity:EditableRarity){
 let result=cache.get(rarity);
 if(!result){result=sample(rarity);cache.set(rarity,result);}
 return result;
}
export function calculateComparison(raw:Inputs):Comparison {
 const input=normalizeInput(raw);
 return {input,baseline:at(ORIGINAL_RARITY),current:at(input.rarity)};
}
