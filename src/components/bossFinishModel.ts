export interface FinishRace {
  dps:number; totalBossHp:number; remainingBossHp:number;
  killSeconds:number; poisonDeathSeconds:number; endSeconds:number;
  playerHp:number; bossHp:number; won:boolean; marginSeconds:number;
}
// Analytical phase slice, not a replay: stage 3, rank 3, lower base-HP bound.
// Game sources: RotFather.ts, bossCatalog.ts, plan.ts and rotfatherPoison.ts.
export const FINISH_RULES={baseBossHp:50000,rankHp:18,stageHp:1.08,phaseHp:.45,poisonPercent:2,poisonInterval:2};
export function finishRace(dps:number,baseBossHp=FINISH_RULES.baseBossHp):FinishRace {
  if(!(Number.isFinite(dps)&&dps>0&&Number.isFinite(baseBossHp)&&baseBossHp>0))throw new Error('Invalid finish-race inputs');
  const totalBossHp=baseBossHp*FINISH_RULES.rankHp*FINISH_RULES.stageHp;
  const remainingBossHp=totalBossHp*FINISH_RULES.phaseHp;
  const killSeconds=remainingBossHp/dps;
  const poisonDeathSeconds=100/FINISH_RULES.poisonPercent*FINISH_RULES.poisonInterval;
  const endSeconds=Math.min(killSeconds,poisonDeathSeconds);
  const won=killSeconds<poisonDeathSeconds;
  return {dps,totalBossHp,remainingBossHp,killSeconds,poisonDeathSeconds,endSeconds,won,
    playerHp:Math.max(0,100-Math.floor((endSeconds+1e-8)/FINISH_RULES.poisonInterval)*FINISH_RULES.poisonPercent),
    bossHp:Math.max(0,FINISH_RULES.phaseHp*100-dps*endSeconds/totalBossHp*100),marginSeconds:poisonDeathSeconds-killSeconds};
}
const escape=(s:string)=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
export function finishRaceSvg(race:FinishRace,width:number,ru:boolean):string {
  const left=52,right=24,top=38,height=330,bottom=62;
  const x=(seconds:number)=>left+(width-left-right)*seconds/race.poisonDeathSeconds;
  const y=(hp:number)=>height-bottom-(height-top-bottom)*hp/100;
  const text=(px:number,py:number,s:string,anchor='middle')=>`<text x="${px}" y="${py}" text-anchor="${anchor}">${escape(s)}</text>`;
  const ticks=Array.from({length:Math.floor(race.endSeconds/2)+1},(_,i)=>i*2);
  const playerPath=ticks.map((t,i)=>`${i?'H':'M'}${x(t)}${i?'':` ${y(100)}`} V${y(100-i*2)}`).join(' ')+` H${x(race.endSeconds)}`;
  const bossPath=`M${x(0)} ${y(45)} L${x(race.endSeconds)} ${y(race.bossHp)}`;
  const finalStart=Math.max(0,race.endSeconds-20);
  const eventLabel=race.won?(ru?'Босс повержен':'Boss defeated'):(ru?'Здоровье исчерпано':'Health depleted');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="${ru?'Расчёт второй фазы: здоровье игрока снижается от яда, здоровье босса — от постоянного DPS.':'Analytical second-phase model: poison reduces player health and constant DPS reduces boss health.'}">
    <title>${ru?'Гонка за добивание':'A race to finish the boss'}</title>
    <rect x="${x(finalStart)}" y="${top}" width="${x(race.endSeconds)-x(finalStart)}" height="${height-bottom-top}" class="finish-window"/>
    ${[0,25,50,75,100].map(hp=>`<line x1="${left}" x2="${width-right}" y1="${y(hp)}" y2="${y(hp)}" class="grid-line"/>${text(left-10,y(hp)+4,`${hp}%`,'end')}`).join('')}
    ${text(left,18,width<450?'HP, %':ru?'Оставшееся здоровье':'Remaining health','start')}
    <path d="${playerPath}" class="player-line"/><path d="${bossPath}" class="boss-line"/>
    <line x1="${x(race.poisonDeathSeconds)}" x2="${x(race.poisonDeathSeconds)}" y1="${top}" y2="${height-bottom}" class="deadline-line"/>
    <circle cx="${x(race.endSeconds)}" cy="${y(race.playerHp)}" r="4" class="player-dot"/>
    <circle cx="${x(race.endSeconds)}" cy="${y(race.bossHp)}" r="4" class="boss-dot"/>
    ${text(width-right,18,eventLabel,'end')}
    ${[0,25,50,75,100].filter((_,i)=>width>=450||i%2===0).map(t=>text(x(t),height-bottom+23,String(t),t===0?'start':t===100?'end':'middle')).join('')}
    ${text((left+width-right)/2,height-5,ru?'Секунды после начала отравления':'Seconds after poison starts')}
  </svg>`;
}
