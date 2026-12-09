import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
function harness({missing=false,reduced=false}={}) {
 const spec={file:'test.png',cell:64,columns:3,rows:1,frames:3,fps:10,anchorX:32,groundY:60,standingHeight:46};
 let source=fs.readFileSync(new URL('../src/vibeReactions.ts',import.meta.url),'utf8')
  .replace("import entries from './vibeReactionCatalog.json';",`const entries=${JSON.stringify({Jan:{vibe_settled:spec}})};`)
  .replace(/import\.meta\.glob<string>\([^;]+;/,"({ './art/test.png': 'test.png' });");
 if(missing)source=source.replace("({ './art/test.png': 'test.png' })",'({})');
 const callbacks=new Map(),draws=[];let id=0,removed=0;
 const context={imageSmoothingEnabled:false,clearRect(){},drawImage(...args){draws.push(args)}};
 const host={isConnected:true,style:{backgroundImage:'idle'},append(){}};
 const sandbox={exports:{},Map,Math,Number,performance:{now:()=>0},Image:class{naturalWidth=192;naturalHeight=64;async decode(){}},document:{createElement:()=>({setAttribute(){},getContext:()=>context,remove(){removed++}})},requestAnimationFrame:cb=>{callbacks.set(++id,cb);return id},cancelAnimationFrame:id=>callbacks.delete(id)};
 vm.runInNewContext(ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,sandbox);
 return {api:sandbox.exports,host,draws,callbacks,removed:()=>removed,reduced};
}
test('all Vibe boundaries select the resulting reaction',()=>{
 const {api}=harness();
 for(const [score,id] of [[1,'taking_break'],[3,'taking_break'],[4,'disengaging'],[6,'disengaging'],[7,'frustrated'],[9,'frustrated'],[10,'settled'],[12,'settled'],[13,'thriving'],[15,'thriving']])assert.equal(api.reactionForVibe(score),`vibe_${id}`);
 assert.equal(api.reactionFrame(100,3,10),2);
});
test('one-shot holds last frame, never restarts, and disposes',async()=>{
 const h=harness(),p=h.api.createVibeReactionPlayer(h.host,'Jan');p.play(10);await new Promise(r=>setImmediate(r));
 assert.equal(h.draws.length,1);
 const cb=[...h.callbacks.values()][0];h.callbacks.clear();cb(500);
 assert.equal(h.draws.at(-1)[1],128);assert.equal(h.callbacks.size,0);
 p.play(10);await new Promise(r=>setImmediate(r));assert.equal(h.draws.length,2);
 p.dispose();assert.equal(h.removed(),1);assert.equal(h.host.style.backgroundImage,'idle');
});
test('missing assets preserve fallback; reduced motion holds final pose',async()=>{
 const missing=harness({missing:true});missing.api.createVibeReactionPlayer(missing.host,'Jan').play(10);
 const h=harness();h.api.createVibeReactionPlayer(h.host,'Jan',{reduced:true}).play(10);await new Promise(r=>setImmediate(r));
 assert.equal(missing.draws.length,0);assert.equal(missing.host.style.backgroundImage,'idle');
 assert.equal(h.draws[0][1],128);assert.equal(h.callbacks.size,0);
});
test('disposing before decode prevents late playback',async()=>{
 const h=harness(),p=h.api.createVibeReactionPlayer(h.host,'Jan');p.play(10);p.dispose();await new Promise(r=>setImmediate(r));assert.equal(h.draws.length,0);assert.equal(h.callbacks.size,0);
});
