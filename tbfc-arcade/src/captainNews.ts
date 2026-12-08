import type {Career} from './careerSeason';
import {inboxName} from './captainInbox';

/** Read-only news derived from saved events; no progression or notification mutations. */
export function captainNews(c:Career) {
  const news:{key:string;text:string;season:number;round:number;day:number;name:string;answer?:string}[]=[];
  const add=(key:string,name:string,text:string,season:number,round:number,day:number)=>news.push({key,name,text,season,round,day});
  const gains=(key:string,name:string,changes:Record<string,{before:number;after:number}|undefined>,season:number,round:number,day:number)=>{
    for(const [attribute,change] of Object.entries(changes))if(change&&change.after>change.before)
      add(`${key}:${attribute}`,name,`+${change.after-change.before} ${attribute}`,season,round,day);
  };
  for(const p of Object.values(c.captain?.development??{}))for(const h of p.history){
    const [season,round]=h.fixtureId.split(':').map(Number);
    gains(`match:${h.fixtureId}:${p.name}`,p.name,h.changes,season,round,5);
  }
  for(const week of c.captain?.training?.weeks??[])for(const session of week.sessions){
    const r=session.result;
    if(!session.completed||!r||r.valid===false||r.tier==='Failed')continue;
    for(const [id,changes] of Object.entries(r.changes)){
      const name=inboxName(id);
      add(`training:${session.opportunityId}:${id}`,name,"completed training",r.season,r.round,r.day);
      gains(`training:${session.opportunityId}:${id}`,name,changes,r.season,r.round,r.day);
    }
  }
  for(const [id,vibe] of Object.entries(c.captain?.vibes??{}))for(const e of vibe.events)
    if(e.adjustment) add(`vibe:${id}:${e.id}`,inboxName(id),`${e.adjustment>0?'+':''}${e.adjustment} Vibe`,e.season,e.round,e.day);
  for(const r of c.captain?.recognition??[])if(r.status==='awarded'&&r.selected)
    add(`award:${r.matchId}`,inboxName(r.selected),"named Player of the Match",r.season,r.round,5);
  for(const item of c.captain?.inbox?.items??[])if(item.kind==='training')
    add(`request:${item.id}`,inboxName(item.playerId),"requests training",item.season,item.round,item.day);
  for(const e of c.week.events)if(e.name!==c.player&&e.day<=c.day)
    news.push({key:`availability:${e.name}:${e.day}`,text:'',name:e.name,answer:e.answer,season:c.season,round:c.round,day:e.day});
  const seen=new Set<string>();
  return news.sort((a,b)=>b.season-a.season||b.round-a.round||b.day-a.day)
    .filter(n=>!seen.has(n.key)&&!!seen.add(n.key)).slice(0,8);
}
