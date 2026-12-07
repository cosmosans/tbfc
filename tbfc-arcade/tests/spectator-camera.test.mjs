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
 assert.equal(allowed(true,'team','player',true,false),true);
 assert.equal(allowed(true,'team','captain',true,false),true);
 assert.equal(allowed(true,'burner','captain',true,false),true);
 for(const mode of ['sim',undefined])assert.equal(allowed(true,mode,'player',true,false),false);
 assert.equal(allowed(true,'burner','team',true,false),false);
});

test('zero-human Side Select enables Spectator without a game-mode exception',async()=>{
 const {spectatorCameraAvailable:available}=await import('../src/spectatorCamera.ts');
 const {availableCameras,validCamera}=await import('../src/matchCamera.ts');
 assert.equal(available(0),true);
 for(const humans of [1,2,4]) assert.equal(available(humans),false);
 assert.equal(available(1,true),true);
 assert.ok(availableCameras(false,available(0)).some(c=>c.id==='spectator'));
 assert.equal(validCamera('spectator',false,available(1)),'sideline');
 assert.equal(validCamera('spectator',false,available(0)),'spectator');
});
test('both career control modes support leaving the named Burner, but simulation and legacy team saves do not',async()=>{
 const {careerSidelineSupported:supported}=await import('../src/spectatorCamera.ts');
 for(const type of ['player','captain']) for(const mode of ['burner','team']) assert.equal(supported(mode,type),true);
 assert.equal(supported('sim','captain'),false);
 assert.equal(supported('team','team'),false);
 assert.equal(supported(undefined,undefined),false);
});
