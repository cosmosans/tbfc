import test from 'node:test';
import assert from 'node:assert/strict';
import {liveCareerChallenges,spectatorChallengeTime} from '../src/achievements/careerLive.ts';
import {cultureChallenges} from '../src/achievements/careerCulture.ts';
const career=(flags={},extra={})=>({careerType:'player',history:[],reports:[{mode:'burner',score:[1,0],evidence:{careerChallenges:flags},...extra}]});
test('live awards require recorded action outcomes and Burner mode',()=>{
 assert.deepEqual(liveCareerChallenges(career()),[]);
 const flags={calledPassReceived:true,encouragedGoal:true,spectatedAfterSub:true,subbedOffWhileUndecided:true};
 assert.deepEqual(liveCareerChallenges(career(flags)),['CM-038','CM-039','CM-044','CM-045']);
 assert.deepEqual(liveCareerChallenges(career(flags,{mode:'team'})),[]);
 const c=career(flags);c.careerType='captain';assert.deepEqual(liveCareerChallenges(c),[]);
});
test('substitution challenge requires eventual victory including shootout and survives saved live portion',()=>{
 const flags={subbedOffWhileUndecided:true};
 assert.deepEqual(liveCareerChallenges(career(flags,{score:[0,1]})),[]);
 assert.deepEqual(liveCareerChallenges(career(flags,{score:[1,1]})),[]);
 assert.deepEqual(liveCareerChallenges(career(flags,{score:[1,1],pens:[4,3]})),['CM-045']);
 assert.deepEqual(liveCareerChallenges(career({calledPassReceived:true},{simulated:true,simulatedFrom:30})),['CM-038']);
});
test('spectating requires fifteen continuous active seconds, resets when interrupted, and caps stalled frames',()=>{
 let elapsed=0;for(let i=0;i<299;i++)elapsed=spectatorChallengeTime(elapsed,.05,true);
 assert.ok(elapsed<15);for(let i=0;i<2;i++)elapsed=spectatorChallengeTime(elapsed,.05,true);assert.ok(elapsed>=15);
 assert.equal(spectatorChallengeTime(elapsed,.05,false),0);assert.equal(spectatorChallengeTime(0,20,true),.05);
});
test('Vibe recovery from Taking a Break requires recorded break then positive return to Thriving',()=>{
 const c={careerType:'captain',season:1,reports:[],history:[],captain:{playerId:'captain',development:{mate:{}},vibes:{mate:{version:2,score:13,events:[]}}}};
 const events=c.captain.vibes.mate.events;
 assert.equal(cultureChallenges(c).includes('CM-106'),false);
 const event=(day,before,after)=>({season:1,round:0,day,before,after,adjustment:after-before});
 events.push(event(0,12,13),event(1,4,3));assert.equal(cultureChallenges(c).includes('CM-106'),false);
 events.push(event(2,3,5),event(3,5,10));assert.equal(cultureChallenges(c).includes('CM-106'),false);
 events.push(event(4,10,13));assert.ok(cultureChallenges(c).includes('CM-106'));
});
