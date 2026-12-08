import type {Career} from '../careerSeason.ts';
import {bios} from '../lineupRoles.ts';
export function trainingChallenges(c:Career):string[] {
  if(c.careerType!=='captain'||!c.captain)return [];
  const found=new Set<string>(), squad=c.captain.development??{}, trained=new Set<string>(), seen=new Set<string>();
  const growth=new Map<string,Set<string>>();
  const addGrowth=(season:number,round:number,id:string)=>{
    if(id===c.captain!.playerId)return;
    const key=`${season}:${round}`,ids=growth.get(key)??new Set<string>();ids.add(id);growth.set(key,ids);
  };
  const seasons=[...c.history,{season:c.season,reports:c.reports,schedule:c.schedule}];
  const reports=seasons.flatMap(s=>s.reports.map((r,round)=>({r,season:s.season,round}))).sort((a,b)=>a.season-b.season||a.round-b.round);
  for(const [id,p] of Object.entries(squad))for(const entry of p.history??[])
    if(Object.values(entry.changes).some(x=>x.after>x.before))addGrowth(entry.season,entry.round,id);
  const counts=new Map<number,number>(), personallyUsed=new Set<number>();
  for(const week of c.captain.training?.weeks??[])for(const s of week.sessions){
    // An attempted personally-led session also breaks an exclusively delegated season.
    if(s.mode==='lead'&&(s.status==='inProgress'||s.completed||s.result))personallyUsed.add(week.season);
    if(s.status!=='completed'||!s.completed||!s.result||s.result.valid===false||s.result.tier==='Failed'||seen.has(s.opportunityId))continue;
    seen.add(s.opportunityId);counts.set(week.season,(counts.get(week.season)??0)+1);
    const o=week.opportunities?.find(o=>o.id===s.opportunityId);
    if(o?.participants?.length===1&&o.participants[0]===o.playerId)trained.add(o.playerId);
    for(const [id,changes] of Object.entries(s.result.changes))if(Object.values(changes).some(x=>x.after>x.before))addGrowth(week.season,week.round,id);
    if(o&&(o.drillId==='finishing'||(!o.drillId&&o.drill==='Finishing Clinic')))for(const id of o.participants){
      const name=squad[id]?.name;if(!name||id===c.captain.playerId)continue;
      const next=reports.find(x=>(x.season>week.season||(x.season===week.season&&x.round>=week.round))&&x.r.played.includes(name));
      if(next?.r.goals.some(g=>g.club===0&&!g.ownGoal&&g.player===name))found.add('CM-082');
    }
  }
  const eligible=Object.entries(squad).filter(([id,p])=>id!==c.captain!.playerId&&bios[p.name]&&bios[p.name][1]!=='Goalkeeper');
  if(eligible.length&&eligible.every(([id])=>trained.has(id)))found.add('CM-081');
  if([...growth.values()].some(ids=>ids.size>=2))found.add('CM-085');
  for(const season of seasons)if(season.schedule?.length===8&&season.reports.length===8&&(counts.get(season.season)??0)>=10&&!personallyUsed.has(season.season))found.add('CM-084');
  return [...found];
}
