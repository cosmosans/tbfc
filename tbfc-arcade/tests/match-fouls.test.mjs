import test from 'node:test';
import assert from 'node:assert/strict';
import {inPenaltyArea,penaltyForFoul} from '../src/matchFouls.ts';
test('penalty area follows both attacking directions, including the painted boundary',()=>{
 for(const direction of [-1,1]){
  for(const [x,z] of [[18,0],[16.6,4.6],[21,-4.6]])assert.equal(inPenaltyArea(x*direction,z,direction),true);
  for(const [x,z] of [[16.59,0],[18,4.61],[21.01,0],[-18,0]])assert.equal(inPenaltyArea(x*direction,z,direction),false);
 }
});
test('only regular matches with goalkeepers award penalties in the attacking box',()=>{
 assert.equal(penaltyForFoul(18,0,1,1,false),true);
 assert.equal(penaltyForFoul(-18,0,-1,1,false),true);
 assert.equal(penaltyForFoul(-18,0,1,1,false),false);
 assert.equal(penaltyForFoul(18,0,1,0,false),false);
 assert.equal(penaltyForFoul(18,0,1,1,true),false);
 assert.equal(penaltyForFoul(10,0,1,1,false),false);
});
