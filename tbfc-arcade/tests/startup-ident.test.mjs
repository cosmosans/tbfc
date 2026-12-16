import test from 'node:test';
import assert from 'node:assert/strict';
import {shouldPlayStudioIdent} from '../src/startupPolicy.ts';
import {StaticPeachConfig as config} from '../src/studioIdent/config.js';
import {StaticPeachTimeline as timeline} from '../src/studioIdent/timeline.js';

test('fresh startups always play the ident, including another launch with no state', () => {
  assert.equal(shouldPlayStudioIdent('', null), true);
  assert.equal(shouldPlayStudioIdent('', {}), true);
  assert.equal(shouldPlayStudioIdent('', null), true);
});
test('background feeds and internal mode reloads bypass the ident', () => {
  assert.equal(shouldPlayStudioIdent('?broadcast=1', null), false);
  for (const state of [
    {menuReturnLoading:true}, {careerReturnLoading:true}, {arcadeMenu:true},
    {arcadeCareer:0}, {careerLaunch:{}}, {streetRematch:{}}, {kickoffMenu:true},
    {practiceMenu:true}, {houseEdit:{}},
  ]) assert.equal(shouldPlayStudioIdent('', state), false, JSON.stringify(state));
});
test('production ident keeps mastered timing, final logo and scheduled interference', () => {
  assert.equal(config.duration, 8500);
  assert.equal(config.cues.mixed.file, 'full-score-keys.mp3');
  assert.equal(config.audioMode, 'mixed');
  assert.equal(timeline.stateAt(config.duration, config).studios, 1);
  assert.ok(timeline.disturbanceAt(7001, config).amount > 0);
  assert.equal(timeline.disturbanceAt(7001, config, true).amount, 0);
});

import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
const identCode = ts.transpileModule(readFileSync(new URL('../src/studioIdent.ts', import.meta.url), 'utf8'), {
  compilerOptions:{module:ts.ModuleKind.CommonJS, target:ts.ScriptTarget.ES2022},
}).outputText;
function playbackHarness({brokenRenderer=false}={}) {
  const listeners=new Map(), frames=new Map(), events=[];
  let now=0, pad=false, next=0;
  const button={}, canvas={};
  const host={setAttribute(){},querySelector:selector=>selector==='button'?button:canvas,remove(){events.push('removed');}};
  const audio={preload:'',volume:1,paused:true,readyState:0,currentTime:0,
    play:()=>Promise.reject(Error('Autoplay blocked')),pause(){events.push('audio-paused');},
    removeAttribute(){events.push('audio-released');},load(){}};
  const context={exports:{},
    require:name=>{
      if(name.includes('/draw.js'))return {createIdent:()=>{
        if(brokenRenderer)throw Error('Canvas unavailable');
        return {duration:8500,draw(){events.push('draw');},destroy(){events.push('renderer-released');}};
      }};
      if(name.includes('audioMixer'))return {audioLevel:()=>1,onMixerChange:()=>()=>events.push('unsubscribed')};
      if(name.includes('renderModes'))return {readRenderPreferences:()=>({reducedMotion:false,reducedFlashing:false})};
      return {default:'soundtrack.mp3'};
    },
    document:{createElement:()=>host,body:{append(){events.push('mounted');}}},
    window:{addEventListener:(name,handler)=>listeners.set(name,handler),removeEventListener:name=>listeners.delete(name)},
    Audio:function(){return audio;},localStorage:{getItem:()=>null},
    matchMedia:()=>({matches:false}),performance:{now:()=>now},
    navigator:{getGamepads:()=>pad?[{connected:true,buttons:[{pressed:true}]}]:[]},
    requestAnimationFrame:handler=>{frames.set(++next,handler);return next;},
    cancelAnimationFrame:id=>frames.delete(id),
  };
  vm.runInNewContext(identCode,context);
  return {events,listeners,button,
    start:()=>context.exports.showStudioIdent(),
    tick(time,pressA=false){now=time;pad=pressA;const current=[...frames.values()];frames.clear();for(const callback of current)callback();},
  };
}
for(const input of ['controller A','keyboard','click','natural completion']) {
  test(`ident ${input} releases audio, renderer and input listeners`,async()=>{
    const harness=playbackHarness(),playing=harness.start();
    assert.ok(harness.events.includes('draw'));
    if(input==='controller A')harness.tick(100,true);
    else if(input==='keyboard')harness.listeners.get('keydown')({code:'Enter',repeat:false,preventDefault(){},stopImmediatePropagation(){}});
    else if(input==='click')harness.button.onclick();
    else harness.tick(8501);
    await playing;
    assert.ok(harness.events.includes('audio-released'));
    assert.ok(harness.events.includes('renderer-released'));
    assert.ok(harness.events.includes('removed'));
    assert.equal(harness.listeners.size,0);
  });
}
test('renderer failure cleans up the startup screen so game loading can proceed',async()=>{
  const harness=playbackHarness({brokenRenderer:true});
  await assert.rejects(harness.start(),/Canvas unavailable/);
  assert.ok(harness.events.includes('removed'));
  assert.ok(harness.events.includes('audio-released'));
  assert.equal(harness.listeners.size,0);
});
