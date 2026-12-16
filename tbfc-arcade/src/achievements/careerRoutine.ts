import type {Career} from '../careerSeason.ts';
export type SleepProgress={lastDay:number;streak:number;best:number;count:number};
export function recordCareerSleep(c:Career){
 if(!c.captain||c.careerType!=='captain')return;
 // Same day numbering as the career calendar. Matchday gaps break consecutive days.
 const day=(c.season-1)*63+c.round*7+c.day;
 const previous=c.captain.sleepProgress;
 if(previous?.lastDay===day)return;
 const streak=previous&&previous.lastDay===day-1?previous.streak+1:1;
 c.captain.sleepProgress={lastDay:day,streak,best:Math.max(previous?.best??0,streak),count:(previous?.count??0)+1};
}
export function routineChallenges(c:Career):string[]{
 const found:string[]=[];
 if(c.careerType==='captain'){
  if((c.captain?.sleepProgress?.count??0)>=1)found.push('CM-049');
  if((c.captain?.sleepProgress?.best??0)>=7)found.push('CM-126');
 }
 if(c.careerType==='player')for(const season of [...c.history,{reports:c.reports,schedule:c.schedule}]){
  if(season.schedule?.length===8&&season.reports.length===8&&season.reports.every(r=>r.mode==='burner'&&r.simulated===false&&r.simulatedFrom===undefined&&r.played.includes(c.player))){found.push('CM-046');break;}
 }
 return found;
}
