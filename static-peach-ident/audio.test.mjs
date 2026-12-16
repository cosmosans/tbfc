import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';

function setup(storage=new Map()) {
 const elements=new Map(),sources=[];
 const drawing=new Proxy({}, {get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)});
 class Element {
  constructor(){this.children=[];this.handlers={};this.checked=true;this.value='';}
  append(...items){this.children.push(...items);}
  replaceChildren(){this.children=[];}
  addEventListener(name,handler){this.handlers[name]=handler;}
  setAttribute(){}
  getContext(kind){return kind==='webgl'?null:drawing;}
  getBoundingClientRect(){return {width:640,height:360};}
 }
 const document={getElementById(id){if(!elements.has(id))elements.set(id,new Element());return elements.get(id);},createElement(){return new Element();},addEventListener(){}};
 class AudioContext {
  currentTime=0;destination={};
  async resume(){}
  async decodeAudioData(){return {duration:4};}
  createGain(){return {gain:{value:1},connect(){},disconnect(){}};}
  createBufferSource(){const source={playbackRate:{value:1},connect(){},disconnect(){},start(...args){this.started=args;},stop(){this.stopped=true;}};sources.push(source);return source;}
 }
 const scope={localStorage:{getItem:key=>storage.get(key)??null,setItem:(key,value)=>storage.set(key,value)},document,AudioContext,Path2D:class {},structuredClone,performance:{now:()=>0},matchMedia:()=>({matches:false}),requestAnimationFrame(){},addEventListener(){},navigator:{},console};
 vm.createContext(scope);
 for(const name of ['render-settings.js','renderer.js','timeline.js','playground.js'])vm.runInContext(readFileSync(new URL(name,import.meta.url),'utf8'),scope);
 return {elements,sources};
}
test('master upload selects soundtrack and replay stops previous source',async()=>{
 const {elements,sources}=setup();
 const slot=elements.get('audio-slots').children.at(-1);
 const file=slot.children.find(child=>child.type==='file');
 file.files=[{name:'studio-master.wav',arrayBuffer:async()=>new ArrayBuffer(0)}];
 await file.handlers.change();
 assert.equal(elements.get('audio-mode').value,'mixed');
 assert.match(elements.get('status').textContent,/Mastered soundtrack selected/);
 await elements.get('play').onclick();
 assert.equal(sources.length,1);
 assert.equal(sources[0].started[1],0);
 elements.get('replay').onclick();
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(sources[0].stopped,true);
 assert.equal(sources.length,2);
 assert.equal(sources[1].started[1],0);
 elements.get('audio-mode').value='cues';
 elements.get('audio-mode').onchange();
 await elements.get('play').onclick();
 assert.equal(sources[1].stopped,true);
 assert.equal(sources.length,2,'Cue mode must not play the mastered track');
});

test('display changes preserve audio playback and remember each mode',async()=>{
 const {elements,sources}=setup();
 const file=elements.get('audio-slots').children.at(-1).children.find(child=>child.type==='file');
 file.files=[{name:'master.wav',arrayBuffer:async()=>new ArrayBuffer(0)}];await file.handlers.change();
 await elements.get('play').onclick();
 const mode=elements.get('render-mode');mode.value='arcade-crt';mode.onchange();
 const row=elements.get('render-sliders').children.find(child=>child.children[0].textContent==='Phosphor glow');
 row.children[2].value='.4';row.children[2].handlers.input();
 assert.equal(sources[0].stopped,undefined);
 assert.equal(sources.length,1);
 mode.value='vhs';mode.onchange();mode.value='arcade-crt';mode.onchange();
 const saved=JSON.parse(elements.get('config').value);
 assert.equal(saved.render.overrides['arcade-crt'].glow,.4);
 elements.get('reset-render').onclick();
 assert.equal(JSON.parse(elements.get('config').value).render.overrides['arcade-crt'],undefined);
 assert.equal(sources[0].stopped,undefined);
});

test('reload restores settings, comfort toggles and selected panel without autoplay',()=>{
 const storage=new Map();let {elements}=setup(storage);
 const config=JSON.parse(elements.get('config').value);
 config.speed=.75;config.palette.peach='#cc6633';config.disturbances.big.times=[1000];config.cues.mixed.file='my-score.wav';config.audioMode='mixed';
 elements.get('config').value=JSON.stringify(config);elements.get('apply').onclick();
 elements.get('noise').checked=true;elements.get('noise').onchange();
 elements.get('sound').checked=false;elements.get('sound').onchange();
 elements.get('tab-audio').onclick();
 const reloaded=setup(storage);elements=reloaded.elements;
 const restored=JSON.parse(elements.get('config').value);
 assert.equal(restored.speed,.75);assert.equal(restored.palette.peach,'#cc6633');assert.deepEqual(restored.disturbances.big.times,[1000]);
 assert.equal(restored.cues.mixed.file,'my-score.wav');assert.equal(elements.get('audio-mode').value,'mixed');
 assert.equal(elements.get('noise').checked,true);assert.equal(elements.get('sound').checked,false);
 assert.equal(elements.get('panel-audio').hidden,false);assert.equal(elements.get('panel-picture').hidden,true);
 assert.equal(reloaded.sources.length,0);
});
test('corrupt or unavailable storage does not prevent startup',()=>{
 const corrupt=new Map([['static-peach-ident-settings-v1','{bad json']]);
 assert.doesNotThrow(()=>setup(corrupt));
 const unavailable={get(){throw Error('Blocked');},set(){throw Error('Quota');}};
 const {elements}=setup(unavailable);
 assert.match(elements.get('save-status').textContent,/storage unavailable/);
 assert.equal(JSON.parse(elements.get('config').value).duration,4000);
});
