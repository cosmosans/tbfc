import seed from './expansion-seed.json' with {type:'json'};
import {eligible, type Context, type Policy} from './eligibility.ts';
import {penaltyStakes, shootout} from '../shootoutRules.ts';
import type {Goal, Result} from './engine.ts';

const active = new Set(['EXP-008','EXP-035','EXP-107','EXP-005','EXP-046','EXP-027','EXP-028','EXP-010','EXP-045','EXP-002','EXP-003','EXP-JAN-MOONEY','EXP-ROCKET-MAN',
  'EXP-011','EXP-014','EXP-015','EXP-018','EXP-029','EXP-033','EXP-038','EXP-042','EXP-043','EXP-044',
  'EXP-048','EXP-049','EXP-052','EXP-053','EXP-054','EXP-055','EXP-057','EXP-059','EXP-061',
  'EXP-067','EXP-070','EXP-071','EXP-072','EXP-075','EXP-077','EXP-079','EXP-083','EXP-086',
  'EXP-088','EXP-090','EXP-091','EXP-094','EXP-096','EXP-097','EXP-099','EXP-101','EXP-104',
  'EXP-105','EXP-106','EXP-111','EXP-136','EXP-141']);
export const expansionDefinitions = seed.map(d=>({...d,policy:d.policy as Policy,
  live:d.status==='Approved' && (active.has(d.id) || d.category==='Mode Mastery')}));
export const snowMasteryStadiums = ['school','westend','southside','eastside','topdeck'];
export type Performance = {
  humanTackleRuns:Record<string,number>[]; bestHumanTackleRuns:Record<string,number>[];
  tackles:Record<string,number>[]; fouls:Record<string,number>[]; saves:Record<string,number>[];
  saveRuns:number[]; bestSaveRuns:number[]; sliding:number[]; meghanSliding:number[]; concededAfterFormation:boolean[];
};
export const freshPerformance = ():Performance=>({humanTackleRuns:[{},{}],bestHumanTackleRuns:[{},{}],tackles:[{},{}],fouls:[{},{}],saves:[{},{}],saveRuns:[0,0],bestSaveRuns:[0,0],sliding:[0,0],meghanSliding:[0,0],concededAfterFormation:[false,false]});

