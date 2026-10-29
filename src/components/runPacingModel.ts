import { states25, lateBeats } from './runPacingData';

export type PacingLocale = 'ru' | 'en';
export type RunLength = 25 | 50;
export interface PacingWave { wave: number; pressure: number; kind: 'fight' | 'rest' | 'boss'; title: string; detail: string }
const english = [
  ['Orientation', 'Low-budget mixed encounters introduce the current run.'],
  ['Getting comfortable', 'Another mixed encounter lets the player settle into the current conditions.'],
  ['A new task', 'An encounter template with a high share of heavy and burst threats changes the combat task.'],
  ['Concentration', 'Another dangerous encounter sustains the new demands.'],
  ['A change of pace', 'A mixed encounter changes the threat composition as the budget grows.'],
  ['Local pressure', 'A dangerous encounter precedes the first scheduled breather.'],
  ['Relief and recovery', 'A breather uses 40% of the baseline budget, lower pressure caps and a restricted enemy pool.'],
  ['Pressure returns', 'A dangerous encounter follows the breather and a step up in enemy stats.'],
  ['Sustained pressure', 'A second dangerous encounter keeps the player engaged.'],
  ['A contrast in threats', 'A light-enemy template changes the encounter character; delivery varies between generated runs.'],
  ['Relief before the boss', 'A protected breather precedes the boss on wave 12.'],
  ['Climax', 'The first boss encounter is an intended peak in tension.'],
  ['Feeling stronger', 'The boss grants an enhanced bonus. The following wave remains dense and dangerous, but gives the player a chance to feel stronger by using the new upgrade against many enemies.'],
  ['A shift in attention', 'A mixed encounter also opens access to additional elite enemies.'],
  ['Relief and recovery', 'A scheduled breather remains protected from the level profile.'],
  ['Back into combat', 'A mixed encounter follows another step up in enemy stats.'],
  ['Maintaining momentum', 'Mixed encounters continue as the budget grows.'],
  ['A local peak', 'A dangerous encounter precedes the next breather.'],
  ['Release', 'A breather reduces the budget and simultaneous pressure.'],
  ['Re-engagement', 'Mixed encounters resume at a higher stat baseline.'],
  ['Sustained pressure', 'The budget continues to grow while specific compositions vary.'],
  ['A local peak', 'A dangerous encounter precedes the last breather.'],
  ['Recovery before the finale', 'The final scheduled breather in the short arena.'],
  ['Preparing for the finale', 'One mixed encounter separates the last breather from the final boss.'],
  ['Final climax', 'The final boss arrives on wave 25.'],
];

/** The vertical scale is a design hypothesis, not a difficulty or emotion measurement.
 * Long-run beats: generator seed 38291, mixed profile; bosses override ordinary encounters.
 */
export function getPacingWaves(length: RunLength, locale: PacingLocale): PacingWave[] {
  const ru = locale === 'ru';
  const rows = states25.map((row, i) => ({value: row[0], title: ru ? row[1] : english[i][0], detail: ru ? row[2] : english[i][1]}));
  const rests = new Set([7, 11, 15, 19, 23]);
  const bosses = length === 25 ? [12, 25] : [20, 36, 50];
  if (length === 50) {
    const replace = (wave: number, value: number, title: string, detail: string) => { rows[wave-1] = {value,title,detail}; };
    replace(11,1.3,ru?'Разрядка':'Release',ru?'Защищённая передышка; первый босс длинной арены появляется на 20-й волне.':'A protected breather; the long arena’s first boss appears on wave 20.');
    replace(12,3.3,ru?'Возвращение давления':'Pressure returns',ru?'Смешанная встреча после передышки. На 12-й волне длинной арены босса нет.':'A mixed encounter follows the breather. There is no boss on wave 12 of the long arena.');
    replace(13,4,ru?'Новая ступень требований':'A higher challenge',ru?'Опасная встреча после повышения характеристик на выходе из передышки.':'A dangerous encounter follows the stat increase after the breather.');
    replace(23,1.6,ru?'Восстановление':'Recovery',ru?'Передышка между первым боссом и продолжением арены.':'A breather between the first boss and the rest of the arena.');
    replace(24,4,ru?'Возвращение к бою':'Back into combat',ru?'Смешанная встреча после очередной передышки.':'A mixed encounter follows another breather.');
    replace(25,4.2,ru?'Продолжение арены':'The arena continues',ru?'Опасная встреча; 25-я волна длинной арены не является финалом.':'A dangerous encounter; wave 25 is not the end of the long arena.');
    lateBeats.forEach(([beat,rest,name],i)=>{
      const wave=i+26;
      if(rest && wave!==50) rests.add(wave);
      const value=rest?1.5:beat==='peak'||name==='Охота тяжёлых'||name==='Осада призывателя'?4.3:name==='Орда тремя натисками'?2.6:3.5;
      const title=ru?(rest?'Облегчение и восстановление':beat==='peak'?'Локальный пик':beat==='finale'?'Подводка к финалу':'Новая боевая задача'):(rest?'Relief and recovery':beat==='peak'?'A local peak':beat==='finale'?'Approaching the finale':'A new combat task');
      const detail=ru?`${name}. Один из вариантов сгенерированной последовательности.`:rest?'A low-pressure encounter provides recovery space in this generated sequence.':beat==='peak'?'An elite encounter creates a local peak in this generated sequence.':name==='Орда тремя натисками'?'Three surges of light enemies create a change in pressure.':'A different encounter changes the combat task in this generated sequence.';
      rows.push({value,title,detail});
    });
    bosses.forEach((wave,i)=>replace(wave,4.6+i*.2,ru?(i===2?'Финальная кульминация':'Кульминация'):(i===2?'Final climax':'Climax'),ru?`Босс на ${wave}-й волне заменяет обычную встречу.`:`A boss replaces the ordinary encounter on wave ${wave}.`));
  }
  const steps=[...new Set([...rests,...bosses].map(w=>w+1))].filter(w=>w<=length);
  // Both arena lengths share the same upward envelope and vertical scale.
  // Wave 13’s lower local tension reflects the enhanced bonus awarded by the boss.
  const budgetRise=1.2, statRise=.8;
  return rows.map((row,i)=>({wave:i+1,pressure:row.value+budgetRise*i/(length-1)+statRise*steps.filter(w=>w<=i+1).length/Math.max(1,steps.length),kind:bosses.includes(i+1)?'boss':rests.has(i+1)?'rest':'fight',title:row.title,detail:row.detail}));
}

