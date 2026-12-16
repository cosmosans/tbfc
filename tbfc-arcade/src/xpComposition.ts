export type XpSource = {label:string;value:number;color:string};
const esc = (s:string) => s.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;');
/** Proportional segments share the space remaining after square-edged gaps. */
export function xpComposition(sources:XpSource[],total:number) {
  return `<div class="xp-composition" role="img" aria-label="${esc(sources.map(s=>`${s.label}: ${s.value} XP`).join(', '))}"><div class="xp-composition-fill">${sources.filter(s=>s.value>0&&total>0).map(s=>`<span style="flex:${s.value/total};background:${esc(s.color)}"></span>`).join('')}</div></div>`;
}
