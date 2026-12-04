import test from 'node:test';
import assert from 'node:assert/strict';
import {matchHighlights} from '../src/careerHighlights.ts';
import {matchFeedback} from '../src/careerFeedback.ts';
import {emptyEvidence} from '../src/careerPerformance.ts';
test('highlights select up to three recorded facts including named assist and tackles',()=>{
 const result=matchHighlights('fixture',{Goals:3,Assists:1,Tackles:8,'Perfect passes':6},[{kind:'Assist',minute:32,related:'José'}]);
 assert.equal(result.length,3);
 assert.match(result[0],/hat trick/);
 assert.match(result[1],/José/);assert.match(result[1],/32/);
 assert.match(result[2],/8 tackles/);
 assert.deepEqual(matchHighlights('empty',{},[]),[]);
});
test('highlights do not invent timing or decisive impact',()=>{
 const result=matchHighlights('fixture',{Goals:1,Assists:null},[]).join(' ');
 assert.match(result,/goal/);assert.doesNotMatch(result,/minute|win|half|assist/);
 assert.match(matchHighlights('single',{'Perfect passes':1},[])[0],/a perfect pass/);
});
test('opportunities cite controlled actions, not AI totals',()=>{
 const result=matchFeedback('accuracy',{...emptyEvidence(),minutes:50,humanMinutes:20,shots:30,onTarget:20,humanShots:6,humanOnTarget:1},0,0,0,false,true);
 assert.equal(result.profiles[1],'Low shooting accuracy');
 assert.match(result.paragraphs[1],/1 of (?:your )?6/);
 assert.doesNotMatch(result.paragraphs[1],/30|20/);
});
