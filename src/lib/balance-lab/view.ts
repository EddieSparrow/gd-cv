import type { Comparison, EditableRarity, ScenarioId } from './comparison';
export function rarityName(value:EditableRarity,ru:boolean):string {
 return ru?({COMMON:'Обычная',RARE:'Редкая',EPIC:'Эпическая'}[value]):({COMMON:'Common',RARE:'Rare',EPIC:'Epic'}[value]);
}
export function scenarioName(value:ScenarioId,ru:boolean):string {
 return ru?({boss:'Босс-манекен',single:'Одиночная цель',crowd:'Толпа'}[value]):({boss:'Boss dummy',single:'Single target',crowd:'Crowd'}[value]);
}
const fmt=(n:number,ru:boolean,digits=0)=>n.toLocaleString(ru?'ru-RU':'en-US',{maximumFractionDigits:digits});
function rateCell(rate:number,ru:boolean,changed:boolean){
 return `<td><strong>${fmt(rate*100,ru,1)}%</strong><div class="rate-track" aria-hidden="true"><span class="${changed?'new-rate':'old-rate'}" style="width:${rate*100}%"></span></div></td>`;
}
function dpsCell(value:{low:number;median:number;high:number},ru:boolean){
 return `<td><strong>${fmt(value.median,ru)}</strong><small>${fmt(value.low,ru)}–${fmt(value.high,ru)}</small></td>`;
}
export function renderResults(result:Comparison,original:EditableRarity,ru:boolean):string {
 const before=ru?'Исходный вариант':'Baseline';const after=ru?'После изменения':'After the edit';
 const scenario=result.input.scenario;
 return `<table><thead><tr><th scope="col">${ru?'Что проверяем':'What we check'}</th><th scope="col">${before}<span>${rarityName(original,ru)}</span></th><th scope="col">${after}<span>${rarityName(result.input.rarity,ru)}</span></th></tr></thead><tbody>${result.current.map((row,index)=>{
  const base=result.baseline[index],blood=row.id==='blood';
  const title=blood?(ru?'Кровавый билд':'Blood build'):(ru?'Ядовитый билд':'Poison build');
  const combination=blood?'Bloodletting + Steel Heart':'Venom Drip + Virulence';
  return `<tr class="group ${row.id}"><th colspan="3"><span class="build-dot" aria-hidden="true"></span>${title}${blood?'':`<small>${ru?'Проверка влияния на другое направление':'Checking the effect on another strategy'}</small>`}</th></tr>
   <tr><th scope="row">${ru?'Собрана ключевая комбинация':'Key combination acquired'}<span>${combination}</span></th>${rateCell(base.goalRate,ru,false)}${rateCell(row.goalRate,ru,true)}</tr>
   <tr><th scope="row">${ru?'Нанесённый DPS':'Damage dealt per second'}<span>${ru?'Медиана · диапазон P10–P90':'Median · P10–P90 range'}</span></th>${dpsCell(base.dps[scenario],ru)}${dpsCell(row.dps[scenario],ru)}</tr>`;
 }).join('')}</tbody></table>`;
}
export function renderInsight(result:Comparison,original:EditableRarity,ru:boolean):string {
 if(result.input.rarity===original)return ru?'Исходная редкость: оба столбца показывают одинаковый результат.':'Original rarity: both columns show the same result.';
 const points=(result.current[0].goalRate-result.baseline[0].goalRate)*100;
 const base=result.baseline[1].dps[result.input.scenario].median;
 const delta=base>0?(result.current[1].dps[result.input.scenario].median/base-1)*100:0;
 const signed=(n:number)=>`${n<0?'−':n>.049?'+':''}${fmt(Math.abs(n),ru,1)}`;
 return ru?`Комбинация крови: ${signed(points)} п.п. · медиана DPS яда: ${signed(delta)}%. Изменилась редкость одной способности.`:`Blood combination: ${signed(points)} pp · median poison DPS: ${signed(delta)}%. Only one ability’s rarity changed.`;
}
