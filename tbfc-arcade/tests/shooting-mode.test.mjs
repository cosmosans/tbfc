import test from 'node:test';
import assert from 'node:assert/strict';
import {readPlayerControlMode,setPlayerControlMode,playerControlModeKey} from '../src/shootingMode.ts';
test('new players and unknown saved values start in Arcade, ignoring the retired setting',()=>{
 for(const value of [null,'legacy','invalid']) {
  const entries=new Map([['tbfc-shooting-mode','simulation'],[playerControlModeKey(1),value]]);
  const storage={getItem:key=>entries.get(key)??null,setItem:(key,value)=>entries.set(key,value)};
  assert.equal(readPlayerControlMode(1,storage),'arcade');
 }
});
test('existing Classic player preferences survive removal of the global setting',()=>{
 const values=new Map([[playerControlModeKey(1),'simulation']]);
 const storage={getItem:key=>values.get(key)??null,setItem:(key,value)=>values.set(key,value)};
 assert.equal(readPlayerControlMode(1,storage),'simulation');
 setPlayerControlMode(1,'arcade',storage);assert.equal(readPlayerControlMode(1,storage),'arcade');
});
test('blocked storage does not prevent selecting a session preference',()=>{
 const storage={getItem(){throw Error('blocked')},setItem(){throw Error('blocked')}};
 setPlayerControlMode(10,'simulation',storage);assert.equal(readPlayerControlMode(10,storage),'simulation');
 setPlayerControlMode(10,'arcade',storage);assert.equal(readPlayerControlMode(10,storage),'arcade');
});
test('a quota failure retains the chosen mode even when the old preference is readable',()=>{
 const storage={getItem:()=> 'arcade',setItem(){throw Error('quota')}};
 setPlayerControlMode(11,'simulation',storage);assert.equal(readPlayerControlMode(11,storage),'simulation');
});
