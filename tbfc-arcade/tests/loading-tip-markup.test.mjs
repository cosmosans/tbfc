import test from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
const result=await build({entryPoints:['tbfc-arcade/src/loadingTipMarkup.ts'],bundle:true,write:false,format:'esm',loader:{'.css':'empty'}});
const {loadingTipMarkup}=await import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].text).toString('base64'));
test('renders button references and combinations',()=>{
 const html=loadingTipMarkup('Hold B, tap A, RB + B, X/Y, LT RT LS RS LB.');
 assert.deepEqual([...html.matchAll(/data-pad="(\w+)"/g)].map(m=>m[1]),['B','A','RB','B','X','Y','LT','RT','LS','RS','LB']);
});
test('preserves prose and supports explicitly marked A',()=>{
 assert.equal(loadingTipMarkup('A great pass. A through ball. ARCADE BURN.'),'A great pass. A through ball. ARCADE BURN.');
 assert.equal((loadingTipMarkup('(A) or {A}').match(/data-pad="A"/g)||[]).length,2);
});
test('escapes user-edited tips without interpreting HTML',()=>{
 assert.equal(loadingTipMarkup('<img src=x onerror="bad"> &'), '&lt;img src=x onerror=&quot;bad&quot;&gt; &amp;');
});
test('loading tips carry the current keyboard gameplay mappings',()=>{
 const html=loadingTipMarkup('Tap A, B, X, Y. Hold RB and RT. Aim with LS.');
 assert.deepEqual([...html.matchAll(/data-key="([^"]+)"/g)].map(m=>m[1]),['J','Space','K','U','H','Shift','WASD']);
});
