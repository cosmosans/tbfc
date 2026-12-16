import { buildTrainingRecap } from './trainingRecap.ts';
import { drillCatalog, drillId } from './captainDrills.ts';
import type { Attribute } from './careerDevelopment.ts';
import { loadSlot, saveSlot } from './careerStore.ts';
import { currentTraining, beginTrainingSession, finishTrainingSession, emptyTrainingMetrics, abandonTraining } from './captainTraining.ts';
import type { PracticeOpportunity, PracticeSession, TrainingMetrics, TrainingResult } from './captainTraining.ts';
export type PracticeProgress={metrics:TrainingMetrics;open:boolean;delivered:boolean;shot:boolean};
export type PracticeStep=PracticeOpportunity & {mode:PracticeSession['mode'];order:number;captainName:string;names:string[];pace:number;progress:PracticeProgress;result?:TrainingResult};
export type PracticeLaunch={slot:number;careerId:string;week:string;sandbox?:boolean};
export function abandonPractice(launch:PracticeLaunch) {
  const state=readPractice(launch);
  if(!state||!abandonTraining(state.c))return false;
  const week=currentTraining(state.c)!;
  week.recap=buildTrainingRecap(state.c,week);
  savePractice(launch,state.c);
  return true;
}
export function readPractice(launch:PracticeLaunch) {
  const c=launch.sandbox ? JSON.parse(sessionStorage.getItem('tbfc.training-test') ?? 'null') as import('./careerSeason').Career | null : loadSlot(launch.slot),w=c&&currentTraining(c);
  if(!c||c.id!==launch.careerId||!w?.started||w.key!==launch.week||c.day>=5||c.reports.length!==c.round)return null;
  const steps=w.sessions.filter(s=>s.mode==='lead'&&['scheduled','inProgress','completed'].includes(s.status)).map((s,i)=>({...w.opportunities.find(o=>o.id===s.opportunityId)!,mode:s.mode,order:i+1,captainName:c.player,pace:c.captain!.development![w.opportunities.find(o=>o.id===s.opportunityId)!.playerId].attributes.Pace,names:w.opportunities.find(o=>o.id===s.opportunityId)!.participants.map(id=>c.captain!.development![id].name),progress:{metrics:s.metrics??emptyTrainingMetrics(),open:!!s.attemptOpen,delivered:!!s.attemptDelivered,shot:!!s.attemptShot},result:s.result}));
  return {c,steps,pending:steps.filter(s=>!s.result)};
}
export type PracticeEvent='resume'|'begin'|'delivery'|'shot'|'goal'|'save'|'miss'|'timeout'|'success'|'action'|'pair';
export function practiceEvent(launch:PracticeLaunch,id:string,event:PracticeEvent,actor?:string,attribute?:Attribute,partner?:string):PracticeProgress|null {
  const state=readPractice(launch);if(!state||state.pending[0]?.id!==id)return null;
  if(!beginTrainingSession(state.c,id))return null;
  const s=currentTraining(state.c)!.sessions.find(s=>s.opportunityId===id)!;
  const m=s.metrics!;
  // An interrupted attempt is consumed, not rerolled. Completed attempts survive reload.
  if(event==='resume')s.attemptOpen=false;
  else if(event==='begin'){
    if(s.attemptOpen||m.attempts>=drillCatalog[drillId(state.pending[0])].attempts)return null;
    m.attempts++;if(drillId(state.pending[0])!=='finishing')m.successes??=0;s.attemptOpen=true;s.attemptDelivered=false;s.attemptShot=false;
  } else if(!s.attemptOpen)return null;
  else if(event==='action'){
    const step=state.pending[0],pid=step.participants.find(pid=>state.c.captain!.development![pid].name===actor);
    if(!pid||!attribute)return null;
    const actions=m.actions??={};const stats=actions[pid]??={};stats[attribute]=Math.min(100,(stats[attribute]??0)+1);
  }else if(event==='pair'){
    const step=state.pending[0],ids=[actor,partner].map(name=>step.participants.find(pid=>state.c.captain!.development![pid].name===name));
    if(ids.every(Boolean)&&ids[0]!==ids[1]){const key=ids.sort().join('|');const pairs=m.partnerships??={};pairs[key]=(pairs[key]??0)+1;}
  }else if(event==='success'){m.successes=(m.successes??0)+1;s.attemptOpen=false;}
  else if(event==='delivery'&&!s.attemptDelivered){s.attemptDelivered=true;m.deliveries++;}
  else if(event==='shot'&&s.attemptDelivered&&!s.attemptShot){s.attemptShot=true;m.shots++;}
  else if(['goal','save','miss'].includes(event)&&s.attemptShot){
    if(event==='goal'){m.goals++;m.onTarget++;}else if(event==='save')m.onTarget++;
    s.attemptOpen=false;
  } else if(event==='timeout')s.attemptOpen=false;
  savePractice(launch,state.c);
  return {metrics:{...m},open:!!s.attemptOpen,delivered:!!s.attemptDelivered,shot:!!s.attemptShot};
}
export function completePracticeStep(launch:PracticeLaunch,id:string):TrainingResult|null {
  const state=readPractice(launch);
  if(!state||state.pending[0]?.id!==id||!finishTrainingSession(state.c,id))return null;
  const result=currentTraining(state.c)!.sessions.find(s=>s.opportunityId===id)!.result!;
  savePractice(launch,state.c);return result;
}

function savePractice(launch:PracticeLaunch,c:import("./careerSeason").Career) {
  if(launch.sandbox)sessionStorage.setItem("tbfc.training-test",JSON.stringify(c));
  else saveSlot(launch.slot,c);
}
