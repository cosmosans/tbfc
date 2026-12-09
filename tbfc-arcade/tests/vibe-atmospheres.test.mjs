import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
function harness(options={}) {
 const callbacks=new Map(),pixels=[];let now=0,id=0,removed=false;
 const ctx={save(){},restore(){},translate(){},rotate(){},clearRect(){pixels.length=0},createRadialGradient(){return {addColorStop(){}}},fillRect(x,y,w,h){pixels.push([x,y,w,h,this.fillStyle,this.globalAlpha])},beginPath(){},moveTo(){},lineTo(){},closePath(){},fill(){},arc(){},stroke(){}};
 const canvas={dataset:{},setAttribute(){},getContext:()=>ctx,remove(){removed=true}};
 const sandbox={exports:{},Math,Number,performance:{now:()=>now},document:{createElement:()=>canvas},requestAnimationFrame:cb=>{callbacks.set(++id,cb);return id},cancelAnimationFrame:id=>callbacks.delete(id)};
 const source=fs.readFileSync(new URL('../src/vibeFanfare.ts',import.meta.url),'utf8');
 vm.runInNewContext(ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText,sandbox);
 const effect=sandbox.exports.mountVibeFanfare({prepend(){}},options);
 return {api:sandbox.exports,effect,canvas,callbacks,pixels,removed:()=>removed,step(t){now=t;const c=[...callbacks.values()];callbacks.clear();c.forEach(cb=>cb(t))}};
}
test('all five tiers animate for ten seconds and dispose cleanly',()=>{
 for(const score of [1,4,7,10,13]){
  const h=harness();h.effect.update(score);h.step(500);const before=JSON.stringify(h.pixels);
  for(let t=1000;t<=10000;t+=100)h.step(t);
  assert.notEqual(JSON.stringify(h.pixels),before);assert.equal(h.callbacks.size,1);
  h.effect.dispose();assert.equal(h.callbacks.size,0);assert.equal(h.removed(),true);
 }
});
test('tier transition preserves old particles during the crossfade',()=>{
 const h=harness();h.effect.update(3);h.step(500);h.effect.update(4);h.step(900);
 assert.ok(h.pixels.some(p=>['#797980','#a6a2ae','#525257'].includes(p[4])));
 assert.ok(h.pixels.some(p=>['#b36b42','#cc743e','#e6612e'].includes(p[4])));
 h.step(1700);assert.ok(!h.pixels.some(p=>['#797980','#a6a2ae','#525257'].includes(p[4])));
});
test('only Thriving has rays, and quiet settings schedule no loops',()=>{
 const h=harness();assert.deepEqual(Array.from(h.api.vibeAtmospheres,p=>p.rays),[false,false,false,false,true]);
 for(const options of [{reduced:true},{reducedFlashing:true}]){
  const q=harness(options);for(const score of [1,4,7,10,13]){q.effect.update(score);assert.equal(q.callbacks.size,0)}q.effect.dispose();
 }
});
