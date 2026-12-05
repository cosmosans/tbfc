import test from 'node:test';
import assert from 'node:assert/strict';
import {retainCareerHighlights,hasCareerHighlights,watchCareerHighlights,clearCareerHighlights} from '../src/careerHighlightSession.ts';
const career=()=>({id:'meghan',season:1,round:1,reports:[{}],history:[]});
test('retained highlights match career and latest report, including automatic Friday rollover',async()=>{
 let watched=0,disposed=0;
 const c=career(),original=JSON.stringify(c);
 retainCareerHighlights({careerId:c.id,season:1,reportNumber:1,play:async()=>{watched++;},dispose:()=>{disposed++;}});
 assert.equal(hasCareerHighlights(c),true);
 await watchCareerHighlights(c);await watchCareerHighlights(c);
 assert.equal(watched,2);assert.equal(JSON.stringify(c),original);
 assert.equal(hasCareerHighlights({...c,id:'jan'}),false);
 await watchCareerHighlights({...c,id:'jan'});assert.equal(watched,2);
 assert.equal(hasCareerHighlights({...c,season:2}),false);
 assert.equal(hasCareerHighlights({...c,reports:[{},{}]}),false);
 clearCareerHighlights({...c,id:'jan'});assert.equal(disposed,0);
 clearCareerHighlights(c);assert.equal(disposed,1);assert.equal(hasCareerHighlights(c),false);
 await watchCareerHighlights(c);assert.equal(watched,2);
 clearCareerHighlights();assert.equal(disposed,1);
});
test('a new package disposes the previous package; archived report matching is exact',()=>{
 let disposed=0;
 retainCareerHighlights({careerId:'meghan',season:1,reportNumber:1,play:async()=>{},dispose:()=>{disposed++;}});
 retainCareerHighlights({careerId:'meghan',season:1,reportNumber:8,play:async()=>{},dispose:()=>{disposed++;}});
 assert.equal(disposed,1);
 assert.equal(hasCareerHighlights({id:'meghan',season:2,reports:[],history:[{season:1,reports:Array(8).fill({})}]}),true);
 assert.equal(hasCareerHighlights({id:'meghan',season:2,reports:[{}],history:[{season:1,reports:Array(8).fill({})}]}),false);
 clearCareerHighlights();assert.equal(disposed,2);
});
