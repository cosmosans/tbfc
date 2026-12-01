import test from 'node:test';
import assert from 'node:assert/strict';
import {readPlayerControlMode,setPlayerControlMode,playerControlModeKey,controlModeForSeat,toggleControlMode,controlModeLabel,matchControlMode} from '../src/shootingMode.ts';
const storage=()=>{const entries=new Map();return {getItem:k=>entries.get(k)??null,setItem:(k,v)=>entries.set(k,v)}};
test('new P1 defaults to Arcade and saves its inherited choice immediately',()=>{
 const s=storage();
 assert.equal(readPlayerControlMode(1,s),'arcade');
 assert.equal(s.getItem(playerControlModeKey(1)),'arcade');
});
test('new slots start in Arcade regardless of retired defaults or existing player choices',()=>{
 const s=storage();
 assert.equal(readPlayerControlMode(1,s),'arcade');
 setPlayerControlMode(1,'simulation',s);
 for(const n of [2,3,4])assert.equal(readPlayerControlMode(n,s),'arcade');
 assert.equal(readPlayerControlMode(1,s),'simulation');
 s.setItem('tbfc-shooting-mode','simulation');
 assert.equal(readPlayerControlMode(5,s),'arcade');
 assert.equal(readPlayerControlMode(2,s),'arcade');
});
test('each player remembers a different choice across matches and modes regardless of the retired default',()=>{
 const s=storage();
 [1,2,3,4].forEach(n=>readPlayerControlMode(n,s));
 setPlayerControlMode(1,'simulation',s);setPlayerControlMode(3,'simulation',s);
 for(const mode of ['classic','street','airBalls','penalties']) {
  s.setItem('tbfc-shooting-mode',mode==='classic'?'arcade':'simulation');
  assert.deepEqual([1,2,3,4].map(n=>readPlayerControlMode(n,s)),['simulation','arcade','simulation','arcade']);
 }
});
test('a corrupt player entry starts in Arcade without corrupting other slots',()=>{
 const s=storage();setPlayerControlMode(2,'simulation',s);
 s.setItem(playerControlModeKey(1),'invalid');
 assert.equal(readPlayerControlMode(1,s),'arcade');assert.equal(readPlayerControlMode(2,s),'simulation');
});
test('match seats keep their captured controls while preferences and teams change',()=>{
 const s=storage();
 const seats=[1,2,3,4].map(number=>({number,side:-1,controlMode:readPlayerControlMode(number,s)}));
 seats[0].controlMode='simulation';seats[2].controlMode='simulation';
 s.setItem('tbfc-shooting-mode','simulation');setPlayerControlMode(2,'simulation',s);
 for(const seat of seats)seat.side=1;
 assert.deepEqual(seats.map(seat=>controlModeForSeat(seat,'simulation')),['simulation','arcade','simulation','arcade']);
 assert.equal(controlModeForSeat(undefined,'arcade'),'arcade');
 assert.equal(controlModeForSeat(undefined,'simulation'),'simulation');
});
test('Y toggles exactly the selected preference and toggles back',()=>{
 const s=storage();
 for(const n of [1,2,3,4])readPlayerControlMode(n,s);
 setPlayerControlMode(3,toggleControlMode(readPlayerControlMode(3,s)),s);
 assert.deepEqual([1,2,3,4].map(n=>readPlayerControlMode(n,s)),['arcade','arcade','simulation','arcade']);
 assert.equal(toggleControlMode(readPlayerControlMode(3,s)),'arcade');
});
test('a blocked preference write still remembers that player within the session',()=>{
 const s={getItem(){throw Error('blocked')},setItem(){throw Error('blocked')}};
 setPlayerControlMode(8,'simulation',s);assert.equal(readPlayerControlMode(8,s),'simulation');
 setPlayerControlMode(8,'arcade',s);assert.equal(readPlayerControlMode(8,s),'arcade');
});

test('Street forces Classic for every slot without changing saved preferences',()=>{
 const s=storage();
 setPlayerControlMode(2,'simulation',s);
 const preferences=[1,2,3,4].map(n=>readPlayerControlMode(n,s));
 assert.deepEqual(preferences.map(mode=>matchControlMode(mode,true)),Array(4).fill('simulation'));
 assert.deepEqual([1,2,3,4].map(n=>readPlayerControlMode(n,s)),preferences);
 assert.deepEqual(preferences.map(mode=>matchControlMode(mode,false)),preferences);
 // The same restriction applies to a returning seat or an Arcade global/solo fallback.
 assert.equal(matchControlMode(controlModeForSeat({controlMode:'arcade'},'arcade'),true),'simulation');
 assert.equal(matchControlMode(controlModeForSeat(undefined,'arcade'),true),'simulation');
});
test('existing Simulation preferences display as Classic without losing their saved choice',()=>{
 const s=storage();s.setItem(playerControlModeKey(1),'simulation');
 assert.equal(controlModeLabel(readPlayerControlMode(1,s)),'CLASSIC');
 assert.equal(controlModeLabel('arcade'),'ARCADE');
 assert.equal(toggleControlMode(readPlayerControlMode(1,s)),'arcade');
});
