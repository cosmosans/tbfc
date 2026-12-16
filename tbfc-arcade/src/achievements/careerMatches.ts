import type {Career, Report} from '../careerSeason.ts';
const won = (r:Report) => r.score[0] > r.score[1] || (r.score[0] === r.score[1] && !!r.pens && r.pens[0] > r.pens[1]);
export function careerMatchChallenges(c:Career):string[] {
  if(c.careerType!=='player'&&c.careerType!=='captain')return [];
  const found=new Set<string>();
  for(const reports of [...c.history.map(season=>season.reports),c.reports])for(const [round,r] of reports.entries()){
    if(round<6&&r.score[0]>r.score[1])found.add('CM-111');
    const played=r.played.includes(c.player);
    const live=r.mode==='burner'&&!r.simulated;
    const goals=r.goals.filter(g=>g.club===0&&!g.ownGoal&&g.player===c.player);
    const entries=(r.events??[]).filter(e=>e.kind==='substitution'&&e.club===0&&e.incoming===c.player);
    if(c.careerType==='player'){
      if(played&&live)found.add('CM-037');
      if(played&&live&&goals.some(g=>!g.simulated))found.add('CM-040');
      if(played&&goals.some(g=>entries.some(e=>g.minute>e.minute)))found.add('CM-042');
    }else{
      if(played&&live&&won(r))found.add('CM-051');
      if(r.mode==='sim'&&r.simulated&&won(r))found.add('CM-052');
      if(played&&live&&entries.some(e=>r.simulatedFrom===undefined||e.minute<r.simulatedFrom))found.add('CM-125');
      if(played&&live&&goals.some(g=>!g.simulated))found.add('CM-131');
    }
  }
  return [...found];
}
