import test from 'node:test';
import assert from 'node:assert/strict';
import {lineupChemistry,pairRating,positionChemistryPenalty} from '../src/lineupChemistry.ts';
const club='Turf Burners FC';
test('position penalties honor ordered and shared preference tiers',()=>{
 assert.equal(positionChemistryPenalty(club,'Felipe','CAM'),0);
 assert.equal(positionChemistryPenalty(club,'Felipe','ST'),.05);
 assert.equal(positionChemistryPenalty(club,'Felipe','RW'),.10);
 assert.equal(positionChemistryPenalty(club,'Felipe','GK'),.10);
 assert.equal(positionChemistryPenalty(club,'Jeremy','RB'),.05);
 assert.equal(positionChemistryPenalty(club,'Chris','LCB'),0);
 assert.equal(positionChemistryPenalty(club,'Felipe','CM'),0);
 assert.equal(positionChemistryPenalty('Other','Felipe','GK'),0);
});
test('neighbor links combine both position penalties without changing base pairings',()=>{
 const slots=['Chris','Felipe','Meghan',null,null,null,null];
 const result=lineupChemistry(club,'1-3-3',slots);
 assert.equal(result.links.find(l=>l.a===0&&l.b===1).rating,pairRating(club,'Chris','Felipe')*.95);
 assert.equal(result.links.find(l=>l.a===1&&l.b===2).rating,pairRating(club,'Felipe','Meghan')*.9);
 const both=lineupChemistry(club,'1-3-3',['Chris','Meghan',null,null,null,null,null]);
 assert.equal(both.links[0].rating,pairRating(club,'Chris','Meghan')*.85);
 assert.deepEqual(slots,['Chris','Felipe','Meghan',null,null,null,null]);
});

test('a strong triangle adds only one point to average chemistry',()=>{
 const slots=['Meghan',null,null,'Chris','Bjorn',null,null];
 const bonds={'Chris|Meghan':100,'Bjorn|Meghan':100,'Bjorn|Chris':100};
 const result=lineupChemistry(club,'1-3-3',slots,bonds);
 assert.equal(result.trios,1);
 assert.equal(result.positionPenalty,0);
 // Use ordinary pairings below the cap to distinguish one point from three.
 const normal=lineupChemistry(club,'1-3-3',slots);
 assert.equal(normal.trios,1);
 const average=normal.links.reduce((sum,link)=>sum+link.rating,0)/normal.links.length;
 assert.equal(normal.score,Math.round(average)+1);
});
