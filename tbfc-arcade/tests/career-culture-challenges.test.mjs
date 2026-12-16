import test from 'node:test';
import assert from 'node:assert/strict';
import {cultureChallenges} from '../src/achievements/careerCulture.ts';
const create=()=>({careerType:'captain',season:1,reports:Array(5).fill({}),history:[],captain:{playerId:'captain',development:{captain:{},a:{},b:{}},vibes:{},recognition:[]}});
const award=(round,id)=>({season:1,round,status:'awarded',award:{recipientId:id}});
test('recognition streak counts distinct recipients across consecutive fixtures',()=>{
 const c=create();c.captain.recognition=['a','b','c','d','e'].map((id,i)=>award(i,id));
 assert.ok(cultureChallenges(c).includes('CM-101'));
 c.captain.recognition[2].status='skipped';assert.equal(cultureChallenges(c).includes('CM-101'),false);
 c.captain.recognition[2]=award(2,'a');assert.equal(cultureChallenges(c).includes('CM-101'),false);
 c.captain.recognition[2]=award(2,'c');c.reports.pop();assert.equal(cultureChallenges(c).includes('CM-101'),false);
});
test('recognition streak crosses season boundary and ignores duplicate records',()=>{
 const c=create();c.season=2;c.history=[{season:1,reports:Array(3).fill({})}];c.reports=Array(2).fill({});
 c.captain.recognition=['a','b','c'].map((id,i)=>award(i,id)).concat(['d','e'].map((id,i)=>({...award(i,id),season:2})));
 assert.ok(cultureChallenges(c).includes('CM-101'));
 c.captain.recognition=c.captain.recognition.slice(0,4);c.captain.recognition.push(c.captain.recognition[3]);assert.equal(cultureChallenges(c).includes('CM-101'),false);
});
test('whole-squad awards require every noncaptain, including goalkeeper; empty or missing evidence cannot qualify',()=>{
 const c=create();c.captain.recognition=[award(0,'a')];c.captain.vibes={a:{version:2,score:13,events:[]}};
 assert.equal(cultureChallenges(c).includes('CM-132'),false);assert.equal(cultureChallenges(c).includes('CM-104'),false);
 c.captain.recognition.push(award(1,'b'));c.captain.vibes.b={version:2,score:15,events:[]};
 assert.ok(cultureChallenges(c).includes('CM-132'));assert.ok(cultureChallenges(c).includes('CM-104'));
 c.captain.vibes.a.score=12;assert.equal(cultureChallenges(c).includes('CM-104'),false);
 c.captain.development={captain:{}};assert.equal(cultureChallenges(c).includes('CM-132'),false);
});
test('comeback needs a historical disengaged state followed by positive recovery, not just current score',()=>{
 const c=create();const events=[];c.captain.vibes.a={version:2,score:13,events};
 assert.equal(cultureChallenges(c).includes('CM-105'),false);
 const event=(day,before,after)=>({season:1,round:0,day,before,after,adjustment:after-before});
 events.push(event(0,9,10),event(1,7,6));assert.equal(cultureChallenges(c).includes('CM-105'),false);
 events.push(event(2,6,8),event(3,8,10));assert.ok(cultureChallenges(c).includes('CM-105'));
 c.captain.vibes.a.version=1;assert.equal(cultureChallenges(c).includes('CM-105'),false);
});
