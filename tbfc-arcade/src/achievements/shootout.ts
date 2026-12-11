import {shootout, type Kick, type Side} from '../shootoutRules.ts';
export function completedShootout(data:{kicks:Kick[];first:Side;limit:3|5|7}|undefined) {
  if(!data || ![0,1].includes(data.first) || ![3,5,7].includes(data.limit))return null;
  const before:Kick[]=[];
  for(const kick of data.kicks){
    const state=shootout(before,data.first,data.limit);
    if(state.winner!==null || state.next!==kick.side || !['Goal','Save','Wide','Woodwork'].includes(kick.outcome))return null;
    before.push(kick);
  }
  const final=shootout(before,data.first,data.limit);
  return final.winner===null ? null : {winner:final.winner,kicks:before};
}
export function perfectWinningShootout(data:Parameters<typeof completedShootout>[0],team:number):boolean {
  const final=completedShootout(data),mine=final?.kicks.filter(k=>k.side===team)??[];
  return final?.winner===team && mine.length>0 && mine.every(k=>k.outcome==='Goal');
}
export function missedEveryPenalty(data:Parameters<typeof completedShootout>[0],team:number):boolean {
  const final=completedShootout(data),mine=final?.kicks.filter(k=>k.side===team)??[];
  return !!final && mine.length>0 && mine.every(k=>k.outcome!=='Goal');
}
