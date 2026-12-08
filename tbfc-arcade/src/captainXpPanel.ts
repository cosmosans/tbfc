import type {Report} from './careerSeason';
import {xpComposition} from './xpComposition';
import {audio} from './matchAudio';
import {readRenderPreferences} from './renderModes';
export function captainXpSummary(report?:Report) {
  if(!report)return `<p class="cc-xp-empty">Your captain's journey begins on matchday.</p>`;
  const xp=report.captainExperience;
  const total=report.captainXpEarned ?? (xp ? xp.after-xp.before : 0);
  if(!xp)return `<small class="cc-xp-caption">LAST MATCH</small><strong class="cc-xp-total">+${total} XP</strong><p>Source breakdown unavailable for this older match.</p>`;
  const sources=[
    {label:'Match result',value:xp.result,color:'#DF7438'},
    {label:'Team goals',value:xp.teamGoals,color:'#C6A05D'},
    {label:'Attribute notches',value:xp.notches,color:'#3D9D65'},
    {label:'Attribute upgrades',value:xp.attributePoints,color:'#54B780'},
    {label:'Players improved',value:xp.playersImproved,color:'#80BA8C'},
  ];
  const percent=total>0?Math.round((xp.notches+xp.attributePoints+xp.playersImproved)/total*100):0;
  return `<div class="cc-xp-reward" data-total="${total}"><small class="cc-xp-caption">LAST MATCH</small><strong class="cc-xp-total">+${total} XP</strong>${xpComposition(sources,total)}<div class="cc-xp-sources">${sources.map(s=>`<div class="cc-xp-source${s.value===0?' is-zero':''}"><i style="background:${s.color}"></i><span>${s.label}</span><b>+${s.value} XP</b></div>`).join('')}</div><div class="cc-xp-development"><span>XP earned through squad development</span><strong>${percent}%</strong></div></div>`;
}
export function animateCaptainXp(panel:HTMLElement) {
  if(readRenderPreferences().reducedMotion || matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const total=Number(panel.dataset.total), hero=panel.querySelector<HTMLElement>('.cc-xp-total')!;
  const start=performance.now();
  hero.textContent='+0 XP';
  const tick=(now:number)=>{
    if(!panel.isConnected)return;
    const progress=Math.min(1,(now-start)/700);
    hero.textContent=`+${Math.round(total*(1-(1-progress)**3))} XP`;
    if(progress<1)requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  panel.querySelector('.xp-composition-fill')?.animate([{clipPath:'inset(0 100% 0 0)'},{clipPath:'inset(0 0% 0 0)'}],{duration:800,easing:'ease-out'});
  panel.querySelectorAll<HTMLElement>('.cc-xp-source b').forEach((value,i)=>{
    const animation=value.animate([{opacity:0,transform:'translateY(5px)'},{opacity:1,transform:'translateY(0)'}],{duration:180,delay:500+i*100,fill:'backwards'});
    animation.finished.then(()=>{if(panel.isConnected&&value.textContent!=='+0 XP')audio.notchImpact();}).catch(()=>{});
  });
  panel.querySelector('.cc-xp-development')?.animate([{opacity:0},{opacity:1}],{duration:220,delay:1100,fill:'backwards'});
}
