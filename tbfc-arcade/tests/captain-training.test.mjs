import test from 'node:test';
import assert from 'node:assert/strict';
import {createCareer} from '../src/careerSeason.ts';
import {advanceCaptainDay} from '../src/captainCareer.ts';
import {bios} from '../src/lineupRoles.ts';
import {syncTraining,currentTraining,queueTraining,cancelTraining,startTraining,allocatedSessions,simulateTraining,trainingPromise,dueTraining,expireTrainingWeek,trainingTier,beginTrainingSession,finishTrainingSession,abandonTraining} from '../src/captainTraining.ts';
import {vibeLabel} from '../src/captainVibe.ts';
const create=(name='Pam')=>{const c=createCareer(name,'beginnerLeague',42,Object.keys(bios),new Set(['Meghan','Pam','Jan','Mandy','Nadia']),6,true,'captain');syncTraining(c);return c;};
const select=(c)=>{const w=currentTraining(c);for(const o of w.opportunities.slice(0,3))assert.equal(queueTraining(c,o.id,'delegate'),true);assert.equal(startTraining(c),true);return w;};
test('five stable opportunities, safe old saves, no captain Vibe or targeted self-training',()=>{
 for(const name of ['Pam','Jeremy']){const c=create(name),w=currentTraining(c);assert.equal(w.opportunities.length,5);assert.equal(c.captain.vibes[c.captain.playerId],undefined);assert.ok(w.opportunities.every(o=>!o.participants.includes(c.captain.playerId)));const before=JSON.stringify(c);assert.equal(syncTraining(c),false);assert.equal(JSON.stringify(c),before);const copy=JSON.parse(before);syncTraining(copy);assert.deepEqual(copy,c);assert.equal(vibeLabel(Object.values(c.captain.vibes)[0]),'Settled');}
});
test('reservations enforce capacity, cancellation releases it, repeat scheduling gives no rewards',()=>{
 const c=create(),w=select(c),xp=c.captain.leadershipXp;assert.equal(allocatedSessions(w),3);assert.equal(queueTraining(c,w.opportunities[3].id,'delegate'),false);assert.equal(cancelTraining(c,w.opportunities[0].id),true);assert.equal(queueTraining(c,w.opportunities[3].id,'delegate'),true);assert.equal(c.captain.leadershipXp,xp);
});
test('delegation is deterministic, meaningful, attributed, saved, and awarded once',()=>{
 const c=create(),w=select(c),copy=structuredClone(c),id=w.opportunities[0].id;
 assert.equal(simulateTraining(c,id),true);assert.equal(simulateTraining(copy,id),true);assert.deepEqual(c,copy);
 const s=w.sessions[0];assert.equal(s.earned,1);assert.equal(s.result.simulated,true);assert.ok(s.result.xp>0);assert.equal(s.result.captainId,c.captain.playerId);
 const before=JSON.stringify(c);assert.equal(simulateTraining(c,id),false);assert.equal(JSON.stringify(c),before);assert.equal(cancelTraining(c,id),false);
});
test('three completions permanently consume capacity, another week resets allocation',()=>{
 const c=create(),w=select(c);for(const s of w.sessions)assert.equal(simulateTraining(c,s.opportunityId),true);assert.equal(queueTraining(c,w.opportunities[4].id,'delegate'),false);
 c.round++;c.reports.push({});syncTraining(c);assert.equal(allocatedSessions(currentTraining(c)),0);assert.equal(currentTraining(c).opportunities.length,5);assert.equal(simulateTraining(c,w.sessions[0].opportunityId),false);
});
test('booking and promise replace each other without losing a later promise',()=>{
 const c=create(),w=currentTraining(c),o=w.opportunities[0];
 assert.equal(trainingPromise(c,o.id,'personal'),true);
 assert.equal(queueTraining(c,o.id,'lead'),true);
 assert.equal(o.commitment.status,'scheduled');
 assert.equal(w.sessions.find(s=>s.opportunityId===o.id).status,'scheduled');
 assert.equal(trainingPromise(c,o.id,'arrange'),true);
 assert.equal(o.commitment.kind,'arrange');
 assert.equal(w.sessions.find(s=>s.opportunityId===o.id).status,'canceled');
 assert.equal(queueTraining(c,o.id,'delegate'),true);
 assert.equal(o.commitment.status,'scheduled');
 assert.equal(w.sessions.find(s=>s.opportunityId===o.id).mode,'delegate');
});
test('weekly selections survive waiting and legacy dates do not gate practice',()=>{
 const c=create(),w=currentTraining(c),o=w.opportunities[0];
 trainingPromise(c,o.id,'arrange');
 for(const x of w.opportunities.slice(0,3))queueTraining(c,x.id,'delegate');
 w.sessions[0].day=4; // A saved selection from the former date picker.
 assert.equal(dueTraining(c).length,3);
 advanceCaptainDay(c);advanceCaptainDay(c);
 assert.equal(allocatedSessions(w),3);
 assert.equal(w.sessions[0].status,'scheduled');
 assert.equal(o.commitment.status,'scheduled');
 assert.equal(c.captain.leadershipXp,0);
 assert.equal(startTraining(c),true);
 assert.equal(simulateTraining(c,o.id),true);
 assert.equal(w.sessions[0].result.day,c.day);
});
test('generic unselected opportunities expire without Vibe loss; requests carry forward once',()=>{
 const c=create(),w=currentTraining(c),request=w.opportunities[0];expireTrainingWeek(c);assert.ok(w.opportunities[1].expired);c.round++;c.reports.push({});syncTraining(c);assert.ok(currentTraining(c).opportunities.some(o=>o.requestId===request.requestId));assert.equal(c.captain.inbox.items.filter(i=>i.id===request.requestId).length,1);assert.equal(c.captain.vibes[request.playerId].score,10);assert.ok(Object.values(c.captain.vibes).every(v=>v.score>=10&&v.score<=11));
});
test('99 cap earns no fake growth or XP, global profiles are untouched',()=>{
 const c=create(),w=select(c),o=w.opportunities[0];c.captain.development[o.playerId].attributes[o.attribute]=99;assert.equal(simulateTraining(c,o.id),true);assert.equal(w.sessions[0].earned,0);assert.equal(w.sessions[0].result.xp,0);assert.equal(c.captain.development[o.playerId].attributes[o.attribute],99);
});
test('training awards whole notches at every rating',()=>{
 const results=[];for(const [tier,m] of [['Completed',{attempts:8,deliveries:1,shots:0,onTarget:0,goals:0}],['Good Session',{attempts:8,deliveries:8,shots:8,onTarget:4,goals:0}],['Excellent Session',{attempts:8,deliveries:8,shots:8,onTarget:8,goals:8}]]){
 const c=create(),w=currentTraining(c),o=w.opportunities[0];queueTraining(c,o.id,'lead');for(const x of w.opportunities.slice(1,3))queueTraining(c,x.id,'delegate');startTraining(c);beginTrainingSession(c,o.id);w.sessions[0].metrics=m;assert.equal(trainingTier(m,'lead'),tier);assert.equal(finishTrainingSession(c,o.id),true);results.push(w.sessions[0].earned);
 }assert.deepEqual(results,[1,1,2]);
 const c=create(),w=select(c),o=w.opportunities[0];c.captain.development[o.playerId].attributes[o.attribute]=98;simulateTraining(c,o.id);assert.equal(w.sessions[0].earned,1);
});
test('matchday, stale weeks, and unfinished drills cannot receive rewards',()=>{
 const c=create(),w=select(c),id=w.opportunities[0].id;beginTrainingSession(c,id);assert.equal(finishTrainingSession(c,id),false);c.day=5;assert.equal(simulateTraining(c,id),false);assert.equal(queueTraining(c,w.opportunities[3].id,'delegate'),false);
});
test('abandonment preserves completed rewards but discards unfinished work and leaves needs unresolved',()=>{
 const c=create(),w=currentTraining(c),first=w.opportunities[0],unfinished=w.opportunities[2];
 trainingPromise(c,unfinished.id,'personal');
 queueTraining(c,first.id,'lead');queueTraining(c,unfinished.id,'lead');queueTraining(c,w.opportunities[1].id,'delegate');
 startTraining(c);beginTrainingSession(c,first.id);
 w.sessions[0].metrics={attempts:8,deliveries:8,shots:8,onTarget:8,goals:8};
 assert.equal(finishTrainingSession(c,first.id),true);
 const result=structuredClone(w.sessions[0].result),xp=c.captain.leadershipXp,development=JSON.stringify(c.captain.development);
 beginTrainingSession(c,unfinished.id);
 const s=w.sessions[1];s.metrics={attempts:4,deliveries:4,shots:4,onTarget:4,goals:4};s.attemptOpen=true;
 assert.equal(abandonTraining(c),true);
 assert.deepEqual(w.sessions[0].result,result);assert.equal(c.captain.leadershipXp,xp);assert.equal(JSON.stringify(c.captain.development),development);
 assert.equal(s.status,'scheduled');assert.equal(s.metrics,undefined);assert.equal(s.attemptOpen,undefined);
 assert.equal(unfinished.commitment.status,'scheduled');assert.equal(s.result,undefined);
 assert.equal(finishTrainingSession(c,unfinished.id),false);assert.equal(abandonTraining(c),false);
 assert.equal(startTraining(c),true);assert.equal(beginTrainingSession(c,unfinished.id),true);assert.equal(s.metrics.attempts,0);
 assert.equal(finishTrainingSession(c,first.id),false);
});

