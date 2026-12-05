// Repeatable synthetic balancing probe; this is not a recording of live matches.
// Run: node --experimental-strip-types scripts/career-development-preview.mjs
import {initializeDevelopment} from '../tbfc-arcade/src/careerDevelopment.ts';
import {emptyEvidence,finalizeIndividual} from '../tbfc-arcade/src/careerPerformance.ts';
import {playerRatings,ratingLabels} from '../tbfc-arcade/src/playerRatings.ts';
import {bios} from '../tbfc-arcade/src/lineupRoles.ts';
let seed=20261203;
const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const results=[];
for(const division of ['beginnerLeague','liga404','terminusPremier'])for(const name of ['José','Meghan','Jeremy','Chris','Jan']){
 const [shirt,position]=bios[name];
 const stock=Object.fromEntries(ratingLabels.map((stat,i)=>[stat,playerRatings[shirt][i]]));
 const c={id:`probe:${division}:${shirt}`,careerType:'player',player:name,division,season:0,round:0,reports:[],history:[]};
 initializeDevelopment(c,stock,`tbfc:${shirt}`);
 const totals=Object.fromEntries(ratingLabels.map(stat=>[stat,0]));
 let firstSeason,stars=0,fives=0;
 for(let fixture=0;fixture<24;fixture++){
  c.season=Math.floor(fixture/8);c.round=fixture%8;
  const attack=position==='Forward';const defending=position==='Defender';
  const goals=random()<(attack?.55:.2)?1:0;
  const attempts=12+Math.floor(random()*12),completions=Math.floor(attempts*(.7+random()*.25));
  const tackles=1+Math.floor(random()*(defending?6:3));
  const evidence={...emptyEvidence(),positionMinutes:{[position]:50},minutes:50,humanMinutes:50,activeMinutes:20+random()*20,distance:400+random()*300,
   passesAttempted:attempts,passesCompleted:completions,humanPassAttempts:attempts,humanPassCompletions:completions,meaningfulPasses:completions*.45,
   chances:2,humanChances:2,perfectPasses:2,humanPerfectPasses:1,humanThroughBalls:1,tackles,humanTackles:tackles,
   shots:attack?5:2,humanShots:attack?5:2,onTarget:2,humanOnTarget:2,humanGoals:goals,sprintSeconds:60+random()*80,resisted:Math.floor(random()*3)};
  const r={score:[2,1],goals:goals?[{club:0,player:name,minute:30}]:[],events:[],played:[name],simulated:false,mode:'burner',evidence};
  finalizeIndividual(c,r);c.reports.push(r);
  for(const stat of ratingLabels)totals[stat]+=r.individual.changes[stat].earned;
  stars+=r.individual.stars;fives+=r.individual.stars===5;
  if(fixture===7)firstSeason={...c.attributes};
 }
 results.push({name,division,stock,start:c.development.start,multiplier:c.development.multiplier,after8Fixtures:firstSeason,after24Fixtures:c.attributes,
  meanDevelopment:Object.fromEntries(ratingLabels.map(stat=>[stat,Math.round(totals[stat]/24*100)/100])),meanStars:Math.round(stars/24*100)/100,fiveStarFixtures:fives});
}
console.log(JSON.stringify({seed:20261203,method:'Synthetic 24-fixture action profiles using the actual roster and progression engine. Not live playtesting, XP validation or a balance recommendation.',results},null,2));
