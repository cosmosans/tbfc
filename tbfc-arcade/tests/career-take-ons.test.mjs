import test from 'node:test';
import assert from 'node:assert/strict';
import {CareerTakeOns} from '../src/careerTakeOns.ts';
import {emptyEvidence,developmentContributions} from '../src/careerPerformance.ts';
const defenders=[{id:'rival',x:2,z:0}];
function run(t,{sprint=true,eligible=true,z=0,clock=10}={}){
 t.update({x:0,z},defenders,sprint,eligible,.1,clock);
 for(let i=1;i<=8;i++){
  const result=t.update({x:i*.5,z},defenders,sprint,eligible,.1,clock+i*.1);
  if(result)return result;
 }
 for(let i=0;i<5;i++){
  const result=t.update({x:4,z},defenders,sprint,eligible,.1,clock+1+i*.1);
  if(result)return result;
 }
}
test('controlled sprint past defender rewards once after retention, with cooldown',()=>{
 const t=new CareerTakeOns();assert.equal(run(t),'rival');assert.equal(run(t,{clock:20}),undefined);assert.equal(run(t,{clock:80}),'rival');
});
test('running without sprint, far away, or uncontrolled does not qualify',()=>{
 for(const options of [{sprint:false},{eligible:false},{z:8}])assert.equal(run(new CareerTakeOns(),options),undefined);
});
test('possession loss and teleport cancel the attempt',()=>{
 for(const dt of [.1,1]){
  const t=new CareerTakeOns();t.update({x:0,z:0},defenders,true,true,.1,0);
  t.update({x:4,z:0},defenders,true,dt===1,dt,1);
  for(let i=0;i<6;i++)assert.equal(t.update({x:4,z:0},defenders,true,true,.1,2+i*.1),undefined);
 }
});
test('take-ons earn dribbling without requiring a resisted tackle; old evidence still works',()=>{
 const e=emptyEvidence();e.humanMinutes=20;e.successfulTakeOns=1;
 const result=developmentContributions(e,1);assert.equal(result.earned.Dribbling,1);
 delete e.successfulTakeOns;assert.equal(developmentContributions(e,1).earned.Dribbling,0);
 e.resisted=1;assert.equal(developmentContributions(e,1).earned.Dribbling,1);
});

import {CareerTackleEscapes} from '../src/careerTakeOns.ts';
test('tackle escape requires retained possession, sprint and actual separation',()=>{
 const d={id:'rival',x:0,z:0};
 function setup(){const t=new CareerTackleEscapes();t.begin({x:.5,z:0},d,0);return t;}
 const t=setup();
 for(let i=1;i<5;i++)assert.equal(t.update({x:.5+i*.5,z:0},[d],true,true,.1,i),undefined);
 assert.equal(t.update({x:3,z:0},[d],true,true,.1,5),'rival');
 t.begin({x:.5,z:0},d,10);assert.equal(t.pending,false);
 t.begin({x:.5,z:0},d,70);assert.equal(t.pending,true);
 for(const scenario of ['loss','no sprint','no space','no tackle']){
  const e=scenario==='no tackle'?new CareerTackleEscapes():setup();
  for(let i=1;i<=10;i++)assert.equal(e.update({x:scenario==='no space'?.5:3,z:0},[d],scenario!=='no sprint',scenario!=='loss',.1,i),undefined,scenario);
 }
});
test('escape reward adds Dribbling without manufacturing another tackle or Pace sprint',()=>{
 const e=emptyEvidence();e.humanMinutes=20;e.tackleEscapes=1;
 const result=developmentContributions(e,1);
 assert.equal(result.earned.Dribbling,1);assert.equal(result.earned.Tackling,0);assert.equal(result.earned.Pace,0);
});
