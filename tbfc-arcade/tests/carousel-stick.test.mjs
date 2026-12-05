import test from 'node:test';
import assert from 'node:assert/strict';
import {carouselStick} from '../src/carouselStick.ts';
test('gradual stick push triggers after crossing the action threshold',()=>{
 const step=carouselStick();
 assert.equal(step(.15,0),0);assert.equal(step(.31,16),0);assert.equal(step(.44,32),0);assert.equal(step(.6,48),1);
 assert.equal(step(.7,64),0);
});
test('hold repeats, reversal acts immediately, and neutral rearms',()=>{
 const step=carouselStick();
 assert.equal(step(.8,0),1);assert.equal(step(.8,449),0);assert.equal(step(.8,450),1);
 assert.equal(step(.8,749),0);assert.equal(step(.8,750),1);
 assert.equal(step(-.8,760),-1);assert.equal(step(0,770),0);assert.equal(step(-.8,780),-1);
});
test('deadzone jitter does not navigate',()=>{
 const step=carouselStick();for(let i=0;i<100;i++)assert.equal(step(i%2?.18:-.18,i*16),0);
});
