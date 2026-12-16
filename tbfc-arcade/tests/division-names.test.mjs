import test from 'node:test';
import assert from 'node:assert/strict';
import {divisions,divisionLabel,divisionSaveReviver,preferredDivision} from '../src/difficulty.ts';
import {loadSlot} from '../src/careerStore.ts';
import {createCareer,scheduleKickoffs} from '../src/careerSeason.ts';
test('new labels follow the original difficulty order',()=>{
 assert.deepEqual(divisions.map(divisionLabel),["BEGINNER'S LEAGUE",'LIGA 404','TERMINUS PREMIER']);
});
test('legacy careers retain division assignments, other leagues and season history',()=>{
 const roster='Meghan Pam Jan Mandy Jeremy Chris Sean Stubbs José Steven Daniel Nelson Nadia'.split(' ');
 const c=createCareer('Sean','liga404',123,roster,new Set(['Meghan','Pam','Jan','Mandy','Nadia']),6,true,'team');
 scheduleKickoffs(c);
 c.history.push({season:0,division:'terminusPremier',place:2,points:10,reports:[],schedule:[]});
 const raw=JSON.stringify(c).replaceAll('beginnerLeague','beginners').replaceAll('liga404','d6').replaceAll('terminusPremier','d5');
 const previous=globalThis.localStorage;
 globalThis.localStorage={getItem:()=>raw};
 try {
  const loaded=loadSlot(0);
  assert.equal(loaded.division,'liga404');
  assert.deepEqual(loaded.clubDivisions,c.clubDivisions);
  assert.deepEqual(loaded.otherLeagues,c.otherLeagues);
  assert.equal(loaded.history[0].division,'terminusPremier');
  assert.deepEqual(loaded.schedule,c.schedule);
 }finally{globalThis.localStorage=previous;}
});
test('saved difficulty preferences and challenge record keys migrate',()=>{
 const previous=globalThis.localStorage;
 try {
  for(const [old,current] of [['beginners','beginnerLeague'],['d6','liga404'],['d5','terminusPremier']]){
   globalThis.localStorage={getItem:()=>old};assert.equal(preferredDivision(),current);
   const record=JSON.parse(JSON.stringify({[old]:{difficulty:old,goals:5}}),divisionSaveReviver);
   assert.deepEqual(record,{[current]:{difficulty:current,goals:5}});
  }
 }finally{globalThis.localStorage=previous;}
});
