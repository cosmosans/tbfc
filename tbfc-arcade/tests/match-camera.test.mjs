import test from 'node:test';
import assert from 'node:assert/strict';
import {availableCameras, validCamera, cameraView} from '../src/matchCamera.ts';
import {readFileSync} from 'node:fs';
test('multiplayer allows shared views and falls back from solo preferences',()=>{
 assert.deepEqual(availableCameras(true).map(c=>c.id),['sideline','end']);
 for(const id of ['pro','broadcast','tactical',null,'unknown'])assert.equal(validCamera(id,true),'sideline');
 assert.equal(validCamera('end',true),'end');
 assert.equal(availableCameras(false).length,5);
});
test('each preset keeps input and camera axes aligned on both pitch sizes',()=>{
 for(const street of [true,false])for(const {id} of availableCameras(false)){
  const view=cameraView(id,street);
  assert.ok(view.height>0&&view.fov>0);
  assert.equal(view.end?view.side:view.along,0);
  assert.ok(view.end?view.along<0:view.side>0);
 }
});
test('opening lesson no longer requires a camera shortcut',()=>{
 const chapters=JSON.parse(readFileSync(new URL('../src/tutorial/script.json',import.meta.url)));
 assert.deepEqual(chapters[0].events,['move']);
 assert.ok(!JSON.stringify(chapters).includes('{camera}'));
});
test('camera preference survives new matches and multiplayer fallback',async()=>{
 const {readCamera,saveCamera}=await import('../src/matchCamera.ts');
 const entries=new Map();
 const previous=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
 Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:key=>entries.get(key)??null,setItem:(key,value)=>entries.set(key,value)}});
 try{
  assert.equal(readCamera(false),'sideline');
  saveCamera('broadcast');
  assert.equal(readCamera(false),'broadcast');
  assert.equal(readCamera(true),'sideline');
  assert.equal(readCamera(false),'broadcast');
  saveCamera('end');
  assert.equal(readCamera(true),'end');
  assert.equal(readCamera(false),'end');
 }finally{if(previous)Object.defineProperty(globalThis,'localStorage',previous);else delete globalThis.localStorage;}
});
test('Spectator requires explicit eligibility and never appears in normal or multiplayer menus',()=>{
 assert.ok(!availableCameras(false).some(c=>c.id==='spectator'));
 assert.ok(availableCameras(false,true).some(c=>c.id==='spectator'));
 assert.ok(!availableCameras(true,true).some(c=>c.id==='spectator'));
 assert.equal(validCamera('spectator',false),'sideline');
 assert.equal(validCamera('spectator',false,true),'spectator');
 assert.equal(validCamera('spectator',true,true),'sideline');
});
test('Spectator cannot overwrite a saved match camera or load into another match',async()=>{
 const {readCamera,saveCamera}=await import('../src/matchCamera.ts');
 let saved='broadcast';
 const previous=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
 Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:()=>saved,setItem:(_,value)=>{saved=value;}}});
 try{
  saveCamera('spectator');assert.equal(saved,'broadcast');
  saved='spectator';assert.equal(readCamera(false),'sideline');
 }finally{if(previous)Object.defineProperty(globalThis,'localStorage',previous);else delete globalThis.localStorage;}
});
