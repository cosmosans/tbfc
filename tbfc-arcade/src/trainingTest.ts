import { createCareer } from './careerSeason';
import { bios } from './lineupRoles';
import { drillCatalog, type DrillId } from './captainDrills';
import { syncTraining, currentTraining } from './captainTraining';
import './trainingTest.css';

const root = document.querySelector<HTMLElement>('#training-test')!;
root.innerHTML = `<h1>Training Drill Test</h1><p>Actual Captain Career drills at Candler Park. Each launch randomizes the captain and trainees. Test progress stays separate from career saves.</p><div class="drills">${Object.entries(drillCatalog).map(([id, d]) => `<button data-drill="${id}"><strong>${d.name}</strong><span>${d.instruction}</span></button>`).join('')}</div><p>Complete or quit a drill to return here. Launch it again for a fresh attempt and new Burners.</p><a href="./play.html">Back to game</a>`;
root.addEventListener('click', event => {
  const id = (event.target as HTMLElement).closest<HTMLButtonElement>('[data-drill]')?.dataset.drill as DrillId | undefined;
  if (!id) return;
  const names = Object.keys(bios).filter(name => bios[name][1] !== 'Goalkeeper');
  for (let i = names.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [names[i], names[j]] = [names[j], names[i]];
  }
  const c = createCareer(names[0], 'beginnerLeague', Math.floor(Math.random() * 1e9), Object.keys(bios), new Set(['Meghan','Pam','Jan','Mandy','Nadia']), 6, true, 'captain');
  syncTraining(c);
  const w = currentTraining(c)!;
  const count = id === 'scrimmage' ? 5 : id === 'combination' ? 2 : id === 'shuttle' ? 3 : 1;
  const participants = names.slice(1, count + 1).map(name => Object.entries(c.captain!.development!).find(([, p]) => p.name === name)![0]);
  const d = drillCatalog[id];
  const chapters: Record<DrillId, number> = {finishing:8, passing:2, defending:5, dribbling:1, sprint:3, shuttle:3, combination:2, scrimmage:11};
  const opportunity = {...w.opportunities[0], id:'training-test', playerId:participants[0], name:names[1], participants, drillId:id, drill:d.name, attribute:d.attribute, chapter:chapters[id], requestId:undefined, commitment:undefined};
  w.opportunities = [opportunity];
  w.sessions = [{opportunityId:opportunity.id, mode:'lead', day:c.day, status:'scheduled', log:[]}];
  w.started = true;
  sessionStorage.setItem('tbfc.training-test', JSON.stringify(c));
  history.replaceState({practiceMenu:true, captainPractice:{slot:-1, careerId:c.id, week:w.key, sandbox:true}}, '', './play.html');
  location.reload();
});
