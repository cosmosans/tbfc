import type { Career,Report } from './careerSeason.ts';
import { emptyEvidence } from './careerPerformance.ts';
import { bios } from './lineupRoles.ts';
/** New instant simulations only. Never backfill historical or partially played matches. */
export function simulateSquadEvidence(c:Career,r:Report) {
 if(!c.captain||!r.simulated||r.simulatedFrom!==undefined||r.squadEvidence)return;
 let seed=[...`${c.id}:${c.season}:${c.round}:development`].reduce((n,x)=>Math.imul(n,31)+x.charCodeAt(0),17)>>>0;
 const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 const names=[...new Set(r.played)].filter(name=>bios[name]&&c.captain!.development?.[`tbfc:${bios[name][0]}`]);
 const evidence=Object.fromEntries(names.map(name=>{
  const p=c.captain!.development![`tbfc:${bios[name][0]}`],e=emptyEvidence(),position=bios[name][1];
  // Instant simulations currently use the selected starters for the whole fixture.
  e.minutes=e.humanMinutes=50;e.activeMinutes=position==='Goalkeeper'?12:30+random()*17;e.positionMinutes={[position]:50};
  e.passesAttempted=e.humanPassAttempts=Math.round((position==='Goalkeeper'?5:12)+random()*14);
  e.passesCompleted=e.humanPassCompletions=Math.round(e.passesAttempted*(.55+p.attributes.Passing/300+random()*.12));
  e.meaningfulPasses=Math.min(9,Math.round(e.passesCompleted*.55));
  e.perfectPasses=e.humanPerfectPasses=Math.floor(e.passesCompleted*random()*.3);
  e.tackles=e.humanTackles=position==='Goalkeeper'?0:Math.floor(random()*(position==='Defender'?6:3)*(p.attributes.Tackling/75));
  e.interceptions=e.humanInterceptions=Math.floor(random()*(position==='Defender'?4:2));
  e.sprintSeconds=position==='Goalkeeper'?0:15+random()*45*(p.attributes.Pace/75);
  e.distance=e.activeMinutes*(position==='Goalkeeper'?4:17);e.resisted=position==='Goalkeeper'?0:Math.floor(random()*3*p.attributes.Dribbling/80);
  e.humanGoals=r.goals.filter(g=>g.club===0&&!g.ownGoal&&g.player===name).length;
  e.shots=e.humanShots=e.onTarget=e.humanOnTarget=e.humanGoals;
  return [name,e];
 }));
 const outfield=names.filter(n=>bios[n][1]!=='Goalkeeper');
 const recordedGoals=Object.values(evidence).reduce((n,e)=>n+e.shots,0);
 for(let i=recordedGoals;i<r.shots[0]&&outfield.length;i++){
  const weighted=outfield.flatMap(name=>Array(bios[name][1]==='Attacker'?3:1).fill(name));
  const name=weighted[Math.floor(random()*weighted.length)],e=evidence[name],p=c.captain.development![`tbfc:${bios[name][0]}`];
  e.shots++;e.humanShots++;if(random()<p.attributes.Finishing/150){e.onTarget++;e.humanOnTarget++;}
 }
 for(const goal of r.goals.filter(g=>g.club===0&&!g.ownGoal)){
  const candidates=outfield.filter(n=>n!==goal.player);
  if(!goal.assist&&candidates.length&&random()<.7)goal.assist=candidates[Math.floor(random()*candidates.length)];
  if(goal.assist&&evidence[goal.assist]){evidence[goal.assist].chances++;evidence[goal.assist].humanChances++;}
 }
 r.squadEvidence=evidence;
}
