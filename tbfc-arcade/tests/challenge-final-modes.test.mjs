import test from 'node:test';
import assert from 'node:assert/strict';
import {beginMatch,definitions,emptyState,storageKey,readState} from '../src/achievements/engine.ts';
import {contextForRules} from '../src/achievements/eligibility.ts';
import {classicRules,beatTheClockRules} from '../src/matchRules.ts';
import {masteryRequirements} from '../src/achievements/mastery.ts';
const storage=()=>{const d=new Map();return {getItem:k=>d.get(k)??null,setItem:(k,v)=>d.set(k,v)}};
const context=(mode='classic',extra={})=>contextForRules(mode==='classic'?classicRules():beatTheClockRules(),{matchId:'final-modes',...extra});
const result=(extra={})=>({score:[1,0],clubs:['Any Club','Another Club'],stars:[3,3],starters:[[],[]],weather:'Sun',time:'Day',teamSize:7,targetScore:0,yellow:[0,0],fouls:[0,0],woodwork:[0,0],possession:[50,50],eliminations:[0,0],...extra});
const goal=(extra={})=>({id:'g',team:0,playerTeam:0,player:'Scorer',assist:'Teammate',ownGoal:false,kind:'open',minute:5,points:1,...extra});
test('last two mode challenges are live and Testing',()=>{
 for(const id of ['EXP-035','EXP-107']){
  const d=definitions.find(d=>d.id===id);assert.equal(d.live,true);assert.equal(d.developmentStatus,'Testing');
 }
});
test('BEAUTIFUL GAME awards at full time for either side and ignores opponents goal style',()=>{
 for(const team of [0,1]){
  const m=beginMatch(context('classic',{humanTeams:[team],aiTeams:[1-team]})),s=storage();
  m.goal(goal({team,playerTeam:team}));m.goal(goal({id:'g2',team,playerTeam:team}));
  m.goal(goal({id:'opponent',team:1-team,playerTeam:1-team,kind:'penalty',assist:undefined}));
  const r=result({score:team?[1,2]:[2,1]});
  assert.equal(m.checkLive(s,r).unlocked.includes('EXP-035'),false);
  assert.ok(m.finish(s,r).unlocked.includes('EXP-035'));
  assert.equal(m.finish(s,r).unlocked.includes('EXP-035'),false);
 }
});
test('BEAUTIFUL GAME rejects any unassisted, set-piece, own, self-assisted, or unknown goal',()=>{
 for(const bad of [{assist:undefined},{assist:' '},{assist:'Scorer'},{kind:'penalty'},{kind:'freeKick'},{kind:'unknown'},{ownGoal:true,playerTeam:1}]){
  const m=beginMatch(context());m.goal(goal());m.goal(goal({id:'bad',...bad}));
  assert.equal(m.finish(storage(),result({score:[2,0]})).unlocked.includes('EXP-035'),false);
 }
});
test('BEAUTIFUL GAME needs complete goal evidence and a Classic win',()=>{
 for(const score of [[0,0],[1,1],[1,2],[2,0]]){
  const m=beginMatch(context());m.goal(goal());
  assert.equal(m.finish(storage(),result({score})).unlocked.includes('EXP-035'),false);
 }
 const m=beginMatch(context('beatTheClock'));m.goal(goal());
 assert.equal(m.finish(storage(),result()).unlocked.includes('EXP-035'),false);
});
test('TIME TRAVELLER needs a completed Beat the Clock win on the human side',()=>{
 for(const team of [0,1])for(const outcome of ['win','draw','loss']){
  const m=beginMatch(context('beatTheClock',{humanTeams:[team],aiTeams:[1-team]})),s=storage();
  const score=outcome==='draw'?[1,1]:outcome==='win'?[2,1]:[1,2];if(team)score.reverse();
  m.goal(goal({team,playerTeam:team}));
  assert.equal(m.checkLive(s,result({score})).unlocked.includes('EXP-107'),false);
  assert.equal(m.finish(s,result({score})).unlocked.includes('EXP-107'),outcome==='win');
 }
 const m=beginMatch(context());assert.equal(m.finish(storage(),result()).unlocked.includes('EXP-107'),false);
});
test('ineligible and abandoned matches cannot award either challenge',()=>{
 for(const mode of ['classic','beatTheClock'])for(const extra of [{debug:true},{simulated:true},{replay:true},{modifiers:['turbo']},{humanTeams:[0,1],aiTeams:[]}]){
  const m=beginMatch(context(mode,extra));m.goal(goal());
  assert.equal(m.finish(storage(),result()).unlocked.includes(mode==='classic'?'EXP-035':'EXP-107'),false);
 }
 for(const mode of ['classic','beatTheClock']){
  const m=beginMatch(context(mode));m.goal(goal());m.abandon();
  assert.equal(m.finish(storage(),result()).unlocked.includes(mode==='classic'?'EXP-035':'EXP-107'),false);
 }
});
test('final requirements unlock mode Mastery and overall Mastery in the same save',()=>{
 for(const [mode,id,mastery] of [['classic','EXP-035','EXP-116'],['beatTheClock','EXP-107','EXP-125']]){
  const s=storage(),state=emptyState();
  for(const ids of Object.values(masteryRequirements))for(const required of ids)
   if(required!==id && required!==mastery && required!=='EXP-126')state.unlocked[required]='2026-12-11';
  s.setItem(storageKey,JSON.stringify(state));
  const m=beginMatch(context(mode));m.goal(goal());
  const got=m.finish(s,result()).unlocked;
  assert.ok(got.includes(id));assert.ok(got.includes(mastery));assert.ok(got.includes('EXP-126'));
  assert.ok(readState(s).unlocked[id]);
 }
});
