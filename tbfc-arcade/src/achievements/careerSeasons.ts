import {table, type Career, type Game} from '../careerSeason.ts';
import type {State} from './engine.ts';
function winner(game:Game|undefined) {
  if (!game?.score) return undefined;
  const score = game.score[0] === game.score[1] ? game.pens : game.score;
  if (!score || score[0] === score[1]) return undefined;
  return score[0] > score[1] ? game.a : game.b;
}
/** Evaluate completed seasons and championship-bracket results, including the current final. */
export function seasonChallenges(c:Career, state:State):string[] {
  if(c.careerType!=='player'&&c.careerType!=='captain')return [];
  const found=new Set<string>(), completed=new Set<number>(), champions=new Set<number>();
  const seasons=new Map(c.history.map(s=>[s.season,s]));
  // A current season is not archived until the player advances after the final.
  if(!seasons.has(c.season))seasons.set(c.season,{season:c.season,division:c.division,place:0,points:0,reports:c.reports,schedule:c.schedule});
  for(const season of seasons.values()){
    const schedule=season.schedule??[], reports=season.reports;
    for(const [round,slots] of [[6,[0,1]],[7,[0]]] as const)
      if(reports[round]&&slots.some(slot=>winner(schedule[round]?.[slot])===0))found.add('CM-118');
    if(schedule.length!==8 || reports.length!==8 || schedule.some(round=>!round.some(g=>(g.a===0||g.b===0)&&winnerOrDraw(g))))continue;
    completed.add(season.season);
    if(winner(schedule[7]?.[0])!==0)continue;
    champions.add(season.season);found.add('CM-113');
    state.counters[`career:champion:${c.careerType}`]=1;
    // Top four qualify for the title bracket; use the game's own tiebreakers.
    if(schedule.slice(0,3).every(round=>round.every(g=>g.score)) && table({...c,schedule} as Career,3).findIndex(row=>row.club===0)>=4)found.add('CM-117');
    if(c.careerType==='captain'){
      if(!reports.some(r=>r.goals.some(g=>g.club===0&&!g.ownGoal&&g.player===c.player)))found.add('CM-128');
      const sessions=(c.captain?.training?.weeks??[]).filter(w=>w.season===season.season).flatMap(w=>w.sessions).filter(s=>s.completed||s.status==='completed');
      if(reports.every(r=>r.simulated===true&&(r.simulatedFrom===undefined||r.simulatedFrom===0)) && sessions.every(s=>s.mode==='delegate'))found.add('CM-124');
    }
  }
  if([...champions].some(season=>champions.has(season+1)))found.add('CM-114');
  if(completed.size>=5)found.add('CM-120');
  if(state.counters['career:champion:player']&&state.counters['career:champion:captain'])found.add('CM-122');
  return [...found];
}
function winnerOrDraw(g:Game) {return !!g.score && g.score.every(Number.isFinite);}
