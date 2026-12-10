import test from 'node:test';
import assert from 'node:assert/strict';
import {createCareer,simulateMatch,finishRound} from '../src/careerSeason.ts';
import {bios} from '../src/lineupRoles.ts';
import {emptyEvidence} from '../src/careerPerformance.ts';
import {prepareRecognition,confirmRecognition,pendingRecognition,skipRecognition} from '../src/captainRecognition.ts';
import {initializeVibes,recordVibeEvent,vibeLabel,vibeMarkup} from '../src/captainVibe.ts';
import {syncTraining,currentTraining,expireTrainingWeek,trainingPromise,queueTraining,startTraining,simulateTraining,beginTrainingSession,finishTrainingSession} from '../src/captainTraining.ts';
const create=(name='Pam')=>{const c=createCareer(name,'beginnerLeague',42,Object.keys(bios),new Set(['Meghan','Pam','Jan','Mandy','Nadia']),6,true,'captain');syncTraining(c);return c;};
const report=()=>({score:[1,2],shots:[4,5],goals:[{club:0,player:'Steven',minute:12}],played:['Pam','Steven','Jan','Sean'],simulated:false,context:{date:'Thu, Mar 4',opponent:'Orange Slices'},squadEvidence:{Jan:{...emptyEvidence(),tackles:8,interceptions:4}}});
test('nominees are diverse, evidence-based, stable and exclude the actual captain',()=>{
 for(const name of ['Pam','Nelson','Jeremy']){
  const c=create(name),r=report();r.played.push(name);r.goals.push(...Array.from({length:5},(_,i)=>({club:0,player:name,minute:i})));
  prepareRecognition(c,r);const x=pendingRecognition(c);
  assert.equal(x.nominees.length,3);assert.equal(new Set(x.nominees.map(n=>n.playerId)).size,3);
  assert.ok(x.nominees.every(n=>n.name!==name));assert.ok(x.nominees.some(n=>n.name==='Steven'));
  assert.equal(x.nominees.find(n=>n.name==='Jan').category,'Defensive Wall');
  assert.ok(x.nominees.every(n=>n.message.startsWith('Tough result')));
  const before=JSON.stringify(x);prepareRecognition(c,r);assert.equal(JSON.stringify(pendingRecognition(c)),before);
 }
});
test('confirmation survives reload with exact preview, one reward and retained history',()=>{
 const c=create();prepareRecognition(c,report());let x=pendingRecognition(c);x.selected=x.nominees[0].playerId;
 const copy=JSON.parse(JSON.stringify(c));x=pendingRecognition(copy);const n=x.nominees[0];
 const before=copy.captain.vibes[n.playerId].score;
 assert.equal(confirmRecognition(copy,x.matchId,n.playerId),true);
 assert.equal(copy.captain.vibes[n.playerId].score,before+1);
 assert.equal(copy.chat.find(m=>m.name===copy.player).text,n.message);
 assert.equal(x.award.message,n.message);assert.equal(x.award.adjustment,1);
 const after=JSON.stringify(copy);assert.equal(confirmRecognition(copy,x.matchId,n.playerId),false);assert.equal(JSON.stringify(copy),after);
 assert.equal(pendingRecognition(copy),undefined);
});
test('limited evidence, skipped awards, max Vibe and non-Captain careers are safe',()=>{
 const c=create(),r={...report(),played:['Pam','Sean'],goals:[],squadEvidence:undefined,simulated:true};
 prepareRecognition(c,r);const x=pendingRecognition(c);assert.equal(x.nominees.length,1);assert.equal(x.nominees[0].category,'Team Player');
 c.captain.vibes[x.nominees[0].playerId].score=15;
 confirmRecognition(c,x.matchId,x.nominees[0].playerId);assert.equal(x.award.adjustment,0);
 const d=create();prepareRecognition(d,r);const before=JSON.stringify(d.captain.vibes);skipRecognition(d,pendingRecognition(d).matchId);assert.equal(JSON.stringify(d.captain.vibes),before);assert.equal(d.chat.length,0);
 const player={...create(),careerType:'player',captain:undefined};prepareRecognition(player,r);assert.equal(pendingRecognition(player),undefined);
});
test('real simulation completion creates recognition once without retroactive generation',()=>{
 const c=create();c.day=5;const r=simulateMatch(c,Array(16).fill(75),65,["Opponent"]);finishRound(c,r,Object.keys(bios).map(()=>75));
 assert.ok(pendingRecognition(c));assert.ok(pendingRecognition(c).nominees.every(n=>r.played.includes(n.name)));
 const old=JSON.parse(JSON.stringify(c));delete old.captain.recognition;syncTraining(old);assert.equal(pendingRecognition(old),undefined);
});
test('Vibe migration preserves tiers, event ledger and is idempotent',()=>{
 const c=create(),ids=Object.keys(c.captain.vibes);
 for(const [i,score] of [0,20,40,60,80,100].entries())c.captain.vibes[ids[i]]={score,events:[{id:'old',kind:'personal-training',season:1,round:0,day:0}]};
 initializeVibes(c);assert.deepEqual(ids.slice(0,6).map(id=>vibeLabel(c.captain.vibes[id])),['Taking a Break','Disengaging','Frustrated','Settled','Thriving','Thriving']);
 assert.equal(c.captain.vibes[ids[5]].score,15);const before=JSON.stringify(c);initializeVibes(c);assert.equal(JSON.stringify(c),before);
 assert.equal(c.captain.vibes[c.captain.playerId],undefined);
 assert.equal((vibeMarkup(c.captain.vibes[ids[0]]).match(/<i class=/g)||[]).length,15);
});
test('unanswered requests lose one; broken promises lose two without stacking or replay',()=>{
 for(const promised of [false,true]){
  const c=create(),w=currentTraining(c),o=w.opportunities.find(o=>o.requestId);
  if(promised)trainingPromise(c,o.id,'personal');
  expireTrainingWeek(c);assert.equal(c.captain.vibes[o.playerId].score,promised?9:10);
  const before=JSON.stringify(c.captain.vibes);expireTrainingWeek(c);syncTraining(c);assert.equal(JSON.stringify(c.captain.vibes),before);
 }
 const c=create(),id=Object.keys(c.captain.vibes)[0];
 recordVibeEvent(c,id,'unanswered','unmet-request');recordVibeEvent(c,id,'broken','broken-promise');assert.equal(c.captain.vibes[id].score,9);
 recordVibeEvent(c,id,'another','unmet-request');assert.equal(c.captain.vibes[id].score,9);
 c.captain.vibes[id].score=1;c.round++;recordVibeEvent(c,id,'floor','broken-promise');assert.equal(c.captain.vibes[id].score,1);
});
test('requested training grants only its committed bonus, once',()=>{
 for(const mode of ['lead','delegate']){
  const c=create(),w=currentTraining(c),o=w.opportunities.find(o=>o.requestId);
  queueTraining(c,o.id,mode);for(const other of w.opportunities.filter(x=>x!==o).slice(0,2))queueTraining(c,other.id,'delegate');
  assert.equal(c.captain.vibes[o.playerId].score,11);startTraining(c);
  if(mode==='delegate')assert.equal(simulateTraining(c,o.id),true);
  else {beginTrainingSession(c,o.id);w.sessions.find(s=>s.opportunityId===o.id).metrics={attempts:8,deliveries:8,shots:8,onTarget:8,goals:8};assert.equal(finishTrainingSession(c,o.id),true);}
  assert.equal(c.captain.vibes[o.playerId].score,mode==='lead'?13:12);
  expireTrainingWeek(c);assert.equal(c.captain.vibes[o.playerId].score,mode==='lead'?13:12);
 }
});
test('loading old expired training does not retroactively deduct Vibe',()=>{
 const c=create();c.round=1;c.reports.push({});delete c.captain.vibeTrackingFrom;
 for(const v of Object.values(c.captain.vibes)){v.score=70;delete v.version;}
 syncTraining(c);assert.ok(Object.values(c.captain.vibes).every(v=>v.score===11));
});

test('zero stats are omitted from new and saved nominations and the posted preview',()=>{
 const c=create(),r=report();r.squadEvidence.Jan.interceptions=0;
 prepareRecognition(c,r);
 const entry=pendingRecognition(c),n=entry.nominees.find(n=>n.name==='Jan');
 assert.deepEqual(n.stats,{Tackles:8});
 assert.match(n.message,/8 tackles\. Appreciate/);
 assert.doesNotMatch(n.message,/0 interceptions/);
 // Reproduce a pending nomination from an older save.
 n.stats.Interceptions=0;
 n.reason='8 tackles and 0 interceptions. Appreciate that work winning the ball.';
 n.message=`Shout-out! ${n.reason} #TasteTheTurf`;
 const restored=JSON.parse(JSON.stringify(c));
 const pending=pendingRecognition(restored),clean=pending.nominees.find(x=>x.playerId===n.playerId);
 assert.deepEqual(clean.stats,{Tackles:8});
 assert.equal(clean.message,'Shout-out! 8 tackles. Appreciate that work winning the ball. #TasteTheTurf');
 assert.ok(confirmRecognition(restored,pending.matchId,clean.playerId));
 assert.ok(restored.chat.some(message=>message.name===restored.player && message.text===clean.message));
});
