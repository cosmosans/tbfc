import type {Career} from '../careerSeason.ts';
/** Count explicit obligations, not ordinary requests or inferred follow-through. */
export function promiseChallenges(c:Career):string[] {
  if(c.careerType!=='captain'||!c.captain)return [];
  const promises=new Map<string,{season:number;fulfilled:boolean}>();
  for(const item of c.captain.inbox?.items??[]){
    if(item.kind!=='opportunity'||item.response!=='accept')continue;
    promises.set(`inbox:${item.id}`,{season:item.season,fulfilled:item.outcome==='fulfilled'});
  }
  for(const week of c.captain.training?.weeks??[])for(const o of week.opportunities??[]){
    if(!o.commitment)continue;
    promises.set(`training:${o.id}`,{season:week.season,fulfilled:o.commitment.status==='fulfilled'});
  }
  const found:string[]=[],records=[...promises.values()];
  const fulfilled=records.filter(p=>p.fulfilled).length;
  if(fulfilled>=1)found.push('CM-107');
  if(fulfilled>=10)found.push('CM-108');
  const trackedFrom=c.captain.training?.promiseTrackingFromSeason;
  if(trackedFrom!==undefined)for(const season of [...c.history,{season:c.season,reports:c.reports,schedule:c.schedule}]){
    if(season.season<trackedFrom||season.schedule?.length!==8||season.reports.length!==8)continue;
    const obligations=records.filter(p=>p.season===season.season);
    if(obligations.length>=5&&obligations.every(p=>p.fulfilled)){found.push('CM-109');break;}
  }
  return found;
}
