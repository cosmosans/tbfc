import test from 'node:test';
import assert from 'node:assert/strict';
import {walkOutsidePitch,spectatorAxis} from '../src/spectatorCamera.ts';
const move=(x,z,dx,dz)=>walkOutsidePitch(x,z,dx,dz,21,12);
const outside=p=>assert.ok(Math.abs(p.x)>=21.35||Math.abs(p.z)>=12.35,JSON.stringify(p));
test('both touchlines block entry even with a large movement step',()=>{
 for(const sign of [-1,1]){
  const p=move(0,sign*13,0,-sign*100);
  assert.equal(p.z,sign*12.35);outside(p);
 }
});
test('both end lines block entry',()=>{
 for(const sign of [-1,1]){
  const p=move(sign*22,0,-sign*100,0);
  assert.equal(p.x,sign*21.35);outside(p);
 }
});
test('walking into a touchline slides along it',()=>{
 const p=move(0,12.35,2,-2);
 assert.deepEqual(p,{x:2,z:12.35});
});
test('walk around a corner and continue behind the goal',()=>{
 let p=move(20,13,3,0);outside(p);
 p=move(p.x,p.z,0,-15);outside(p);
 assert.deepEqual(p,{x:23,z:-2});
 p=move(p.x,p.z,-10,0);outside(p);assert.equal(p.x,21.35);
});
test('diagonal attempts at all corners stay outside the pitch',()=>{
 for(const sx of [-1,1])for(const sz of [-1,1]){
  let p={x:sx*22,z:sz*13};
  for(let i=0;i<100;i++){p=move(p.x,p.z,-sx*.1,-sz*.1);outside(p);}
 }
});
test('stick deadzone avoids drifting and preserves full-speed movement',()=>{
 assert.equal(spectatorAxis(.1),0);assert.equal(spectatorAxis(-.17),0);
 assert.equal(spectatorAxis(1),1);assert.equal(spectatorAxis(-1),-1);
});
test('career Spectator is available only after choosing to watch a requested substitution',async()=>{
 const {careerSpectatorAllowed:allowed}=await import('../src/spectatorCamera.ts');
 assert.equal(allowed(true,'burner','player',true,false),true);
 assert.equal(allowed(false,'burner','player',true,false),false);
 assert.equal(allowed(true,'burner','player',true,true),false);
 assert.equal(allowed(true,'burner','player',false,false),false);
 for(const mode of ['team','sim',undefined])assert.equal(allowed(true,mode,'player',true,false),false);
 assert.equal(allowed(true,'burner','team',true,false),false);
});
