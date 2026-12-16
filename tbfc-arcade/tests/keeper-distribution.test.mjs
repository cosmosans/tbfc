import test from 'node:test';
import assert from 'node:assert/strict';
import {outsideKeeperBox,keeperMustRelease,keeperDeliveryLoft} from '../src/keeperDistribution.ts';
test('keeper-box campers are displaced to the nearest safe boundary at either end',()=>{
 for(const direction of [-1,1])for(const fieldX of [21,28])for(const z of [-4,0,4]){
  const point={x:direction*(-fieldX+1.5),z};
  const safe=outsideKeeperBox(point,direction,fieldX);
  assert.ok(safe);assert.equal(outsideKeeperBox(safe,direction,fieldX),null);
  assert.ok(direction*safe.x>=-fieldX+6.05-1e-9||Math.abs(safe.z)>=5.25);
 }
});
test('the protected area mirrors after halftime and leaves distant players untouched',()=>{
 const p={x:-18,z:1},a=outsideKeeperBox(p,1,21),b=outsideKeeperBox({x:18,z:1},-1,21);
 assert.equal(a.x,-b.x);assert.equal(a.z,b.z);
 assert.equal(outsideKeeperBox({x:0,z:0},1,21),null);
 assert.equal(outsideKeeperBox({x:-19,z:7},1,21),null);
});
test('pressing straight toward the keeper cannot cross the protected boundary',()=>{
 let p={x:-14,z:0};
 for(let frame=0;frame<600;frame++){
  p.x-=.1;p=outsideKeeperBox(p,1,21)??p;
  assert.ok(p.x>=-14.95);
 }
});
test('AI distribution has a deadline even with no forward runs available',()=>{
 assert.equal(keeperMustRelease(.8,true),false);
 assert.equal(keeperMustRelease(.85,true),true);
 assert.equal(keeperMustRelease(1.99,false),false);
 assert.equal(keeperMustRelease(2,false),true);
 assert.equal(keeperMustRelease(10,false),true);
});
test('short distribution is a throw, with punts for pressure, distance or goal kicks',()=>{
 assert.equal(keeperDeliveryLoft(8,false,false),1.1);
 assert.equal(keeperDeliveryLoft(8,false,true),3.8);
 assert.equal(keeperDeliveryLoft(20,false,false),3.8);
 assert.equal(keeperDeliveryLoft(8,true,false),3.8);
});
