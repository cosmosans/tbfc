import {createCareer} from './careerSeason';
import {bios} from './lineupRoles';
import {emptyEvidence} from './careerPerformance';
import {finalizeSquadDevelopment} from './squadDevelopment';
import {growthChart,fitSquadGraph} from './teamDevelopmentView';
import {ratingLabels} from './playerRatings';
import type {Report} from './careerSeason';
import './career.css';
import './captainCareer.css';
const c=createCareer('Pam','beginnerLeague',42,Object.keys(bios),new Set(['Meghan','Pam','Jan','Mandy','Nadia']),6,true,'captain');
for(let season=1;season<=3;season++) for(let round=0;round<8;round++) {
  c.season=season;c.round=round;c.day=5;
  const squadEvidence=Object.fromEntries(Object.keys(bios).map((name,i)=>[name,{...emptyEvidence(),minutes:40,humanMinutes:40,activeMinutes:35,positionMinutes:{CM:40},passesAttempted:24,passesCompleted:20,humanPassAttempts:24,humanPassCompletions:20,meaningfulPasses:12,humanGoals:(i+round)%3,shots:5,humanShots:5,onTarget:4,humanOnTarget:4,tackles:5,humanTackles:5,interceptions:3,distance:1000,sprintSeconds:65}]));
  const report={score:[3,1],shots:[12,5],played:Object.keys(bios),goals:[],squadEvidence} as unknown as Report;
  finalizeSquadDevelopment(c,report);
  c.reports.push(report);
}
const root=document.querySelector<HTMLElement>('#career')!;
const panel=root.querySelector<HTMLElement>('main')!;
function draw(stat=0){
 panel.innerHTML=`<h2>Squad Growth</h2><div class="cc-growth-controls">${ratingLabels.map((label,i)=>`<button data-stat="${i}" aria-pressed="${i===stat}">${label}</button>`).join('')}</div>${growthChart(Object.values(c.captain!.development!),stat,true)}`;
 fitSquadGraph(root);
}
panel.addEventListener('click',event=>{const button=(event.target as HTMLElement).closest<HTMLElement>('[data-stat]');if(button)draw(Number(button.dataset.stat));});
draw();