test('failed drill earns no notches, XP, or fulfilled promise',()=>{
 const c=create(),w=currentTraining(c),o=w.opportunities[0];
 trainingPromise(c,o.id,'personal');queueTraining(c,o.id,'lead');
 for(const x of w.opportunities.slice(1,3))queueTraining(c,x.id,'delegate');
 startTraining(c);beginTrainingSession(c,o.id);
 w.sessions[0].metrics={attempts:8,deliveries:0,shots:8,onTarget:0,goals:0};
 assert.equal(finishTrainingSession(c,o.id),true);
 assert.equal(w.sessions[0].result.tier,'Failed');assert.equal(w.sessions[0].earned,0);
 assert.equal(c.captain.leadershipXp,0);assert.equal(o.commitment.status,'scheduled');
});
test('promised arrangement survives booking and fulfills once; personal promise cannot be fulfilled by delegation',()=>{
 for(const kind of ['arrange','personal']){
  const c=create(),w=currentTraining(c),o=w.opportunities[0];trainingPromise(c,o.id,kind);
  for(const x of w.opportunities.slice(0,3))queueTraining(c,x.id,'delegate');
  assert.equal(o.commitment.status,'scheduled');startTraining(c);assert.equal(simulateTraining(c,o.id),true);
  assert.equal(o.commitment.status,kind==='arrange'?'fulfilled':'scheduled');
  expireTrainingWeek(c,w);assert.equal(o.commitment.status,kind==='arrange'?'fulfilled':'unfulfilled');
  const history=JSON.stringify(o.commitment);expireTrainingWeek(c,w);assert.equal(JSON.stringify(o.commitment),history);
  if(kind==='personal')assert.equal(trainingPromise(c,o.id,'arrange'),false);
 }
});
test('personally completing promised practice fulfills the retained obligation',()=>{
 const c=create(),w=currentTraining(c),o=w.opportunities[0];trainingPromise(c,o.id,'personal');queueTraining(c,o.id,'lead');
 for(const x of w.opportunities.slice(1,3))queueTraining(c,x.id,'delegate');
 startTraining(c);beginTrainingSession(c,o.id);w.sessions[0].metrics={attempts:8,deliveries:8,shots:8,onTarget:8,goals:8};
 assert.equal(finishTrainingSession(c,o.id),true);assert.equal(o.commitment.status,'fulfilled');
 assert.equal(o.commitment.history.filter(h=>h.status==='fulfilled').length,1);
 assert.equal(finishTrainingSession(c,o.id),false);
});
test('existing saves start complete promise-season tracking next season',()=>{
 const c=create();delete c.captain.training.promiseTrackingFromSeason;c.revision=5;syncTraining(c);
 assert.equal(c.captain.training.promiseTrackingFromSeason,c.season+1);
});

test('partial practice plans start with one or two sessions and preserve remaining weekly capacity',()=>{
 for (const count of [1,2]) {
  const c=create(), w=currentTraining(c), day=c.day;
  assert.equal(startTraining(c),false);
  for(const o of w.opportunities.slice(0,count)) assert.equal(queueTraining(c,o.id,'delegate'),true);
  assert.equal(startTraining(c),true);
  for(const s of dueTraining(c)) assert.equal(simulateTraining(c,s.opportunityId),true);
  assert.equal(c.day,day);
  assert.equal(allocatedSessions(w),count);
  const saved=JSON.parse(JSON.stringify(c));syncTraining(saved);
  assert.equal(allocatedSessions(currentTraining(saved)),count);
  assert.equal(queueTraining(saved,w.opportunities[count].id,'lead'),true);
  assert.equal(startTraining(saved),true);
  assert.equal(cancelTraining(saved,w.opportunities[0].id),false);
 }
});
