import test from 'node:test';
import assert from 'node:assert/strict';
import {beginMatch,readState,storageKey,definitions} from '../src/achievements/engine.ts';
import {contextForRules,eligible,eligibilityIndicator,releaseModes,modifierImpact} from '../src/achievements/eligibility.ts';
import {classicRules} from '../src/matchRules.ts';
import {houseModifiers} from '../src/houseRules.ts';
import {mysteryModifiers} from '../src/mysteryMatch.ts';
const storage=()=>{const data=new Map();return {getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)}};
const context=(extra={})=>contextForRules(classicRules(),{matchId:'match-1',...extra});
const result=(extra={})=>({score:[3,0],clubs:['Turf Burners FC','Rival'],stars:[3,3],starters:[['José','Daniel'],['Opponent']],weather:'Sun',time:'Day',teamSize:7,targetScore:0,yellow:[0,0],fouls:[0,0],woodwork:[0,0],possession:[50,50],eliminations:[0,0],...extra});
const goal=(id,extra={})=>({id,team:0,playerTeam:0,player:'José',ownGoal:false,kind:'open',minute:5,points:1,...extra});
function hatTrick(extra={}) {const m=beginMatch(context(extra));for(let i=0;i<3;i++)m.goal(goal('g'+i));return m;}
test('José hat trick commits only at full time, for each standard length and control style',()=>{
 for(const halfMinutes of [2,3.5,5])for(const controlStyles of [['arcade'],['simulation']]){
  const s=storage(),m=hatTrick({halfMinutes,controlStyles});assert.equal(s.getItem(storageKey),null);
  assert.ok(m.finish(s,result()).unlocked.includes('ACH-024'));assert.equal(readState(s).counters.goals,3);
 }
});
test('House Rules Perma-BURN and Mystery Match never contribute competitive goals',()=>{
 for(const mode of ['houseRules','mysteryMatch']){const s=storage(),m=hatTrick({mode,modifiers:['inferno','shootOnSight']});
  assert.ok(!m.finish(s,result()).unlocked.includes('ACH-024'));assert.equal(readState(s).counters.goals,undefined);assert.equal(readState(s).counters[`mode:${mode}`],1);
 }
});
test('Human versus human cannot earn competitive achievements; co-op versus CPU can',()=>{
 const s=storage();assert.ok(!hatTrick({humanTeams:[0,1],aiTeams:[]}).finish(s,result()).unlocked.includes('ACH-024'));
 assert.ok(hatTrick({matchId:'coop',humanTeams:[0],aiTeams:[1],controlStyles:['arcade','simulation']}).finish(s,result()).unlocked.includes('ACH-024'));
});
test('Away human team earns its own goals, not opposition goals',()=>{
 const s=storage(),m=hatTrick({humanTeams:[1],aiTeams:[0]});m.goal(goal('away',{team:1,playerTeam:1,player:'Away player'}));m.finish(s,result());assert.equal(readState(s).counters.goals,1);assert.equal(readState(s).unlocked['ACH-024'],undefined);
});
test('Own goals do not increase attacking totals or hat tricks',()=>{
 const s=storage(),m=beginMatch(context());for(let i=0;i<3;i++)m.goal(goal('o'+i,{team:1,playerTeam:0,ownGoal:true}));m.finish(s,result({score:[0,3]}));assert.equal(readState(s).counters.goals,0);assert.ok(readState(s).unlocked['ACH-094']);assert.equal(readState(s).unlocked['ACH-024'],undefined);
});
test('Enabling then disabling a prohibited modifier cannot restore eligibility',()=>{
 const s=storage(),m=hatTrick();m.invalidate({gameplayModifier:'inferno'});m.context.modifiers=[];
 assert.deepEqual(m.finish(s,result()).unlocked,[]);assert.equal(readState(s).counters.goals,undefined);
});
test('Changing sides mid-match invalidates progress permanently',()=>{
 const s=storage(),m=hatTrick();m.invalidate({humanTeams:[0,1]});m.invalidate({humanTeams:[0]});assert.deepEqual(m.finish(s,result()).unlocked,[]);
});
test('Abandoned matches never commit',()=>{const s=storage(),m=hatTrick();m.abandon();m.finish(s,result());assert.equal(s.getItem(storageKey),null)});
test('Event IDs, finalization callbacks, and restored match IDs are idempotent',()=>{
 const s=storage(),m=hatTrick();m.goal(goal('g0'));m.finish(s,result());m.finish(s,result());hatTrick().finish(s,result());assert.equal(readState(s).counters.goals,3);assert.equal(readState(s).counters.matches,1);
});
test('Replay playback, simulation, debug, and attract mode cannot award progress',()=>{
 for(const flag of ['replay','simulated','debug','attract']){const s=storage();assert.deepEqual(hatTrick({[flag]:true}).finish(s,result()).unlocked,[]);assert.deepEqual(readState(s).counters,{});}
});
test('Unknown gameplay modifiers fail closed, while controls and cosmetics do not disqualify',()=>{
 assert.equal(eligible(context({modifiers:['future-modifier']}),{class:'competitive'}),false);
 const m=hatTrick({controlStyles:['simulation'],camera:'tactical',audio:false,reducedMotion:true});m.invalidate({});assert.ok(m.finish(storage(),result()).unlocked.includes('ACH-024'));
});
test('Registry covers every actual House Rules and Mystery Match modifier',()=>{
 for(const id of [...houseModifiers.map(m=>m[0]),...mysteryModifiers.map(m=>m.id)])assert.equal(modifierImpact[id],id==='normal'?'neutral':'gameplay',id);
});
test('Official Survival challenge is eligible',()=>{
 const m=beginMatch(context({mode:'survival'}));assert.ok(m.finish(storage(),result({eliminations:[4,0]})).unlocked.includes('ACH-074'));
});
test('Environmental discovery works in official modes, including human versus human',()=>{
 const m=beginMatch(context({mode:'inferno',stadium:'topdeck',humanTeams:[0,1],aiTeams:[]}));m.roof('roof-1',0);m.roof('roof-1',0);
 const unlocked=m.finish(storage(),result()).unlocked;assert.ok(unlocked.includes('ACH-030'));assert.ok(!unlocked.includes('ACH-031'));assert.ok(!unlocked.includes('ACH-024'));
});
test('House Party tracks exactly the frozen release list',()=>{
 const s=storage();for(const mode of releaseModes){beginMatch(context({mode,matchId:mode})).finish(s,result());}
 assert.ok(readState(s).unlocked['ACH-069']);assert.equal(Object.keys(readState(s).counters).filter(k=>k.startsWith('mode:')).length,12);
});
test('Duration and difficulty overrides use explicit presets; unlimited is excluded',()=>{
 assert.equal(eligible(context({halfMinutes:null}),{class:'competitive'}),false);
 assert.equal(eligible(context({difficulty:'d1'}),{class:'competitive'}),true);
 assert.equal(eligible(context({difficulty:'beginnerLeague'}),{class:'competitive',difficulties:['d1']}),false);
});
test('UI status derives from the evaluator for every official mode and opponent arrangement',()=>{
 for(const mode of releaseModes)for(const humanTeams of [[0],[0,1],[]]){
  const c=context({mode,humanTeams,aiTeams:[0,1].filter(t=>!humanTeams.includes(t))});assert.equal(eligibilityIndicator(c).state==='enabled',eligible(c,{class:'competitive'}));
 }
 assert.equal(eligibilityIndicator(context({mode:'houseRules'})).state,'disabled');assert.equal(eligibilityIndicator(context({mode:'survival'})).state,'limited');
});
test('Failed persistence preserves old state and permits a single retry',()=>{
 const s=storage(),m=hatTrick();const failed={...s,setItem(){throw Error('quota')}};
 assert.equal(m.finish(failed,result()).saved,false);assert.equal(s.getItem(storageKey),null);assert.equal(m.finish(s,result()).saved,true);assert.equal(readState(s).counters.goals,3);
});
test('Corrupt or unknown save versions are preserved',()=>{
 const s=storage();s.setItem(storageKey,'{"version":99}');assert.equal(hatTrick().finish(s,result()).saved,false);assert.equal(s.getItem(storageKey),'{"version":99}');
});
test('Seed IDs are unique, every approved row has a policy, unapproved ideas remain inactive',()=>{
 assert.equal(new Set(definitions.map(d=>d.id)).size,definitions.length);
 for(const d of definitions){assert.ok(d.policy.class);if(d.status!=='Approved')assert.equal(d.live,false);}
});
test('Team-wide lifetime milestones persist across players and matches',()=>{
 const s=storage();for(let n=0;n<2;n++){const m=beginMatch(context({matchId:'career'+n}));for(let i=0;i<50;i++)m.goal(goal(String(i),{player:n?'Daniel':'José'}));m.finish(s,result({score:[50,0]}));}assert.ok(readState(s).unlocked['ACH-004']);
});

test('Certified Baller unlocks at 300 team-wide goals, not 299',()=>{
 const s=storage();
 for(const [index,count] of [299,1].entries()){
  const m=beginMatch(context({matchId:'baller-'+index}));
  for(let i=0;i<count;i++)m.goal(goal(String(i),{player:index?'Daniel':'José'}));
  m.finish(s,result({score:[count,0]}));
  assert.equal(!!readState(s).unlocked['ACH-005'],index===1);
 }
});
