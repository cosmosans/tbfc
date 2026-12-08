import test from 'node:test';
import assert from 'node:assert/strict';
import {drillCatalog,drillLayout,DrillAttempt,crossesGate} from '../src/captainDrills.ts';
import {createCareer,simulateMatch} from '../src/careerSeason.ts';
import {bios} from '../src/lineupRoles.ts';
import {syncTraining,currentTraining,queueTraining,startTraining,simulateTraining,trainingPromise,trainingMatchFollowups} from '../src/captainTraining.ts';
import {readPractice,practiceEvent,completePracticeStep,abandonPractice} from '../src/captainPractice.ts';
import {saveSlot,loadSlot} from '../src/careerStore.ts';
const make=()=>{const c=createCareer('Pam','beginnerLeague',42,Object.keys(bios),new Set(['Meghan','Pam','Jan','Mandy','Nadia']),6,true,'captain');syncTraining(c);return c;};
const frame=(layout,owner=layout.owner)=>({actors:[...layout.home,...layout.away].map(p=>({name:p.name,...p.point,sprinting:false,moving:false})),active:layout.active,owner,ball:{...layout.home[0].point}});
test('passing needs two distinct accurate exchanges through a gate, not repeated button taps',()=>{
 const l=drillLayout('passing','Pam',['Felipe'],1,25),d=new DrillAttempt('passing',l,'Felipe'),f=frame(l);
 assert.equal(crossesGate({x:-7,z:6},{x:7,z:6},{x:0,z:0}),false);
 assert.equal(d.pass('Pam','Felipe',f),false);assert.equal(d.pass('Pam','Felipe',f),false);assert.equal(d.pass('Felipe','Pam',f),true);
});
test('combinations require every participant and a return to the captain',()=>{
 const l=drillLayout('combination','Pam',['Felipe','Meghan'],1,25),d=new DrillAttempt('combination',l,'Felipe'),f=frame(l);
 assert.equal(d.pass('Pam','Felipe',f),false);assert.equal(d.pass('Felipe','Pam',f),false);
 assert.equal(d.pass('Felipe','Meghan',f),false);assert.equal(d.pass('Meghan','Pam',f),true);
});
test('dribbling gates must be reached in order while possessing the ball',()=>{
 const l=drillLayout('dribbling','Pam',['Felipe'],1,25),d=new DrillAttempt('dribbling',l,'Felipe'),f=frame(l,'Felipe'),p=f.actors.find(p=>p.name==='Felipe');
 Object.assign(p,l.gates[3]);assert.equal(d.tick(.1,f),undefined);assert.equal(d.gate,0);
 Object.assign(p,l.gates[0]);f.owner='Pam';d.tick(.1,f);assert.equal(d.gate,0);f.owner='Felipe';
 for(const [i,g] of l.gates.entries()){Object.assign(p,g);assert.equal(d.tick(1,f),i===3?'success':undefined);}
});
test('defensive duels fail when attacker reaches target and succeed on genuine possession',()=>{
 const l=drillLayout('defending','Pam',['Felipe'],1,25),f=frame(l),d=new DrillAttempt('defending',l,'Felipe');f.ball={x:-4,z:0};assert.equal(d.tick(1,f),'failure');
 const d2=new DrillAttempt('defending',l,'Felipe');f.owner='Felipe';assert.equal(d2.tick(1,f),'success');
});
test('sprint requires sprint input; shuttle recovery requires jogging',()=>{
 const l=drillLayout('sprint','Pam',['Felipe'],1,25),d=new DrillAttempt('sprint',l,'Felipe'),f=frame(l,'Felipe'),p=f.actors.find(p=>p.name==='Felipe');Object.assign(p,l.gates[0]);assert.equal(d.tick(.1,f),undefined);p.sprinting=true;assert.equal(d.tick(1.2,f),'success');
 const sl=drillLayout('shuttle','Pam',['Felipe'],1,25),sd=new DrillAttempt('shuttle',sl,'Felipe'),sf=frame(sl,'Felipe'),sp=sf.actors.find(p=>p.name==='Felipe');sp.sprinting=true;Object.assign(sp,sl.gates[0]);sd.tick(2,sf);Object.assign(sp,sl.gates[1]);sd.tick(2,sf);assert.equal(sd.gate,1);sp.sprinting=false;sd.tick(2,sf);assert.equal(sd.gate,2);sp.sprinting=true;Object.assign(sp,sl.gates[2]);assert.equal(sd.tick(2,sf),'success');
});
test('all eight drills persist completion exactly once and award career-only development',()=>{
 for(const [id,def] of Object.entries(drillCatalog)){
  const memory=new Map();globalThis.localStorage={getItem:k=>memory.get(k)??null,setItem:(k,v)=>memory.set(k,v)};
  const c=make(),w=currentTraining(c),o=w.opportunities[0];o.drillId=id;o.drill=def.name;o.attribute=def.attribute;
  queueTraining(c,o.id,'lead');for(const next of w.opportunities.slice(1,3))queueTraining(c,next.id,'delegate');startTraining(c);saveSlot(0,c);
  const launch={slot:0,careerId:c.id,week:w.key};
  for(let i=0;i<def.attempts;i++){
   assert.ok(practiceEvent(launch,o.id,'begin'));
   assert.ok(practiceEvent(launch,o.id,'action',o.name,def.attribute));
   if(id==='finishing'){practiceEvent(launch,o.id,'delivery');practiceEvent(launch,o.id,'shot');practiceEvent(launch,o.id,'goal');}
   else practiceEvent(launch,o.id,'success');
  }
  const result=completePracticeStep(launch,o.id);assert.ok(result,id);assert.ok(result.xp>0,id);assert.equal(completePracticeStep(launch,o.id),null);
  const saved=loadSlot(0);assert.equal(saved.day,c.day);assert.equal(currentTraining(saved).sessions[0].status,'completed');
  assert.equal(readPractice({...launch,careerId:'wrong'}),null);
 }
});
test('exit discards partial attempts, retains unresolved request, and survives reentry without credit',()=>{
 const memory=new Map();globalThis.localStorage={getItem:k=>memory.get(k)??null,setItem:(k,v)=>memory.set(k,v)};
 const c=make(),w=currentTraining(c),o=w.opportunities[0];trainingPromise(c,o.id,'personal');queueTraining(c,o.id,'lead');for(const x of w.opportunities.slice(1,3))queueTraining(c,x.id,'delegate');startTraining(c);saveSlot(0,c);const launch={slot:0,careerId:c.id,week:w.key};
 practiceEvent(launch,o.id,'begin');practiceEvent(launch,o.id,'delivery');assert.equal(abandonPractice(launch),true);
 const saved=loadSlot(0),session=currentTraining(saved).sessions[0];assert.equal(saved.captain.leadershipXp,0);assert.equal(session.metrics,undefined);assert.equal(session.result,undefined);assert.equal(readPractice(launch),null);
 // Direct booking replaces the promise, but abandoning practice must retain the opportunity.
 const opportunity=currentTraining(saved).opportunities.find(x=>x.id===o.id);
 assert.ok(opportunity);assert.equal(opportunity.expired,undefined);assert.equal(opportunity.commitment,undefined);
});
test('delegated seasons rotate through the catalog while respecting three completions per week',()=>{
 const c=make(),seen=new Set();
 for(let round=0;round<12;round++){
  c.round=round;c.reports=Array.from({length:round},()=>({}));syncTraining(c);const w=currentTraining(c);assert.equal(w.opportunities.length,5);
  for(const o of w.opportunities)seen.add(o.drill);
  for(const o of w.opportunities.slice(0,3))queueTraining(c,o.id,'delegate');startTraining(c);
  for(const o of w.opportunities.slice(0,3))assert.equal(simulateTraining(c,o.id),true);
  assert.equal(queueTraining(c,w.opportunities[3].id,'delegate'),false);
 }
 assert.deepEqual(new Set(Object.values(drillCatalog).map(d=>d.name)),seen);
});
test('instant evidence has only participants and reconciles shots, goals and assists',()=>{
 const c=make(),copy=structuredClone(c),ratings=Array(6).fill(3),a=simulateMatch(c,ratings,70,['Rival']),b=simulateMatch(copy,ratings,70,['Rival']);assert.deepEqual(a,b);
 assert.ok(Object.keys(a.squadEvidence).every(n=>a.played.includes(n)));
 assert.equal(Object.values(a.squadEvidence).reduce((n,e)=>n+e.shots,0),a.shots[0]);
 for(const [name,e] of Object.entries(a.squadEvidence)){
  assert.equal(e.humanGoals,a.goals.filter(g=>g.club===0&&!g.ownGoal&&g.player===name).length);assert.ok(e.onTarget<=e.shots);assert.ok(e.passesCompleted<=e.passesAttempted);
 }
});
test('training callbacks require supported match evidence and have cooldowns',()=>{
 const c=make(),w=currentTraining(c),o=w.opportunities[0];for(const p of w.opportunities.slice(0,3))queueTraining(c,p.id,'delegate');startTraining(c);simulateTraining(c,o.id);
 trainingMatchFollowups(c,{goals:[],squadEvidence:{}});assert.equal(c.captain.inbox.items.filter(i=>i.id.startsWith('training-match:')).length,0);
 const r={goals:[{club:0,player:o.name}],squadEvidence:{}};trainingMatchFollowups(c,r);trainingMatchFollowups(c,r);assert.equal(c.captain.inbox.items.filter(i=>i.id.startsWith('training-match:')).length,1);
});
