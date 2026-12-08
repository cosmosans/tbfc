import test from 'node:test';
import assert from 'node:assert/strict';
import {SquadMatchEvidence} from '../src/squadMatchEvidence.ts';
import {finalizeSquadDevelopment, initializeSquadDevelopment} from '../src/squadDevelopment.ts';
import {emptyEvidence,developmentContributions} from '../src/careerPerformance.ts';
import {startingAttributes,awardDevelopment,careerRating} from '../src/careerDevelopment.ts';
import {awardCaptainMatch} from '../src/captainCareer.ts';
import {createCareer,finishRound,simulateMatch} from '../src/careerSeason.ts';
import {bios} from '../src/lineupRoles.ts';
import {ratingLabels} from '../src/playerRatings.ts';
const roster=Object.keys(bios),women=new Set(['Meghan','Pam','Jan','Mandy','Nadia']);
const create=()=>createCareer('Pam','beginnerLeague',42,roster,women,6,true,'captain');
const report=e=>({score:[2,1],goals:[],shots:[4,3],played:['Pam','Jan'],simulated:false,squadEvidence:e});

test('captain squad uses identical initial ratings and live rating lookup, without initializing solo growth',()=>{
 const c=create();assert.equal(c.development,undefined);
 for(const p of Object.values(c.captain.development)) {
  assert.deepEqual(p.attributes,startingAttributes(p.development.stock).attributes);
  for(const label of ratingLabels) assert.equal(careerRating(c,p.name,label,99),p.attributes[label]);
 }
 const before=structuredClone(c.captain.development);initializeSquadDevelopment(c);assert.deepEqual(c.captain.development,before);
});
test('individual evidence stays independent, passes are filtered and shots/chances attributed once',()=>{
 const t=new SquadMatchEvidence(3.5);t.minutes('Pam',50);t.minutes('Jan',20);
 for(let i=0;i<7;i++){t.passAttempt('Pam');t.passComplete('Pam','Jan',10,false,'pass',i);}
 assert.ok(Math.abs(t.evidence.Pam.meaningfulPasses-(1+1/2+1/3+1/4+1/5))<1e-9);
 t.beginShot('Jan',10,{sender:'Pam',receiver:'Jan'});t.finishShot('Goal');t.finishShot('Goal');
 assert.equal(t.evidence.Jan.humanGoals,1);assert.equal(t.evidence.Pam.humanGoals,0);
 assert.equal(t.evidence.Pam.humanChances,1);assert.equal(t.evidence.Jan.meaningfulPasses,0);
 t.passAttempt('Jan');t.passComplete('Jan','Pam',1,false,'pass',20);assert.equal(t.evidence.Jan.meaningfulPasses,0);
 t.resisted('Jan',0);t.resisted('Jan',59);t.resisted('Jan',60);assert.equal(t.evidence.Jan.resisted,2);
});
test('lost possession and stoppages invalidate creator credit and recovery combinations',()=>{
 const t=new SquadMatchEvidence(3.5);t.minutes('Pam',50);
 t.passAttempt('Pam');t.passComplete('Pam','Jan',10,false,'pass',1);t.lostPossession();
 t.beginShot('Jan',2,{sender:'Pam',receiver:'Jan'});t.finishShot('Save');assert.equal(t.evidence.Pam.humanChances,0);
 t.movement('Pam',2,2,true,true,3);t.breakPlay();t.regain('Pam',true,4);assert.equal(t.evidence.Pam.combinationBonus.Pace,0);
});
test('all six attributes use the exact Player Career contribution and notch engine, including rollover and cap',()=>{
 const c=create(),p=c.captain.development['tbfc:6'];
 const e={...emptyEvidence(),minutes:50,humanMinutes:50,meaningfulPasses:10,humanPassAttempts:10,humanPassCompletions:8,humanGoals:2,humanShots:3,humanOnTarget:2,humanTackles:5,resisted:3,sprintSeconds:60,activeMinutes:45};
 p.attributes.Passing=99;p.development.progress.Finishing=7;
 const solo={attributes:structuredClone(p.attributes),development:structuredClone(p.development)};
 const expected=developmentContributions(e,1,solo.attributes), changes=awardDevelopment(solo,'1:0',expected.earned);
 const r=report({Meghan:e});finalizeSquadDevelopment(c,r);
 assert.deepEqual(p.attributes,solo.attributes);assert.deepEqual(r.squadGrowth.Meghan.changes,changes);
 assert.equal(r.squadGrowth.Meghan.changes.Passing.earned,0);assert.equal(r.squadGrowth.Meghan.changes.Finishing.after,changes.Finishing.before+1);
 const snapshot=JSON.stringify(p);finalizeSquadDevelopment(c,r);finalizeSquadDevelopment(c,report({Meghan:e}));assert.equal(JSON.stringify(p),snapshot);
});
test('Captain XP rewards results, goals, notches, upgrades and breadth exactly once',()=>{
 const c=create(),p=c.captain.development['tbfc:6'];p.development.progress.Finishing=7;
 const e={...emptyEvidence(),minutes:50,humanMinutes:50,humanGoals:1,humanShots:1,humanOnTarget:1};
 const r=report({Meghan:e});finalizeSquadDevelopment(c,r);awardCaptainMatch(c,r);
 assert.deepEqual(r.captainExperience,{before:0,after:32,result:20,teamGoals:4,notches:1,attributePoints:4,playersImproved:3});
 awardCaptainMatch(c,r);assert.equal(c.captain.leadershipXp,32);
 assert.equal(p.history.length,1);
});
test('no participation means no growth; new instant simulations develop only participating players',()=>{
 const c=create();const r=report({Pam:{...emptyEvidence(),humanGoals:10}});finalizeSquadDevelopment(c,r);assert.deepEqual(r.squadGrowth,{});
 c.day=5;
 const simulated=simulateMatch(c,Array(6).fill(3),70,["Rival"]);finishRound(c,simulated,Array(6).fill(3));assert.ok(Object.keys(simulated.squadGrowth).length>0);
 assert.ok(Object.values(c.captain.development).filter(p=>!simulated.played.includes(p.name)).every(p=>p.history.length===0));
 assert.ok(simulated.captainExperience.notches>0);
});

