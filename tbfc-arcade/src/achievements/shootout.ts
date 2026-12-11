import {shootout, type Kick, type Side} from '../shootoutRules.ts';
export function perfectWinningShootout(data:{kicks:Kick[];first:Side;limit:3|5|7}|undefined,team:number):boolean {
  if(!data || ![0,1].includes(data.first) || ![3,5,7].includes(data.limit))return false;
  const before:Kick[]=[];
  for(const kick of data.kicks){
    const state=shootout(before,data.first,data.limit);
    if(state.winner!==null || state.next!==kick.side || !['Goal','Save','Wide','Woodwork'].includes(kick.outcome))return false;
    before.push(kick);
  }
  const mine=before.filter(k=>k.side===team);
  return shootout(before,data.first,data.limit).winner===team && mine.length>0 && mine.every(k=>k.outcome==='Goal');
}
