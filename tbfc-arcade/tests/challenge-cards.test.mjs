import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

// Exercise the real renderer without loading browser audio or image assets.
const definitions = [{id:'mastery',name:'Mastery',condition:'Complete the set',category:'Mode Mastery',live:true,developmentStatus:'Testing'},
  {id:'pending',name:'Pending work',condition:'Win',category:'Mode Mastery',live:true,developmentStatus:'Needs Implementation'},
  {id:'present',name:'Renamed & ready',condition:'Win',category:'Goals & Wins',live:true,developmentStatus:'Verified'},
  {id:'secret',name:'Hidden name',condition:'Hidden condition',category:'Secrets',live:true,hidden:true,developmentStatus:'Verified'}];
const masteryRequirements = {mastery:['present','removed']};
const emptyState = () => ({counters:{},unlocked:{}});
const exports = {};
const imports = {
  './engine.ts':{definitions,emptyState,readState:emptyState},
  './mastery.ts':{masteryRequirements},
  './progress.ts':{challengeProgress:()=>null},
  './badges.ts':{challengeBadges:{secret:'secret.png'}},
};
const source=readFileSync(new URL('../src/achievements/ui.ts',import.meta.url),'utf8');
const location = {hostname:'example.com'};
const settings = new Map();
vm.runInNewContext(ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,
  {exports,location,localStorage:{getItem:key=>settings.get(key)??null,setItem:(key,value)=>settings.set(key,value)},require:(id)=>imports[id]??{}});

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
test('developer mode off includes testing and verified challenges with secret art',()=>{
  location.hostname='localhost';
  settings.set(exports.developerModeKey,'off');
  const markup=exports.achievementsMarkup();
  assert.doesNotMatch(markup,/data-challenge-category-filter|data-challenge-status-filter|Status:/s);
  assert.doesNotMatch(markup,/Pending work|In development/);
  assert.match(markup,/data-challenge-id="mastery"/);
  assert.match(markup,/0 \/ 3 Unlocked/);
  assert.match(markup,/Renamed &amp; ready/);
  assert.match(markup,/secret.png/);
  assert.match(markup,/Secret challenge/);
  assert.doesNotMatch(markup,/Hidden name|Hidden condition/);
  settings.delete(exports.developerModeKey);
  assert.match(exports.achievementsMarkup(),/data-challenge-status-filter/);
});
test('locally verified challenge appears in the public preview and can be unchecked',()=>{
  location.hostname='localhost';
  settings.delete(exports.developerModeKey);
  assert.match(exports.achievementsMarkup(),/data-challenge-verify/);
  assert.equal(exports.setChallengeVerified('mastery',true),true);
  assert.match(exports.achievementsMarkup(),/data-challenge-id="mastery"[^>]*data-challenge-status="Verified"/);
  settings.set(exports.developerModeKey,'off');
  assert.match(exports.achievementsMarkup(),/data-challenge-id="mastery"/);
  assert.equal(exports.setChallengeVerified('mastery',false),true);
  assert.match(exports.achievementsMarkup(),/data-challenge-id="mastery"/);
  assert.equal(exports.challengeStatus(definitions[0]),'Testing');
  settings.delete(exports.developerModeKey);
});
