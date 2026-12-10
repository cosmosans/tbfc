import test from 'node:test';
import assert from 'node:assert/strict';
import {createCareer} from '../src/careerSeason.ts';
import {bios} from '../src/lineupRoles.ts';
import {syncTraining,currentTraining,queueTraining,startTraining,simulateTraining,trainingPromise} from '../src/captainTraining.ts';
import {trainingView,trainingInspector} from '../src/captainTrainingView.ts';
const create=()=>{const c=createCareer('Felipe','beginnerLeague',42,Object.keys(bios),new Set(['Meghan','Pam','Jan','Mandy','Nadia']),6,true,'captain');syncTraining(c);return c;};
test('planner renders five stable opportunities and three slots from saved sessions',()=>{
 const c=create(),w=currentTraining(c),ids=()=>[...trainingView(c).matchAll(/class="cc-planner-opportunity" data-action="training-inspect-([^"]+)"/g)].map(m=>m[1]);
 const before=ids();assert.equal(before.length,5);
 assert.equal((trainingView(c).match(/cc-planner-slot empty/g)||[]).length,3);
 queueTraining(c,w.opportunities[1].id,'delegate');assert.deepEqual(ids(),before);
 assert.equal((trainingView(c).match(/cc-planner-slot empty/g)||[]).length,2);
 assert.doesNotMatch(trainingView(c),/data-action="training-start" disabled/);
 startTraining(c);simulateTraining(c,w.opportunities[1].id);
 assert.doesNotMatch(trainingView(c),new RegExp(`data-action="training-cancel-${w.opportunities[1].id}"`));
 assert.match(trainingView(c),/cc-planner-slot completed/);
});
test('group inspection includes each participant and promises do not create slots',()=>{
 const c=create(),w=currentTraining(c),group=w.opportunities.find(o=>o.participants.length>1);
 const html=trainingInspector(c,group.id,()=> '');
 for(const id of group.participants) assert.ok(html.includes(c.captain.development[id].name));
 assert.equal((html.match(/class="cc-planner-group-player"/g)||[]).length,group.participants.length);
 trainingPromise(c,w.opportunities[0].id,'personal');
 assert.equal((trainingView(c).match(/cc-planner-slot empty/g)||[]).length,3);
});
