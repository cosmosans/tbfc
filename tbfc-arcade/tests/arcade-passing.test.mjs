import test from 'node:test';
import assert from 'node:assert/strict';
import {planArcadeDelivery,selectDeliveryRecipient,DeliveryButtonLatch} from '../src/arcadePassing.ts';
const context=(kind='pass',distance=10)=>({kind,from:{x:0,z:0},target:{x:distance,z:0},velocity:{x:0,z:0},direction:1,passing:80,stamina:100,pressure:0,ballSpeed:1,resistance:1,hangTime:1,halfWidth:20,halfLength:40});
test('short and long deliveries remain finite across ratings, surfaces and delivery types',()=>{
 for(const kind of ['pass','cross','through'])for(const d of [2,8,20,35])for(const passing of [20,60,95])for(const resistance of [.5,1,1.8]){
  const p=planArcadeDelivery({...context(kind,d),passing,resistance},()=>.5);
  assert.ok(p.duration>0&&Number.isFinite(p.duration));assert.ok(p.power>0&&p.power<=1);
  assert.equal(p.target.x,d+(kind==='through'?2.5:0));assert.equal(p.lift>0,kind==='cross');
 }
});
test('moving recipients are led and through balls reach space further ahead',()=>{
 const c={...context(),velocity:{x:3,z:1}};
 const pass=planArcadeDelivery(c,()=>.5),through=planArcadeDelivery({...c,kind:'through'},()=>.5);
 assert.ok(pass.target.x>10&&pass.target.z>0);assert.ok(through.target.x>pass.target.x);
});
test('ground through-ball physics reaches the selected space with receiving pace',()=>{
 const p=planArcadeDelivery(context('through',25),()=>.5);
 assert.ok(Math.abs(p.launchSpeed*p.duration-.5*p.deceleration*p.duration**2-Math.hypot(p.target.x,p.target.z))<1e-8);
});
test('execution can overhit, underhit and miss; ratings and pressure affect error once',()=>{
 const c=context('cross',30), good=planArcadeDelivery({...c,passing:95},()=>1),bad=planArcadeDelivery({...c,passing:20},()=>1);
 assert.ok(bad.target.x-good.intended.x>good.target.x-good.intended.x);
 assert.ok(planArcadeDelivery(c,()=>0).target.x<c.target.x);
 assert.ok(planArcadeDelivery({...c,pressure:1,stamina:30},()=>1).target.z>planArcadeDelivery(c,()=>1).target.z);
});
test('direction selects a teammate while neutral input uses contextual selection',()=>{
 const mates=[{index:1,x:10,z:0},{index:2,x:0,z:8}];
 assert.equal(selectDeliveryRecipient({x:0,z:0},mates,{x:1,z:0},'pass',1),1);
 assert.equal(selectDeliveryRecipient({x:0,z:0},mates,{x:0,z:1},'cross',1),2);
 assert.equal(selectDeliveryRecipient({x:0,z:0},mates,{x:0,z:0},'pass',1,-1,1),1);
});

test('a held button fires once and remains consumed across a control-mode switch',()=>{
 const input=new DeliveryButtonLatch();
 assert.equal(input.down('P1-A'),true);
 for(let i=0;i<100;i++)assert.equal(input.down('P1-A'),false);
 assert.equal(input.down('P2-A'),true);
 // Switching modes deliberately retains held state: only release arms another press.
 assert.equal(input.down('P1-A'),false);
 input.up('P1-A');assert.equal(input.down('P1-A'),true);
 assert.equal(input.down('P2-A'),false);
});
test('selected recipient and delivery are snapshots rather than references to moving input',()=>{
 const c=context(),p=planArcadeDelivery(c,()=>.5);
 c.target.x=30;c.velocity.x=9;
 assert.equal(p.target.x,10);
});