test('partial simulation preserves live growth without attributing simulated goals to live evidence',()=>{
 const c=create();c.day=5;
 const t=new SquadMatchEvidence(3.5);t.minutes('Pam',10);t.beginShot('Pam',20);t.finishShot('Goal');
 const live=report(t.evidence);live.simulatedFrom=10;live.score=[6,1];live.goals=Array.from({length:5},()=>({club:0,player:'Pam',minute:40,simulated:true}));
 finishRound(c,live,Array(6).fill(3));
 assert.equal(live.squadEvidence.Pam.humanGoals,1);
 assert.equal(live.squadGrowth.Pam.changes.Finishing.earned,1);
 assert.equal(live.captainExperience.teamGoals,12);
 assert.equal(live.captainExperience.notches,1);
});

test('growth remains saved independently for every player and future fixtures add history without resetting progress',async()=>{
 const {saveSlot,loadSlot}=await import('../src/careerStore.ts');
 const store=new Map();globalThis.localStorage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)};
 const c=create();const t=new SquadMatchEvidence(3.5);t.minutes('Pam',50);t.regain('Pam',true,1);t.regain('Pam',true,2);t.regain('Pam',true,3);
 finalizeSquadDevelopment(c,report(t.evidence));saveSlot(0,c);
 const restored=loadSlot(0);assert.deepEqual(restored.captain.development,c.captain.development);
 const p=Object.values(restored.captain.development).find(p=>p.name==='Pam');const progress=p.development.progress.Tackling;
 restored.season=2;restored.round=0;finalizeSquadDevelopment(restored,report(t.evidence));
 assert.equal(p.history.length,2);assert.equal(p.development.progress.Tackling,progress*2);
 assert.ok(Object.values(restored.captain.development).filter(p=>p.name!=='Pam').every(p=>p.history.length===0));
});

test('interceptions grow Tackling and sprint recoveries add Pace without counting tackles',()=>{
 const t=new SquadMatchEvidence(3.5);t.minutes('Pam',50);t.minutes('Jan',50);
 t.regain('Jan',false,5,true);
 t.movement('Pam',2,2,true,true,3);t.regain('Pam',false,5,true);
 assert.equal(t.evidence.Pam.interceptions,1);assert.equal(t.evidence.Pam.tackles,0);
 assert.equal(t.evidence.Pam.humanInterceptions,1);
 const sprint=developmentContributions(t.evidence.Pam,1),standing=developmentContributions(t.evidence.Jan,1);
 assert.equal(sprint.breakdown.Tackling.base,3);
 assert.equal(standing.breakdown.Tackling.base,3);
 assert.ok(sprint.breakdown.Pace.combinationBonus>0);
 assert.equal(standing.breakdown.Pace.combinationBonus,0);
 t.regain('Pam',true,10);assert.equal(t.evidence.Pam.interceptions,1);assert.equal(t.evidence.Pam.tackles,1);
 t.regain('Pam',false,11);assert.equal(t.evidence.Pam.interceptions,1);
});
