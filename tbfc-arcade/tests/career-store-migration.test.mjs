import test from 'node:test'
import assert from 'node:assert/strict'
import {createCareer} from '../src/careerSeason.ts'
import {loadSlot} from '../src/careerStore.ts'

test('D4 career saves reopen in TERMINUS PREMIER with club and history divisions migrated',()=>{
 const roster='Meghan Pam Jan Mandy Jeremy Chris Sean Stubbs José Steven Daniel Nelson Nadia'.split(' ')
 const c=createCareer('Sean','terminusPremier',123,roster,new Set(['Meghan','Pam','Jan','Mandy','Nadia']),6,true)
 c.division='d4'
 c.clubDivisions['Barely United']='d4'
 c.history.push({season:0,division:'d4',place:1,points:12,reports:[],schedule:[]})
 const raw=JSON.stringify({...c,simulate:false})
 const previous=globalThis.localStorage
 globalThis.localStorage={getItem:key=>key==='tbfc.arcade.career.v1.0'?raw:null}
 try{
  const loaded=loadSlot(0)
  assert.equal(loaded.division,'terminusPremier')
  assert.equal(loaded.clubDivisions['Barely United'],'terminusPremier')
  assert.equal(loaded.history[0].division,'terminusPremier')
  assert.equal('simulate' in loaded,false)
 }finally{globalThis.localStorage=previous}
})

test('loading compacts old chat on disk without changing revision or match history',()=>{
 const roster='Meghan Pam Jan Mandy Jeremy Chris Sean Stubbs José Steven Daniel Nelson Nadia'.split(' ')
 const c=createCareer('Meghan','beginnerLeague',123,roster,new Set(['Meghan','Pam','Jan','Mandy','Nadia']),6,true)
 c.chat=[{name:'Chris',text:'obsolete '.repeat(500),date:'old'},{name:'Full Time',text:'last result',date:'latest'}]
 c.snapkickAssets={obsolete:'unused image bytes'.repeat(500)}
 const storage=new Map([['tbfc.arcade.career.v1.0',JSON.stringify(c)]])
 const size=storage.get('tbfc.arcade.career.v1.0').length,previous=globalThis.localStorage
 globalThis.localStorage={getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)}
 try{
  loadSlot(0)
  const raw=storage.get('tbfc.arcade.career.v1.0'),saved=JSON.parse(raw)
  assert.ok(raw.length<size);assert.equal(saved.revision,c.revision)
  assert.deepEqual(saved.reports,c.reports);assert.deepEqual(saved.schedule,c.schedule)
  assert.equal(saved.chat.length,1);assert.deepEqual(saved.snapkickAssets,{})
 }finally{globalThis.localStorage=previous}
})
