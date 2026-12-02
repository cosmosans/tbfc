import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

// Exercise the real renderer without loading browser audio or image assets.
const definitions = [{id:'mastery',name:'Mastery',condition:'Complete the set',category:'Mode Mastery',live:true},
  {id:'present',name:'Renamed & ready',condition:'Win',category:'Goals & Wins',live:true}];
const masteryRequirements = {mastery:['present','removed']};
const emptyState = () => ({counters:{},unlocked:{}});
const exports = {};
const imports = {
  './engine.ts':{definitions,emptyState,readState:emptyState},
  './mastery.ts':{masteryRequirements},
  './progress.ts':{challengeProgress:()=>null},
  './badges.ts':{challengeBadges:{}},
};
const source=readFileSync(new URL('../src/achievements/ui.ts',import.meta.url),'utf8');
const location = {hostname:'example.com'};
vm.runInNewContext(ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,
  {exports,location,localStorage:{},require:(id)=>imports[id]??{}});

test('mastery cards tolerate a removed requirement and display current renamed titles',()=>{
  const markup=exports.challengeCardsMarkup([definitions[0]]);
  assert.match(markup,/Renamed &amp; ready/);
  assert.match(markup,/Unavailable challenge \(removed\)/);
  assert.match(markup,/Requirements 0 \/ 2/);
});
test('hidden mastery cards do not leak missing requirement labels',()=>{
  const markup=exports.challengeCardsMarkup([{...definitions[0],hidden:true}]);
  assert.match(markup,/Secret challenge/);
  assert.doesNotMatch(markup,/Unavailable challenge|Renamed/);
});

test('category dropdown is local-only and reflects escaped catalog categories',()=>{
  for (const hostname of ['localhost','127.0.0.1','[::1]']) {
    location.hostname=hostname;
    const markup=exports.achievementsMarkup();
    assert.match(markup,/data-challenge-category-filter/);
    assert.match(markup,/<option value="">All categories<\/option>/);
    assert.match(markup,/<option value="Goals &amp; Wins">Goals &amp; Wins<\/option>/);
    assert.match(markup,/data-challenge-category="Mode Mastery"/);
  }
  for (const hostname of ['example.com','localhost.example.com']) {
    location.hostname=hostname;
    assert.doesNotMatch(exports.achievementsMarkup(),/data-challenge-category-filter/);
  }
});
