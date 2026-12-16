import type {Career} from '../careerSeason.ts';
export function cultureChallenges(c:Career):string[] {
  if(c.careerType!=='captain'||!c.captain)return [];
  const found=new Set<string>(), captain=c.captain;
  const teammates=Object.keys(captain.development??{}).filter(id=>id!==captain.playerId);
  const awards=(captain.recognition??[]).filter(e=>e.status==='awarded'&&e.award&&e.award.recipientId!==captain.playerId);
  const recipients=new Set(awards.map(e=>e.award!.recipientId));
  if(teammates.length && teammates.every(id=>recipients.has(id)))found.add('CM-132');
  const valid=(n:unknown):n is number=>typeof n==='number'&&Number.isInteger(n)&&n>=1&&n<=15;
  if(teammates.length && teammates.every(id=>{
    const vibe=captain.vibes?.[id];return vibe?.version===2&&valid(vibe.score)&&vibe.score>=13;
  }))found.add('CM-104');
  for(const id of teammates){
    const vibe=captain.vibes?.[id];if(vibe?.version!==2)continue;
    let disengaged=false, tookBreak=false;
    for(const event of [...vibe.events].sort((a,b)=>a.season-b.season||a.round-b.round||a.day-b.day)){
      if(!valid(event.before)||!valid(event.after)||event.adjustment===undefined)continue;
      if(event.before<=3||event.after<=3)tookBreak=true;
      if(tookBreak&&event.after>=13&&event.after>event.before&&event.adjustment>0)found.add('CM-106');
      if((event.before>=4&&event.before<=6)||(event.after>=4&&event.after<=6))disengaged=true;
      if(disengaged&&event.after>=10&&event.after>event.before&&event.adjustment>0)found.add('CM-105');
    }
  }
  // Iterate actual fixtures so skipped awards and missing records break the streak.
  const seasons=[...c.history.map(s=>({season:s.season,reports:s.reports})),{season:c.season,reports:c.reports}].sort((a,b)=>a.season-b.season);
  const seen=new Set<string>();let window:string[]=[];
  for(const season of seasons)for(let round=0;round<season.reports.length;round++){
    const key=`${season.season}:${round}`;if(seen.has(key))continue;seen.add(key);
    const award=awards.find(e=>e.season===season.season&&e.round===round);
    if(!award){window=[];continue;}
    window.push(award.award!.recipientId);if(window.length>5)window.shift();
    if(window.length===5&&new Set(window).size===5)found.add('CM-101');
  }
  return [...found];
}
