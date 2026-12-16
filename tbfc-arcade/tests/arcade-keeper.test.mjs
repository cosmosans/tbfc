import test from 'node:test';
import assert from 'node:assert/strict';
import {arcadeKeeperPosition} from '../src/shootingKeeper.ts';
test('Arcade keeper must react before moving, with travel limited by elapsed seconds',()=>{
 const start=arcadeKeeperPosition(19.6,0,1.8,.1,.7,80);
 assert.equal(start.z,0);
 const early=arcadeKeeperPosition(19.6,0,1.8,.2,.7,80);
 const late=arcadeKeeperPosition(19.6,0,1.8,.4,.7,80);
 assert.ok(early.z>0&&early.z<.3);assert.ok(late.z>early.z);
 assert.equal(early.x,19.6);
 assert.equal(arcadeKeeperPosition(19.6,0,-1.8,.2,.7,80).z,-early.z);
 assert.ok(arcadeKeeperPosition(19.6,0,1.8,.2,.7,95).z>early.z);
});