const escape = (value: string) => value.replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
export function pacingSvg(waves: PacingWave[], width: number, locale: PacingLocale, selected=7): string {
  const ru=locale==='ru', height=330, left=ru?88:76, right=20, top=36, bottom=82;
  const x=(wave:number)=>left+(width-left-right)*(wave-1)/(waves.length-1);
  const ceiling=7.4;
  const y=(value:number)=>height-bottom-(height-top-bottom)*(value-1)/(ceiling-1);
  const bosses=waves.filter(w=>w.kind==='boss');
  const text=(px:number,py:number,label:string,anchor='middle')=>`<text x="${px}" y="${py}" text-anchor="${anchor}">${escape(label)}</text>`;
  const color=(wave:PacingWave)=>wave.kind==='boss'?'var(--pacing-boss)':wave.kind==='rest'?'var(--pacing-rest)':'var(--color-accent)';
  const marks=waves.map(w=>{
    const px=x(w.wave),py=y(w.pressure),r=w.kind==='boss'?6:5;
    const shape=w.kind==='fight'?`<circle cx="${px}" cy="${py}" r="3.5"/>`:w.kind==='boss'?`<path d="M${px},${py-r} L${px+r},${py} L${px},${py+r} L${px-r},${py}Z"/>`:`<path d="M${px-r},${py-4} L${px+r},${py-4} L${px},${py+5}Z"/>`;
    return `<g fill="${color(w)}"><title>${escape(`${ru?'Волна':'Wave'} ${w.wave}: ${w.title}`)}</title>${shape}</g>`;
  }).join('');
  const ticks=width<480?[1,...bosses.map(w=>w.wave)]:waves.length===25?[1,7,12,19,25]:[1,10,20,30,36,42,50];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="${ru?'Условное напряжение по волнам. Боссы:':'Schematic tension by wave. Bosses:'} ${bosses.map(w=>w.wave).join(', ')}">
    <title>${ru?'Задуманный ритм забега':'Intended run pacing'}</title>
    ${text(left,18,ru?'Ожидаемое напряжение':'Expected tension','start')}
    ${[[1,ru?'Низкое':'Low'],[(1+ceiling)/2,ru?'Среднее':'Medium'],[ceiling,ru?'Высокое':'High']].map(([v,label])=>`<line x1="${left}" x2="${width-right}" y1="${y(Number(v))}" y2="${y(Number(v))}" class="grid-line"/>${text(left-12,y(Number(v))+4,String(label),'end')}`).join('')}
    <path class="pressure-line" d="${waves.map((w,i)=>`${i?'L':'M'}${x(w.wave)},${y(w.pressure)}`).join(' ')}"/>
    ${bosses.map(w=>`<line x1="${x(w.wave)}" x2="${x(w.wave)}" y1="${y(w.pressure)+9}" y2="${height-bottom}" class="boss-guide"/>`).join('')}
    ${marks}
    <line class="selected-guide" x1="${x(selected)}" x2="${x(selected)}" y1="${top}" y2="${height-bottom}"/>
    ${ticks.map(w=>text(x(w),height-bottom+24,String(w),w===waves.length?'end':w===1?'start':'middle')).join('')}
    ${bosses.map(w=>`<path fill="var(--pacing-boss)" d="M${x(w.wave)},${height-bottom-5} l5 5 -5 5 -5 -5Z"/>${text(x(w.wave),height-bottom+45,ru?'Босс':'Boss',w.wave===waves.length?'end':'middle')}`).join('')}
    ${text((left+width-right)/2,height-3,ru?'Волна арены':'Arena wave')}
  </svg>`;
}
