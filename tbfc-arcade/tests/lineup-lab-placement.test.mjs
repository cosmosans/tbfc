import test from 'node:test';
import assert from 'node:assert/strict';
import {placeBurner} from '../src/lineupLabPlacement.ts';

test('pool placement replaces the occupant without duplicating players',()=>{
 const slots=['Pam','Chris',null,null,null,null,'Sean',null,null,null,null];
 const placed=placeBurner(slots,'Jan',0);
 assert.equal(placed[0],'Jan');
 assert.equal(placed.includes('Pam'),false);
 assert.equal(slots[0],'Pam');
});
test('occupied positions and bench swap atomically; empty slots move',()=>{
 const slots=['Pam','Chris',null,null,null,null,'Sean','Jan',null,null,null];
 assert.deepEqual(placeBurner(slots,'Pam',1).slice(0,2),['Chris','Pam']);
 const bench=placeBurner(slots,'Pam',7);
 assert.equal(bench[0],'Jan'); assert.equal(bench[7],'Pam');
 const empty=placeBurner(slots,'Pam',2);
 assert.equal(empty[0],null); assert.equal(empty[2],'Pam');
 assert.deepEqual(placeBurner(slots,'Pam',0),slots);
});
test('returning to the pool clears only the held player',()=>{
 const slots=['Pam','Chris',null];
 assert.deepEqual(placeBurner(slots,'Pam',null),[null,'Chris',null]);
 assert.deepEqual(placeBurner(slots,'Jan',null),slots);
 assert.deepEqual(placeBurner(slots,'Pam',50),slots);
});

const {nearestPosition}=await import('../src/lineupLabPlacement.ts');
test('nearest-center selection is forgiving between boxes and follows formation coordinates',()=>{
 const positions=[{slot:0,x:100,y:100},{slot:1,x:400,y:200},{slot:2,x:700,y:100}];
 assert.equal(nearestPosition(270,280,positions),1);
 assert.equal(nearestPosition(610,290,positions),2);
 assert.equal(nearestPosition(100,100,[]),null);
 // Pickup candidates contain only occupied positions; empty positions cannot steal focus.
 assert.equal(nearestPosition(400,200,positions.filter(p=>p.slot!==1)),0);
});
