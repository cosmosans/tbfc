import test from 'node:test';
import assert from 'node:assert/strict';
import {seasonStadiums,careerStadium} from '../src/careerStadiums.ts';
import {createCareer} from '../src/careerSeason.ts';
import {careerAudit} from '../src/careerAudit.ts';

test('eight games cover six fields with exactly two repeat pairs and no adjacent repeats',()=>{
 for(let i=0;i<500;i++){
  const prior='school', plan=seasonStadiums(`save-${i}`,i%12+1,prior);
  assert.equal(plan.length,8);assert.equal(new Set(plan).size,6);
  assert.equal(plan[0],plan[3]);assert.equal(plan[4],plan[7]);
  assert.notEqual(plan[0],prior);
  assert.ok(plan.every((field,n)=>n===0||field!==plan[n-1]));
  const counts=Object.values(plan.reduce((out,f)=>(out[f]=(out[f]??0)+1,out),{})).sort();
  assert.deepEqual(counts,[1,1,1,1,2,2]);
  assert.deepEqual(plan,seasonStadiums(`save-${i}`,i%12+1,prior));
 }
});
test('rotation persists independently of weather and gameplay RNG; exports leave old venues unknown',()=>{
 const roster=['Pam','Meghan','Jan','Mandy','Steven','Chris','Sean','Daniel','José','Jeremy','Nelson'];
 const c=createCareer('Pam','beginnerLeague',17,roster,new Set(['Pam','Meghan','Jan','Mandy']),6,false,'player');
 const seed=c.seed,weather=structuredClone(c.seasonConditions),conditions=structuredClone(c.week.conditions);
 const field=careerStadium(c),loaded=JSON.parse(JSON.stringify(c));
 assert.equal(careerStadium(loaded),field);assert.equal(c.seed,seed);
 assert.deepEqual(c.seasonConditions,weather);assert.deepEqual(c.week.conditions,conditions);
 const report={score:[1,0],goals:[],shots:[1,0],played:[],simulated:true};
 c.reports=[report,{...report,stadium:field}];
 const exported=careerAudit(c).seasons[0].stadiums;
 assert.deepEqual(exported[0],{matchday:1,id:null,name:null});
 assert.equal(exported[1].id,field);assert.ok(exported[1].name);
});
