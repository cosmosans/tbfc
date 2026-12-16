import test from 'node:test';
import assert from 'node:assert/strict';
import { careerMatchEvents, careerSeasonPlayerStats, careerSubstitutionEvents } from '../src/careerMatchEvents.ts';
const report = { goals: [{minute: 14, club: 0, player: 'José', assist: 'Pam'}, {minute: 7, club: 2, player: 'Rafe'}], played: ['José', 'Pam'], events: [{kind:'yellow', minute:12, club:2, player:'Rafe'}, {kind:'substitution', minute:20, club:0, player:'José', incoming:'Chris'}] };
test('timeline orders both teams and keeps the assist alongside its goal', () => {
  const events = careerMatchEvents(report);
  assert.deepEqual(events.map(e => [e.minute,e.kind]), [[7,'goal'],[12,'yellow'],[14,'goal'],[20,'substitution']]);
  assert.equal(events.find(e => e.minute === 14).assist, 'Pam');
  assert.equal(events.at(-1).incoming, 'Chris');
  assert.equal(report.goals[0].minute,14);
});
test('legacy reports supply goals and assists without inventing timed bookings', () => {
  const legacy = {...report, events:undefined, bookedPlayers:['José']};
  assert.equal(careerMatchEvents(legacy).length,2);
  assert.deepEqual(careerSeasonPlayerStats([legacy], 'José'), {appearances:1,goals:1,assists:0,yellow:1});
});
test('season totals only credit the home player and avoid counting booking summaries twice', () => {
  const r = {...report,bookedPlayers:['Pam'],events:[{kind:'yellow',minute:9,club:0,player:'Pam'}]};
  assert.deepEqual(careerSeasonPlayerStats([r], 'Pam'), {appearances:1,goals:0,assists:1,yellow:1});
  assert.equal(careerSeasonPlayerStats([r], 'Rafe').goals,0);
});

test('substitution commit ignores position changes and edits undone before resume', () => {
  assert.deepEqual(careerSubstitutionEvents(['José','Pam','Chris'], ['Chris','José','Pam'], 21, 0), []);
  assert.deepEqual(careerSubstitutionEvents(['José','Pam'], ['José','Pam'], 21, 0), []);
  assert.deepEqual(careerSubstitutionEvents(['José','Pam','Chris'], ['Pam','Chris','Mandy'], 21, 0), [
    {kind:'substitution',minute:21,club:0,player:'José',incoming:'Mandy'},
  ]);
});

test('timeline includes halftime and fulltime even in a goalless match', async () => {
  const {careerTimelineEntries} = await import('../src/careerMatchEvents.ts');
  assert.deepEqual(careerTimelineEntries({goals:[],played:[],simulated:false}).map(e => [e.minute,e.label]), [[0,'Kick Off'],[25,'Half Time'],[50,'Full Time']]);
});
test('simulation divider preserves the handoff time and sorts among events', async () => {
  const {careerTimelineEntries} = await import('../src/careerMatchEvents.ts');
  const entries = careerTimelineEntries({...report,simulatedFrom:13.5});
  assert.deepEqual(entries.map(e => e.minute), [0,7,12,13.5,14,20,25,50]);
  assert.equal(entries[3].label,'Simulation Started');
  assert.deepEqual(careerTimelineEntries({...report,simulated:true}).slice(0,2).map(e => [e.minute,e.label]), [[0,'Kick Off'],[0,'Simulation Started']]);
});


const {careerSidesLocked}=await import('../src/careerMatchEvents.ts');
test('Burner side assignments unlock only after substitution off and relock on return',()=>{
 const off=[{kind:'substitution',minute:20,club:0,player:'José',incoming:'Chris'}];
 assert.equal(careerSidesLocked('burner','José',['José'],[]),true);
 assert.equal(careerSidesLocked('burner','José',['Chris'],[]),true);
 assert.equal(careerSidesLocked('burner','José',['Chris'],off),false);
 assert.equal(careerSidesLocked('burner','José',['José'],off),true);
 assert.equal(careerSidesLocked('burner','José',['Chris'],[{...off[0],club:1}]),true);
 assert.equal(careerSidesLocked('team','José',['José'],[]),false);
 assert.equal(careerSidesLocked(undefined,undefined,[],[]),false);
});
