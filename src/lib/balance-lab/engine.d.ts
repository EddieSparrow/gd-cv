// Public subset of the bundled lab API used by the portfolio demo.
export type Stacks = Record<string, number>;
export interface Base { attack: number; health: number; fireSpeed: number; criticalRate: number; critDamageMultiplier: number; critDamageBonus: number; moveSpeed: number; pierceChance: number; stagger: number; stunDurationBonus: number; shield: number; hpRegenAmount: number; hpRegenIntervalSec: number; effects: string[] }
export interface Reference { id: string; name: string; intent: string; combination: string; opening: readonly string[]; cycle: readonly string[] }
export interface Scenario { id: 'single' | 'crowd' | 'boss'; name: string; targets: number; targetHp: number; incoming: number; incomingEvery: number; mode?: 'respawn' | 'immortal' | 'island'; startWave?: number }
export interface Health { maxHp: number; finalHp: number; spent: number; healed: number; firstNoSpend: number | null }
export interface CombatResult { dps: number; damage: number; kills: number; alive: boolean; survivedSeconds: number; sources: Record<string, number>; health?: Health }
export const DEFAULT_BASE: Base;
export const REFERENCES: readonly Reference[];
export function buildAt(reference: Reference, budget: number, base?: Base): Stacks;
export function statsOf(stacks: Stacks, base?: Base): { hpMax: number; fireInterval: number; critChance: number; critMult: number; damage: number };
export function totalPicks(stacks: Stacks): number;
export function nameOf(code: string): string;
export function scenariosAtWave(wave: number, crowdStart?: number): Scenario[];
export function measureCombat(stacks: Stacks, base: Base, scenario: Scenario, seed: number, options: { seconds: number; healthMetrics: boolean; periodicHeal?: { every: number; fraction: number } }): CombatResult;

export type Rarity = 'COMMON' | 'RARE' | 'EPIC' | 'LEGENDARY';
export interface ModifierMeta { code: string; rarity: Rarity; maxStacks: number; dungeonOnly?: boolean; duoOnly?: boolean; injectOnly?: boolean }
export const MODIFIER_CATALOG: ModifierMeta[];
export const MODIFIERS_BY_RARITY: Record<Rarity,string[]>;
export interface RunSettings { waves: number; bosses: number[]; director: 'low' | 'medium' | 'high'; normalEvery: number; crowdStart?: number }
export interface RewardEvent { wave: number; source: 'wave' | 'boss' | 'elite'; options: number; beforeFinal: boolean }
export function rewardSchedule(run:RunSettings):RewardEvent[];
export interface SimulationInput { run:RunSettings; base:Base; strategies:unknown[]; trials:number; seed:number; combat?:boolean; combatSeconds?:number; pickPolicy?:'target' | 'damage' }
export interface SimulationSummary { id:string; picks:number; goalRate:number; combat?:Record<Scenario['id'],{dps:{low:number;median:number;high:number}}>; target:Stacks }
export function simulateStrategy(input:SimulationInput,strategy:{id:string;name:string;reference:Reference}):SimulationSummary;
