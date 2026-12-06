import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
test('every release note has a concise authored headline',()=>{
 const html=readFileSync(new URL('../src/changeLog.html',import.meta.url),'utf8');
 const entries=[...html.matchAll(/<li\b[^>]*>([\s\S]*?)<\/li>/g)];
 assert.ok(entries.length>0);
 for(const [index,entry] of entries.entries()){
  const headlines=[...entry[1].matchAll(/<strong class="change-headline">([^<]+)<\/strong>/g)];
  assert.equal(headlines.length,1,`Entry ${index+1} needs one headline`);
  assert.ok(headlines[0][1].trim().length>0&&headlines[0][1].length<=90,`Entry ${index+1} headline must be concise`);
 }
});
