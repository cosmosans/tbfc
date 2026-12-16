import type {Career} from '../careerSeason.ts';
export type CareerLiveEvidence={calledPassReceived?:boolean;encouragedGoal?:boolean;spectatedAfterSub?:boolean;subbedOffWhileUndecided?:boolean};
export function liveCareerChallenges(c:Career):string[]{
 if(c.careerType!=='player')return [];
 const found=new Set<string>();
 for(const r of [...c.history.flatMap(s=>s.reports),...c.reports]){
  if(r.mode!=='burner')continue;
  const e=r.evidence?.careerChallenges;if(!e)continue;
  if(e.calledPassReceived)found.add('CM-038');
  if(e.encouragedGoal)found.add('CM-039');
  if(e.spectatedAfterSub)found.add('CM-044');
  if(e.subbedOffWhileUndecided&&(r.score[0]>r.score[1]||(r.score[0]===r.score[1]&&r.pens&&r.pens[0]>r.pens[1])))found.add('CM-045');
 }
 return [...found];
}
export function spectatorChallengeTime(previous:number,elapsed:number,eligible:boolean){
 return eligible?previous+Math.min(.05,Math.max(0,elapsed)):0;
}
