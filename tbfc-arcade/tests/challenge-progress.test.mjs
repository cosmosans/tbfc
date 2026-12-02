import test from 'node:test';
import assert from 'node:assert/strict';
import {emptyState} from '../src/achievements/engine.ts';
import {challengeProgress} from '../src/achievements/progress.ts';
test('Cumulative counters display saved values, cap at target, and preserve completed awards',()=>{
 const state=emptyState();state.counters.goals=20;
 assert.deepEqual(challengeProgress('ACH-004',state),{current:20,target:100,percent:20});
 state.counters.goals=60;
 assert.deepEqual(challengeProgress('ACH-005',state),{current:60,target:300,percent:20});
 state.counters['wins:school']=99;
 assert.deepEqual(challengeProgress('ACH-041-school',state),{current:10,target:10,percent:100});
 state.unlocked['ACH-004']='2026-12-01';state.counters.goals=0;
 assert.equal(challengeProgress('ACH-004',state).percent,100);
});
test('Collections count unique requirements, not total visits',()=>{
 const state=emptyState();state.counters['weather:Sun']=12;state.counters['weather:Rain']=1;
 assert.deepEqual(challengeProgress('ACH-107',state),{current:2,target:4,percent:50});
 state.counters['visit:school:Day']=10;
 assert.deepEqual(challengeProgress('ACH-110',state),{current:1,target:21,percent:4});
});
test('Mastery uses frozen unlock dependencies; ordinary single-match goals have no accumulated bar',()=>{
 const state=emptyState();state.unlocked['EXP-038']='2026-12-01';
 assert.deepEqual(challengeProgress('EXP-116',state),{current:1,target:2,percent:50});
 assert.equal(challengeProgress('ACH-024',state),null);
 assert.equal(challengeProgress('unknown',state),null);
});