export function evaluateExpansion(c:Context,r:Result,goals:Goal[],team:number,stats:Performance,
  add:(key:string,n?:number)=>number,count:(key:string)=>number,offer:(id:string,condition?:boolean)=>void, completed=true) {
  const rival=1-team,win=r.score[team]>r.score[rival], clean=r.score[rival]===0;
  const attacking=goals.filter(g=>g.team===team && g.playerTeam===team && !g.ownGoal);
  const scorerCounts=(list:Goal[])=>{const m=new Map<string,number>();for(const g of list)m.set(g.player,(m.get(g.player)??0)+1);return m;};
  const score=[0,0];let deficit=0;
  for(const g of goals){score[g.team]+=g.points;deficit=Math.max(deficit,score[rival]-score[team]);}
  const award=(id:string,condition:boolean)=>offer(id,condition);
  award('EXP-002',eligible(c,{class:'humanAction'}) && r.clubs[team]==='Turf Burners FC' && (stats.bestHumanTackleRuns[team].Chris??0)>=5);
  if(eligible(c,{class:'competitive'})) {
    if(r.clubs[team]==='Turf Burners FC') {
      award('EXP-027',attacking.some(g=>g.player==='Chris' && g.assist==='Meghan') && attacking.some(g=>g.player==='Meghan' && g.assist==='Chris'));
      award('EXP-005',attacking.some(g=>g.player==='Steven' && g.speedDemon));
      award('EXP-028',attacking.some(g=>g.fromSean));
      for(const [id,player] of [['EXP-JAN-MOONEY','Jan']])
        award(id,(stats.tackles[team][player]??0)>=5 && !(stats.fouls[team][player]>0));
      award('EXP-ROCKET-MAN',attacking.some(g=>g.player==='Bjorn' && g.outsideBox===true));
      award('EXP-011',(stats.saves[team].Sean??0)>=10);
      award('EXP-029',win && clean && ['Chris','Jeremy','Jan'].every(p=>(stats.tackles[team][p]??0)>0));
      award('EXP-033',win && r.score[team]===5 && clean && attacking.length===5 && scorerCounts(attacking).size===5);
    }
    award('EXP-010',attacking.some(g=>(stats.tackles[team][g.player]??0)>=5 && attacking.some(other=>other.assist===g.player)));
    award('EXP-018',stats.bestSaveRuns[team]>=3);
    // Standard matches are 50 in-game minutes. The decisive goal takes the
    // winner past the losing side's FINAL score, not merely into an early lead.
    if(win){let scored=0;const winner=goals.find(g=>g.team===team && (scored+=g.points)>r.score[rival]);
      award('EXP-015',!!winner && !winner.ownGoal && winner.playerTeam===team && winner.minute>=45 && winner.minute<=50);}
    const credited=goals.filter(g=>g.team===team);
    award('EXP-035',win && credited.length>0 && credited.reduce((sum,g)=>sum+g.points,0)===r.score[team] && credited.every(g=>!g.ownGoal && g.playerTeam===team && g.kind==='open' && !!g.assist?.trim() && g.assist!==g.player));
    award('EXP-038',win && r.score[rival]>=3);
    award('EXP-136',win && goals.some(g=>g.playerTeam===team && g.ownGoal));
    award('EXP-141',stats.concededAfterFormation[team]);
  }
  if(!eligible(c,{class:'modeSpecific'}))return;
  award('EXP-014',r.clubs[team]==='Turf Burners FC' && attacking.some(g=>g.player==='Pam' && g.header===true));
  switch(c.mode) {
    case 'street': {
      award('EXP-046',attacking.some(g=>Number.isFinite(g.regainedSeconds) && g.regainedSeconds!>=0 && g.regainedSeconds!<=5));
      award('EXP-045',goals.some(g=>g.team===team && g.bankShot===true));
      award('EXP-042',win && clean);
      const everyone=r.starters[team].length===r.teamSize && r.starters[team].every(p=>attacking.some(g=>g.player===p));
      award('EXP-043',r.teamSize===3 && everyone);award('EXP-044',r.teamSize===5 && everyone);break;
    }
    case 'snowpocalypse': {
      award('EXP-003',r.clubs[team]==='Turf Burners FC' && add('exp:meghan-snow-slide-metres',stats.meghanSliding[team])>=100);
      award('EXP-048',win);award('EXP-049',clean);
      if(win && snowMasteryStadiums.includes(c.stadium))add(`exp:snow-win:${c.stadium}`);
      award('EXP-052',snowMasteryStadiums.every(s=>count(`exp:snow-win:${s}`)>0));
      award('EXP-053',add('exp:snow-slide-metres',stats.sliding[team])>=100);
      const burns=attacking.filter(g=>g.burn).length;award('EXP-054',burns>=1);award('EXP-055',burns>=3);break;
    }
    case 'longRange': {
      const doubled=attacking.filter(g=>g.points===2);
      award('EXP-057',doubled.length>=5);award('EXP-059',[...scorerCounts(doubled).values()].some(n=>n>=3));award('EXP-061',doubled.some(g=>g.curved));break;
    }
    case 'firstToFive': {
      if(r.targetScore!==5)break;
      award('EXP-067',win && r.score[team]===5 && r.score[rival]===4);
      award('EXP-070',win && goals.length>=3 && goals.slice(0,3).every(g=>g.team===rival));
      award('EXP-071',win && r.score[team]===5 && attacking.length===5 && scorerCounts(attacking).size===1);break;
    }
    case 'inferno': award('EXP-072',win);award('EXP-075',win && clean);award('EXP-077',win && deficit>=2);break;
    case 'survival': award('EXP-079',win);award('EXP-083',clean && r.eliminations[team]>=4);award('EXP-086',r.score[team]<r.score[rival] && r.eliminations[rival]>=4);break;
    case 'airBalls': {
      award('EXP-088',attacking.length>0);
      const volleys=attacking.filter(g=>g.finish==='VOLLEY').length;
      award('EXP-090',volleys>=3);award('EXP-091',volleys>0 && attacking.some(g=>g.header));
      award('EXP-094',attacking.some(g=>g.burn && ['HEADER','VOLLEY','BICYCLE KICK'].includes(g.finish??'')));
      if(win)award('EXP-096',add('exp:air-wins')>=10);break;
    }
    case 'penaltyShootout': {
      const data=r.shootout;if(!data)break;
      // Only completed, alternating, early-terminated-at-the-correct-time shootouts count.
      const before=[] as typeof data.kicks;
      for(const kick of data.kicks){const state=shootout(before,data.first,data.limit);if(state.winner!==null || state.next!==kick.side)return;before.push(kick);}
      const final=shootout(data.kicks,data.first,data.limit);if(completed && final.winner===null)return;
      const won=final.winner===team, mine=data.kicks.filter(k=>k.side===team);
      award('EXP-097',won);award('EXP-099',data.kicks.filter(k=>k.side===rival && k.outcome==='Save').length>=3);
      award('EXP-101',won && mine.length>=2 && mine.slice(0,2).every(k=>k.outcome!=='Goal'));
      award('EXP-104',won && final.score[rival]===0);
      award('EXP-105',data.kicks.some((k,i)=>k.side===team && k.outcome==='Goal' && penaltyStakes(data.kicks.slice(0,i),data.first,data.limit).kicker==='MUST SCORE!'));
      if(won)award('EXP-106',add('exp:shootout-wins')>=10);break;
    }
    case 'beatTheClock': award('EXP-107',win);award('EXP-111',attacking.length>=5);break;
  }
}
