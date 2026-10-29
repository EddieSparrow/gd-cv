/** Portfolio slice of EndlessLab/plan.ts: real prices, roles, profile weights,
 * feasible role allocation and passive-heavy caps. One encounter (Brutes with
 * cover), unlocked ordinary enemies only. No elites, summons, spawn scheduling,
 * HP/damage scaling or director; not a full-game difficulty simulation. */
export type Profile = 'heavy' | 'mixed' | 'swarm';
type Role = 'heavy' | 'ranged' | 'burst' | 'melee';
export const enemies: { id: string; price: number; role: Role; ru: string; en: string }[] = [
  {id:'big',price:7,role:'heavy',ru:'Громила',en:'Brute'},
  {id:'armored',price:3,role:'heavy',ru:'Бронированный',en:'Armored skeleton'},
  {id:'archer',price:3,role:'ranged',ru:'Лучник',en:'Archer'},
  {id:'mage',price:4,role:'ranged',ru:'Маг',en:'Mage'},
  {id:'pyro',price:5,role:'ranged',ru:'Пиромант',en:'Pyromancer'},
  {id:'bomber',price:3,role:'burst',ru:'Бомбер',en:'Bomber'},
  {id:'skeleton',price:1,role:'melee',ru:'Скелет',en:'Skeleton'},
];
function random(seed: number) {
  let value = seed >>> 0 || 1;
  return () => { value ^= value << 13; value ^= value >>> 17; value ^= value << 5; return (value >>> 0) / 4294967296; };
}
function reachable(total: number, prices: number[]) {
  const sums = Array<boolean>(total + 1).fill(false); sums[0] = true;
  for (let n=1;n<=total;n++) sums[n]=prices.some(price=>price<=n && sums[n-price]);
  return sums;
}
function allocate(total: number, weights: number[]) {
  const sum=weights.reduce((a,b)=>a+b,0), exact=weights.map(w=>total*w/sum), result=exact.map(Math.floor);
  const order=exact.map((v,i)=>({i,f:v-result[i]})).sort((a,b)=>b.f-a.f);
  const left=total-result.reduce((a,b)=>a+b,0);
  for(let i=0;i<left;i++)result[order[i].i]++;
  return result;
}
function feasible(total: number, targets: number[], prices: number[][]) {
  let states=new Map<number,{cost:number;budgets:number[]}>([[0,{cost:0,budgets:[]}]]);
  for(let role=0;role<prices.length;role++) {
    const sums=reachable(total,prices[role]), next=new Map<number,{cost:number;budgets:number[]}>();
    const limit=role===3 ? Math.floor(total*.08):total;
    for(const [spent,state] of states) for(let amount=0;amount+spent<=total && amount<=limit;amount++) {
      if(!sums[amount])continue;
      const sum=spent+amount, cost=state.cost+(amount-targets[role])**2;
      if(!next.has(sum) || cost<next.get(sum)!.cost)next.set(sum,{cost,budgets:[...state.budgets,amount]});
    }
    states=next;
  }
  for(let spent=total;spent>=0;spent--) if(states.has(spent))return states.get(spent)!.budgets;
  throw new Error('Cannot allocate wave budget');
}
export function buildWave(budget: number, profile: Profile, seed=37, bigLimit=2, armoredLimit=4) {
  budget=Math.round(Math.max(12,Math.min(108,budget)));
  bigLimit=Math.round(Math.max(0,Math.min(6,bigLimit)));
  armoredLimit=Math.round(Math.max(0,Math.min(8,armoredLimit)));
  const draw=random(seed), roles:Role[]=['heavy','ranged','burst','melee'];
  // Sum of the three authored beats: {heavy:3,ranged:3},
  // {ranged:4,burst:2}, {ranged:3,melee:.5}; profileEncounter applies per beat.
  const weights=[profile==='heavy'?8.375:profile==='swarm'?.3:3,10,2,.5];
  const pools=roles.map(role=>enemies.map((e,i)=>({e,i})).filter(({e})=>e.role===role &&
    (profile!=='swarm'||(e.id!=='big'&&e.id!=='pyro'))));
  const budgets=feasible(budget,allocate(budget,weights),pools.map(pool=>pool.map(({e})=>e.price)));
  const before=enemies.map(()=>0);
  pools.forEach((pool,role)=>{
    let remaining=budgets[role];
    const sums=reachable(remaining,pool.map(({e})=>e.price));
    const preferred=profile==='heavy'&&role===0?pool.find(({e})=>e.id==='big'):undefined;
    const lead=preferred&&draw()<.8?preferred:pool[Math.floor(draw()*pool.length)];
    while(remaining>0){
      const choices=pool.filter(({e})=>e.price<=remaining&&sums[remaining-e.price]);
      const chosen=choices.includes(lead)&&draw()<.65?lead:choices[Math.floor(draw()*choices.length)];
      before[chosen.i]++;remaining-=chosen.e.price;
    }
  });
  const remainder=budget-budgets.reduce((a,b)=>a+b,0);before[6]+=remainder;
  const after=[...before];let freed=0;
  for(const [i,limit] of [[0,bigLimit],[1,armoredLimit]]){
    const excess=Math.max(0,after[i]-limit);after[i]-=excess;freed+=excess*enemies[i].price;
  }
  const rerouted=freed, support=[2,3,4,5], sums=reachable(freed,support.map(i=>enemies[i].price));
  while(freed>0){
    const choices=support.filter(i=>enemies[i].price<=freed&&sums[freed-enemies[i].price]);
    if(!choices.length)throw new Error('Cannot reinvest capped heavy budget');
    const i=choices[Math.floor(draw()*choices.length)];after[i]++;freed-=enemies[i].price;
  }
  return {before,after,rerouted,budget};
}
