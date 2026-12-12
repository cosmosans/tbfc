import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

for (const input of ['Enter','click']) test(`stadium ${input} advances immediately to the chosen field`, async () => {
  const cards = Array.from({length: 6}, () => ({setAttribute(){},focus(){document.activeElement=this}}));
  const controls = new Map();
  let removed = false;
  const dialog = {
    setAttribute(){}, showModal(){}, close(){}, remove(){removed=true},
    querySelectorAll: () => cards,
    querySelector(selector){if(!controls.has(selector))controls.set(selector,{});return controls.get(selector)},
  };
  const document = {createElement:()=>dialog,body:{append(){}},activeElement:null};
  const stubs = {
    './arenaCapabilities':{supportsMode:()=>true},
    './menuPad':{menuPad:()=>null}, './matchAudio':{audio:{menu(){}}},
    './screenUI':{padBadge:()=>''}, './templates/renderMarkup':{renderMarkup:()=>''},
  };
  const context={exports:{},require:name=>stubs[name]??{default:''},document,requestAnimationFrame:()=>1,cancelAnimationFrame(){}};
  const source=readFileSync(new URL('../src/stadiumSelect.ts',import.meta.url),'utf8');
  vm.runInNewContext(ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,context);
  const result=context.exports.selectStadium('westend');
  let stopped=false,prevented=false;
  if(input==='click')cards[1].onclick();
  else dialog.onkeydown({key:'Enter',repeat:false,stopPropagation(){stopped=true},preventDefault(){prevented=true}});
  assert.equal(await result,'westend');
  assert.equal(removed,true);
  if(input==='Enter')assert.equal(stopped,true,'the confirmation event must not reach the next window key listener');
  if(input==='Enter')assert.equal(prevented,true,'prevent native Enter activation after confirming');
});
