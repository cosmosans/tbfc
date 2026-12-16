import test from 'node:test';
import assert from 'node:assert/strict';
import {promiseChallenges} from '../src/achievements/careerPromises.ts';
const create=()=>({careerType:'captain',captain:{inbox:{items:[]},training:{weeks:[]}}});
const item=(id,outcome='fulfilled')=>({id,season:1,kind:'opportunity',response:'accept',outcome});
test('first and tenth fulfilled promises count explicit obligations exactly once',()=>{
 const c=create();assert.deepEqual(promiseChallenges(c),[]);
 c.captain.inbox.items=[item('one')];assert.deepEqual(promiseChallenges(c),['CM-107']);
 c.captain.inbox.items=Array.from({length:9},(_,i)=>item(String(i)));c.captain.inbox.items.push(item('0'));assert.deepEqual(promiseChallenges(c),['CM-107']);
 c.captain.inbox.items.push(item('nine'));assert.deepEqual(promiseChallenges(c),['CM-107','CM-108']);
 assert.deepEqual(promiseChallenges(c),['CM-107','CM-108']);
});
test('pending, broken, excused, ignored and ordinary training requests do not count',()=>{
 const c=create();c.captain.inbox.items=[...['unfulfilled','excused','expired'].map((s,i)=>item(String(i),s)),{...item('pending'),outcome:undefined},{...item('ignored'),response:undefined},{...item('training'),kind:'training'}];
 assert.deepEqual(promiseChallenges(c),[]);
});
test('explicit training fulfillments count, but scheduled and erased commitments do not',()=>{
 const c=create();c.captain.training.weeks=[{season:1,opportunities:[{id:'a',commitment:{status:'scheduled'}},{id:'b'}]}];
 assert.deepEqual(promiseChallenges(c),[]);
 c.captain.training.weeks[0].opportunities[0].commitment.status='fulfilled';assert.deepEqual(promiseChallenges(c),['CM-107']);
 c.careerType='player';assert.deepEqual(promiseChallenges(c),[]);
});
test('Promises Kept requires a tracked completed season, five obligations, and every one fulfilled',()=>{
 const c=create();c.season=1;c.history=[];c.schedule=Array(8).fill([]);c.reports=Array(7).fill({});c.captain.training.promiseTrackingFromSeason=1;
 c.captain.inbox.items=Array.from({length:5},(_,i)=>item(String(i)));
 assert.equal(promiseChallenges(c).includes('CM-109'),false);c.reports.push({});assert.ok(promiseChallenges(c).includes('CM-109'));
 for(const outcome of ['unfulfilled','excused',undefined]){c.captain.inbox.items[0].outcome=outcome;assert.equal(promiseChallenges(c).includes('CM-109'),false);}
 c.captain.inbox.items[0].outcome='fulfilled';c.captain.training.promiseTrackingFromSeason=2;assert.equal(promiseChallenges(c).includes('CM-109'),false);
 c.captain.training.promiseTrackingFromSeason=1;c.captain.training.weeks=[{season:1,opportunities:[{id:'extra',commitment:{status:'pending'}}]}];assert.equal(promiseChallenges(c).includes('CM-109'),false);
 c.captain.training.weeks[0].opportunities[0].commitment.status='fulfilled';assert.ok(promiseChallenges(c).includes('CM-109'));
});
