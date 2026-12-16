import test from 'node:test';
import assert from 'node:assert/strict';
import {trainingChallenges} from '../src/achievements/careerTraining.ts';
const report=(played=[],goals=[])=>({played,goals});
const c=()=>({careerType:'captain',season:1,reports:[],history:[],schedule:[],captain:{playerId:'captain',development:{a:{name:'Felipe',history:[]},b:{name:'Nelson',history:[]},gk:{name:'Sean',history:[]}},training:{weeks:[]}}});
const week=(id='one',round=0)=>({season:1,round,opportunities:[{id,playerId:'a',participants:['a'],drillId:'finishing'}],sessions:[{opportunityId:id,status:'completed',completed:true,mode:'delegate',result:{tier:'Good Session',changes:{}}}]});
test('targeted training covers each eligible teammate, excludes captain and goalkeeper, not group attendance',()=>{
 const x=c(),w=week();x.captain.training.weeks=[w];assert.equal(trainingChallenges(x).includes('CM-081'),false);
 const b=week('two');b.opportunities[0].playerId='b';b.opportunities[0].participants=['a','b'];x.captain.training.weeks.push(b);assert.equal(trainingChallenges(x).includes('CM-081'),false);
 b.opportunities[0].participants=['b'];assert.ok(trainingChallenges(x).includes('CM-081'));
 b.sessions[0].status='canceled';assert.equal(trainingChallenges(x).includes('CM-081'),false);
});
test('finishing follow-up checks next appearance, skipping bench games but never skipping a scoreless appearance',()=>{
 const x=c();x.captain.training.weeks=[week()];x.reports=[report(),report(['Felipe'],[{club:0,player:'Felipe'}])];assert.ok(trainingChallenges(x).includes('CM-082'));
 x.reports.unshift(report(['Felipe']));assert.equal(trainingChallenges(x).includes('CM-082'),false);
 x.reports=[report(['Felipe'],[{club:0,player:'Felipe',ownGoal:true}])];assert.equal(trainingChallenges(x).includes('CM-082'),false);
});
test('weekly growth combines match and training evidence but counts distinct noncaptain teammates',()=>{
 const x=c(),w=week();x.captain.training.weeks=[w];w.sessions[0].result.changes={a:{Passing:{before:70,after:71}}};
 x.captain.development.a.history=[{season:1,round:0,changes:{Pace:{before:70,after:71}}}];assert.equal(trainingChallenges(x).includes('CM-085'),false);
 x.captain.development.b.history=[{season:1,round:1,changes:{Pace:{before:70,after:71}}}];assert.equal(trainingChallenges(x).includes('CM-085'),false);
 x.captain.development.b.history[0].round=0;assert.ok(trainingChallenges(x).includes('CM-085'));
});
test('delegated season requires ten distinct completions, finished season, and no personally led attempt',()=>{
 const x=c();x.schedule=Array(8).fill([]);x.reports=Array.from({length:7},()=>report());x.captain.training.weeks=Array.from({length:10},(_,i)=>week(String(i),i%6));
 assert.equal(trainingChallenges(x).includes('CM-084'),false);x.reports.push(report());assert.ok(trainingChallenges(x).includes('CM-084'));
 x.captain.training.weeks[0].sessions[0].mode='lead';assert.equal(trainingChallenges(x).includes('CM-084'),false);
 x.captain.training.weeks[0].sessions[0].mode='delegate';x.captain.training.weeks.pop();assert.equal(trainingChallenges(x).includes('CM-084'),false);
});
