import test from 'node:test';
import assert from 'node:assert/strict';
import {SquadMatchEvidence} from '../src/squadMatchEvidence.ts';
import {careerAudit} from '../src/careerAudit.ts';
import {createCareer} from '../src/careerSeason.ts';
import {bios} from '../src/lineupRoles.ts';
import {syncTraining,currentTraining,queueTraining,startTraining,simulateTraining} from '../src/captainTraining.ts';

test('squad audit records attribution and rejected passes without altering evidence',()=>{
 const off=new SquadMatchEvidence(3.5),on=new SquadMatchEvidence(3.5,true);
 for(const t of [off,on]){
  t.minutes('Pam',5);t.minutes('Jan',5);
  t.passAttempt('Pam',60);t.passComplete('Pam','Jan',1,false,'pass',61);
  t.passAttempt('Pam',65);t.passComplete('Pam','Jan',10,true,'pass',66);
  t.beginShot('Jan',67,{sender:'Pam',receiver:'Jan'});t.finishShot('Goal',68);
  t.regain('Pam',false,70,true);t.movement('Pam',1,1,true,true,71);
  t.movement('Pam',1,1,true,true,72);
 }
 for(const name of ['Pam','Jan']){
  const {audit,auditEnabled,auditDropped,...actual}=on.evidence[name];
  const {audit:ignored,auditEnabled:disabled,auditDropped:dropped,...expected}=off.evidence[name];
  assert.deepEqual(actual,expected);assert.equal(disabled,false);assert.equal(ignored.length,0);
  assert.ok(audit.every(e=>e.details.player===name));
 }
 assert.equal(on.evidence.Pam.audit.find(e=>e.details.reason==='too-short').details.qualifying,false);
 assert.equal(on.evidence.Pam.audit.filter(e=>e.kind==='movement-snapshot').length,1);
 assert.equal(on.evidence.Jan.audit.find(e=>e.kind==='shot-result').details.creator,'Pam');
 assert.equal(on.evidence.Jan.audit.find(e=>e.kind==='shot-result').minute,1.13);
});

test('trace limits are per player and do not truncate aggregate counters',()=>{
 const t=new SquadMatchEvidence(3.5,true);
 for(let i=0;i<1003;i++)t.passAttempt('Pam',i);
 t.passAttempt('Jan',1004);
 assert.equal(t.evidence.Pam.audit.length,1000);
 assert.equal(t.evidence.Pam.auditDropped,3);
 assert.equal(t.evidence.Pam.passesAttempted,1003);
 assert.equal(t.evidence.Jan.audit.length,1);
});

test('Captain export includes squad, training, reward IDs and tuning without inbox or mutation',()=>{
 const c=createCareer('Pam','beginnerLeague',42,Object.keys(bios),new Set(['Meghan','Pam','Jan','Mandy','Nadia']),6,true,'captain');
 syncTraining(c);const w=currentTraining(c);
 for(const o of w.opportunities.slice(0,3))queueTraining(c,o.id,'delegate');
 startTraining(c);simulateTraining(c,w.opportunities[0].id);
 const before=JSON.stringify(c),a=careerAudit(c);
 assert.equal(a.version,2);assert.equal(a.career.rosterId,c.captain.playerId);
 assert.equal(a.captain.leadershipXp,c.captain.leadershipXp);
 assert.deepEqual(a.captain.squad,c.captain.development);
 assert.deepEqual(a.captain.rewardedEvents,c.captain.rewardedEvents);
 assert.ok(a.captain.training.weeks[0].sessions[0].result.tuning);
 assert.equal(a.captain.inbox,undefined);assert.equal(a.captain.openingChat,undefined);
 assert.ok(a.currentTuning.captainXp);assert.ok(a.notes.some(n=>n.includes('generated evidence')));
 assert.equal(JSON.stringify(c),before);
 const player={...c,careerType:'player',captain:undefined};
 const p=careerAudit(player);assert.equal(p.captain,undefined);assert.ok(p.seasons);
});
