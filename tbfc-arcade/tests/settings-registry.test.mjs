import test from 'node:test';
import assert from 'node:assert/strict';
import { defaultSettingsValues, normalizeSettings, settingsDefinitions } from '../src/settingsRegistry.ts';

test('invalid schemas and corrupt values fall back without importing progression',()=>{
  for(const input of [null,[],{version:2,values:{renderScale:.5}}]) assert.deepEqual(normalizeSettings(input),defaultSettingsValues());
  const p=normalizeSettings({version:1,values:{renderScale:100,masterVolume:Infinity,halfSpeed:3.5,teamSymbols:'yes',career:{xp:900},autoReplay:false}});
  assert.equal(p.renderScale,1);assert.equal(p.masterVolume,100);assert.equal('halfSpeed' in p,false);assert.equal(p.teamSymbols,false);assert.equal(p.autoReplay,false);assert.equal('career' in p,false);
});
test('all supported values survive persistence and defaults are valid',()=>{
  for(const [key,def] of Object.entries(settingsDefinitions)) {
    assert.ok(def.values.includes(def.default));
    for(const value of def.values)assert.equal(normalizeSettings(JSON.parse(JSON.stringify({version:1,values:{[key]:value}})))[key],value);
  }
});
test('audio channels retain independent levels when master changes',()=>{
  const values={...defaultSettingsValues(),musicVolume:25,ambienceVolume:62,masterVolume:0};
  const muted=normalizeSettings({version:1,values});
  const restored=normalizeSettings({version:1,values:{...muted,masterVolume:100}});
  assert.equal(restored.musicVolume,25);assert.equal(restored.ambienceVolume,62);
});
test('category and global resets preserve progression and unrelated stored preferences',async()=>{
  const data=new Map([['career-save','{"xp":900}'],['challenge-progress','{"unlocked":12}']]);
  globalThis.window=new EventTarget();
  globalThis.document={querySelectorAll:()=>[]};
  globalThis.localStorage={getItem:key=>data.get(key)??null,setItem:(key,value)=>data.set(key,value)};
  const {setSetting,setting,resetSettings}=await import('../src/settingsService.ts');
  setSetting('renderScale',.5);setSetting('musicVolume',25);
  resetSettings('graphics');
  assert.equal(setting('renderScale'),1);assert.equal(setting('musicVolume'),25);
  resetSettings();
  assert.equal(setting('musicVolume'),100);
  assert.equal(data.get('career-save'),'{"xp":900}');assert.equal(data.get('challenge-progress'),'{"unlocked":12}');
  globalThis.localStorage.setItem=()=>{throw Error('storage blocked');};
  assert.equal(setSetting('musicVolume',42),false);assert.equal(setting('musicVolume'),42);
});
