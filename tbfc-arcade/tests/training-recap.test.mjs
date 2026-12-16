import test from 'node:test';
import assert from 'node:assert/strict';
import { createCareer } from '../src/careerSeason.ts';
import { drillCatalog, drillId } from '../src/captainDrills.ts';
import { bios } from '../src/lineupRoles.ts';
import { syncTraining, currentTraining, queueTraining, startTraining, simulateTraining, beginTrainingSession, abandonTraining, finishTrainingSession } from '../src/captainTraining.ts';
import { buildTrainingRecap } from '../src/trainingRecap.ts';
function setup() {
 const c=createCareer('Pam','beginnerLeague',42,Object.keys(bios),new Set(['Meghan','Pam','Jan','Mandy','Nadia']),6,true,'captain');
 syncTraining(c); const w=currentTraining(c);
 for(const o of w.opportunities.slice(0,3)) queueTraining(c,o.id,'delegate');
 startTraining(c); return {c,w};
}
test('delegated recap is read-only, persisted, and dismissal does not affect rewards',()=>{
 const {c,w}=setup(); for(const s of w.sessions) simulateTraining(c,s.opportunityId);
 const before=JSON.stringify(c), report=buildTrainingRecap(c,w);
 assert.equal(JSON.stringify(c),before); assert.equal(report.xp,w.sessions.reduce((n,s)=>n+s.result.xp,0));
 assert.deepEqual(buildTrainingRecap(JSON.parse(before),JSON.parse(before).captain.training.weeks.at(-1)),report);
 w.recap=report; report.dismissed=true;
 const rewards=JSON.stringify(c.captain.development),xp=c.captain.leadershipXp;
 for(const s of w.sessions) assert.equal(simulateTraining(c,s.opportunityId),false);
 assert.equal(JSON.stringify(c.captain.development),rewards); assert.equal(c.captain.leadershipXp,xp);
});
test('same recipient consolidates recorded changes in session order including rollover',()=>{
 const {c,w}=setup(), o=w.opportunities[0], p=c.captain.development[o.playerId];
 for(const s of w.sessions) { const x=w.opportunities.find(o=>o.id===s.opportunityId); x.playerId=o.playerId; x.participants=[o.playerId]; x.attribute=o.attribute; }
 p.development.progress[o.attribute]=7;
 for(const s of w.sessions) simulateTraining(c,s.opportunityId);
 const r=buildTrainingRecap(c,w); assert.equal(r.players.length,1);
 const x=r.players[0].changes[o.attribute]; assert.equal(x.progressBefore,7); assert.equal(x.earned,3); assert.equal(x.after-x.before,1); assert.equal(x.progressAfter,2);
 assert.deepEqual(r.players[0].sessions,w.sessions.map(s=>w.opportunities.find(o=>o.id===s.opportunityId).drill));
});
test('failed, abandoned, and successful sessions remain visible without fabricated rewards',()=>{
 const {c,w}=setup(); simulateTraining(c,w.sessions[0].opportunityId);
 const failed=w.sessions[1]; failed.mode='lead'; beginTrainingSession(c,failed.opportunityId);
 failed.metrics={attempts:drillCatalog[drillId(w.opportunities.find(o=>o.id===failed.opportunityId))].attempts,deliveries:0,shots:0,goals:0,onTarget:0}; assert.equal(finishTrainingSession(c,failed.opportunityId),true);
 const abandoned=w.sessions[2]; abandoned.mode='lead'; beginTrainingSession(c,abandoned.opportunityId); abandonTraining(c);
 const r=buildTrainingRecap(c,w), outcomes=r.players.flatMap(p=>p.outcomes).join('\n');
 assert.match(outcomes,/Failed/); assert.match(outcomes,/Abandoned/);
 assert.equal(r.xp,w.sessions[0].result.xp);
 assert.equal(r.players.reduce((n,p)=>n+Object.values(p.changes).reduce((n,x)=>n+x.earned,0),0),w.sessions[0].earned);
});
test('Vibe crossing and max use actual adjustments and support-only participants are omitted',()=>{
 for(const score of [12,15]) {
 const {c,w}=setup(),o=w.opportunities[0]; c.captain.vibes[o.playerId].score=score;
 simulateTraining(c,o.id); w.recapSessionIds=[o.id];
 const r=buildTrainingRecap(c,w); assert.equal(r.players.length,1);
 assert.equal(r.players[0].before,score); assert.equal(r.players[0].after,Math.min(15,score+1)); assert.equal(r.players[0].vibeEarned,score===15?0:1);
 }
});
test('rewards aggregate in completion order while slides retain selection order',()=>{
 const {c,w}=setup(),first=w.opportunities[0],second=w.opportunities[1];
 second.playerId=first.playerId; second.participants=[first.playerId]; second.attribute=first.attribute;
 c.captain.development[first.playerId].development.progress[first.attribute]=7;
 // A later selected delegated session resolves first.
 simulateTraining(c,w.sessions[1].opportunityId); simulateTraining(c,w.sessions[0].opportunityId);
 w.recapSessionIds=w.sessions.slice(0,2).map(s=>s.opportunityId);
 const r=buildTrainingRecap(c,w),p=r.players[0],x=p.changes[first.attribute];
 assert.equal(x.progressBefore,7);assert.equal(x.progressAfter,1);assert.equal(x.after-x.before,1);assert.equal(x.earned,2);
 assert.deepEqual(p.sessions,[first.drill,second.drill]);
});

test('session previews keep each recorded message with its own result',()=>{
 const {c,w}=setup();
 for(const s of w.sessions) simulateTraining(c,s.opportunityId);
 const report=buildTrainingRecap(c,w);
 for(const p of report.players) for(const detail of p.sessionDetails) {
   const o=w.opportunities.find(o=>o.id===detail.id);
   assert.ok(detail.result.startsWith(o.drill+':'));
   const message=c.captain.inbox.items.find(m=>m.id===`${o.id}:result:${p.id}`);
   assert.equal(detail.message,message?.text);
 }
});
