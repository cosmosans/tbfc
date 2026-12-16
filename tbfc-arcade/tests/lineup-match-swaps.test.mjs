import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
const source=readFileSync(new URL('../src/lineup.ts',import.meta.url),'utf8');
const legal=source.slice(source.indexOf('  function legalSwap('),source.indexOf('  const style =',source.indexOf('  function legalSwap(')));
const start=source.lastIndexOf('      if (b.dataset.slot !== undefined) {');
const handler=source.slice(start,source.indexOf('      if (b.dataset.name',start));
function swap(slots,from,to){
 let closed=false;
 const context={slots:[...slots],editing:from,count:3,match:{},street:false,lab:false,b:{dataset:{slot:String(to)}},audio:{menu(){}},close(){closed=true},draw(){},availableWomen:trial=>trial.slice(0,3).filter(n=>n?.startsWith('W')).length};
 vm.runInNewContext(ts.transpileModule(`${legal}\nfunction click(){${handler}}\nclick();`,{compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText,context);
 return {slots:Array.from(context.slots),closed};
}
test('Manage Subs swaps two field positions without removing either player',()=>{
 assert.deepEqual(swap(['W1','W2','M1','M2'],0,2),{slots:['M1','W2','W1','M2'],closed:true});
});
test('Manage Subs exchanges a field player and a bench player in either direction',()=>{
 const expected={slots:['W1','W2','M2','M1'],closed:true};
 assert.deepEqual(swap(['W1','W2','M1','M2'],2,3),expected);
 assert.deepEqual(swap(['W1','W2','M1','M2'],3,2),expected);
});
test('Manage Subs rejects an empty replacement and a swap below the women minimum',()=>{
 for(const [slots,from,to] of [[['W1','W2','M1',null],2,3],[['W1','W2','M1','M2'],0,3]]){
  assert.deepEqual(swap(slots,from,to),{slots,closed:false});
 }
});
