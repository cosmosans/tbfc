import test from 'node:test';
import assert from 'node:assert/strict';
import {beginMatch,definitions,emptyState,readState,storageKey} from '../src/achievements/engine.ts';
import {contextForRules} from '../src/achievements/eligibility.ts';
import {classicRules} from '../src/matchRules.ts';
import {masteryRequirements} from '../src/achievements/mastery.ts';
import {snowMasteryStadiums} from '../src/achievements/expansion.ts';
import {supportsMode} from '../src/arenaCapabilities.ts';
const storage=()=>{const data=new Map();return {getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)}};
const context=(mode='classic',extra={})=>contextForRules(classicRules(),{mode,matchId:crypto.randomUUID(),...extra});
const result=(extra={})=>({score:[5,0],clubs:['Turf Burners FC','Rival'],stars:[3,3],starters:[['José','Daniel','Chris'],['Opponent']],weather:'Sun',time:'Day',teamSize:7,targetScore:5,yellow:[0,0],fouls:[0,0],woodwork:[0,0],possession:[50,50],eliminations:[0,0],...extra});
const goal=(extra={})=>({id:crypto.randomUUID(),team:0,playerTeam:0,player:'José',ownGoal:false,kind:'open',minute:5,points:1,...extra});
const unlocked=(m,r=result(),s=storage())=>m.finish(s,r).unlocked;
test('Approved expansion rows, stable missing IDs, alias and renamed stadiums',()=>{
 assert.equal(definitions.filter(d=>d.id.startsWith('EXP-')).length,77);
 assert.equal(new Set(definitions.map(d=>d.id)).size,definitions.length);
 assert.equal(definitions.find(d=>d.id==='EXP-089').live,false);
 assert.equal(definitions.find(d=>d.id==='EXP-088'),undefined);
 assert.equal(definitions.find(d=>d.id==='EXP-ENERGIZER-BUNNY'),undefined);
 for(const [id,name] of Object.entries({eastside:'Parkside Player',school:'Friday Night Lights',mill:'King of the Mill',westend:'Station Soccer',southside:'Little League',topdeck:'High Riser',gulch:'Gulch Greatness'}))assert.equal(definitions.find(d=>d.id==='ACH-041-'+id).name,name);
 for(const d of definitions)if(d.status!=='Approved')assert.equal(d.live,false);
});
test('Signature tackles require the named player and no personal fouls in the entire match',()=>{
 for(const [name,id] of [['Jan','EXP-JAN-MOONEY']]) {
  const m=beginMatch(context());for(let i=0;i<5;i++)m.action('t'+i,0,name,'tackles');m.action('t0',0,name,'tackles');
  assert.ok(unlocked(m).includes(id));
  const bad=beginMatch(context());for(let i=0;i<5;i++)bad.action('t'+i,0,name,'tackles');bad.action('f',0,name,'fouls');assert.ok(!unlocked(bad).includes(id));
 }
});
test('Opposition performances and same-name rival players cannot earn TBFC signatures',()=>{
 const m=beginMatch(context());for(let i=0;i<10;i++)m.action('s'+i,1,'Sean','saves');assert.ok(!unlocked(m).includes('EXP-011'));
 const other=beginMatch(context());for(let i=0;i<10;i++)other.action('s'+i,0,'Sean','saves');assert.ok(!unlocked(other,result({clubs:['Other','Rival']})).includes('EXP-011'));
});
test('Save streak resets when conceding, including own goals; completed three-save runs remain earned',()=>{
 const m=beginMatch(context());m.action('s1',0,'Sean','saves');m.action('s2',0,'Sean','saves');m.goal(goal({team:1,ownGoal:true}));m.action('s3',0,'Sean','saves');assert.ok(!unlocked(m).includes('EXP-018'));
 const good=beginMatch(context());for(let i=0;i<3;i++)good.action('s'+i,0,'Sean','saves');good.goal(goal({team:1,playerTeam:1}));assert.ok(unlocked(good).includes('EXP-018'));
});
test('Competitive expansion win conditions use exact score and goal attribution',()=>{
 const m=beginMatch(context());for(const player of ['A','B','C','D','E'])m.goal(goal({player}));assert.ok(unlocked(m).includes('EXP-033'));
 const cinema=beginMatch(context());assert.ok(unlocked(cinema,result({score:[4,3]})).includes('EXP-038'));
 const rocket=beginMatch(context());rocket.goal(goal({player:'Bjorn',outsideBox:true}));assert.ok(unlocked(rocket).includes('EXP-ROCKET-MAN'));
});
test('At the Death uses the decisive goal and final five in-game minutes',()=>{
 const m=beginMatch(context());m.goal(goal({minute:5}));m.goal(goal({minute:46}));assert.ok(!unlocked(m,result({score:[2,0]})).includes('EXP-015'));
 const yes=beginMatch(context());yes.goal(goal({minute:46}));assert.ok(unlocked(yes,result({score:[1,0]})).includes('EXP-015'));
});
test('Street team scoring requires every starter, the right size, and no own-goal substitutions',()=>{
 const m=beginMatch(context('street'));for(const player of ['José','Daniel','Chris'])m.goal(goal({player}));assert.ok(unlocked(m,result({teamSize:3})).includes('EXP-043'));
 const missing=beginMatch(context('street'));for(const player of ['José','Daniel'])missing.goal(goal({player}));missing.goal(goal({player:'Chris',ownGoal:true,playerTeam:1}));assert.ok(!unlocked(missing,result({teamSize:3})).includes('EXP-043'));
});
test('Snow stadium collection uses the frozen outdoor arena list and idempotent match commits',()=>{
 assert.deepEqual(snowMasteryStadiums,[...Object.keys({school:1,westend:1,southside:1,eastside:1,topdeck:1})]);
 for(const s of snowMasteryStadiums)assert.equal(supportsMode(s,'snowpocalypse'),true);
 const save=storage();for(const stadium of snowMasteryStadiums){const m=beginMatch(context('snowpocalypse',{stadium}));unlocked(m,result(),save);unlocked(m,result(),save);}
 assert.ok(readState(save).unlocked['EXP-052']);assert.equal(readState(save).counters['exp:snow-win:school'],1);
});
test('Sliding accumulates only eligible completed Snowpocalypse attempts',()=>{
 const s=storage();for(let i=0;i<2;i++){const m=beginMatch(context('snowpocalypse'));m.slide(0,50);m.slide(1,1000);m.slide(0,NaN);unlocked(m,result(),s);}assert.ok(readState(s).unlocked['EXP-053']);
 const abandoned=beginMatch(context('snowpocalypse'));abandoned.slide(0,100);abandoned.abandon();assert.equal(unlocked(abandoned).length,0);
});
test('Long Range counts physical doubled goals, not score points',()=>{
 const m=beginMatch(context('longRange'));for(let i=0;i<3;i++)m.goal(goal({points:2,curved:true}));const ids=unlocked(m);assert.ok(ids.includes('EXP-059'));assert.ok(ids.includes('EXP-061'));assert.ok(!ids.includes('EXP-057'));
});
test('First to Five comeback, 4–4 finish, and one-player sweep require five-goal target',()=>{
 const m=beginMatch(context('firstToFive'));for(let i=0;i<3;i++)m.goal(goal({team:1,playerTeam:1}));for(let i=0;i<5;i++)m.goal(goal());const ids=unlocked(m,result({score:[5,3]}));assert.ok(ids.includes('EXP-070'));assert.ok(ids.includes('EXP-071'));
 const other=beginMatch(context('firstToFive'));for(let i=0;i<5;i++)other.goal(goal());assert.ok(!unlocked(other,result({targetScore:10})).includes('EXP-071'));
 const sudden=beginMatch(context('firstToFive'));assert.ok(unlocked(sudden,result({score:[5,4]})).includes('EXP-067'));
});
test('Survival clean sheet covers the whole match and failure reward is excluded from mastery',()=>{
 const m=beginMatch(context('survival'));assert.ok(!unlocked(m,result({score:[5,1],eliminations:[4,0]})).includes('EXP-083'));
 const loss=beginMatch(context('survival'));assert.ok(unlocked(loss,result({score:[0,5],eliminations:[0,4]})).includes('EXP-086'));
 assert.ok(!masteryRequirements['EXP-122'].includes('EXP-086'));
});
test('Air Balls volleys exclude half-volleys and airborne BURN excludes penalties',()=>{
 const m=beginMatch(context('airBalls'));for(let i=0;i<3;i++)m.goal(goal({finish:'HALF-VOLLEY'}));m.goal(goal({finish:'PENALTY',burn:true}));const ids=unlocked(m);assert.ok(!ids.includes('EXP-090'));assert.ok(!ids.includes('EXP-094'));
 const good=beginMatch(context('airBalls'));for(let i=0;i<3;i++)good.goal(goal({finish:'VOLLEY',burn:true}));good.goal(goal({finish:'HEADER',header:true}));const awards=unlocked(good);for(const id of ['EXP-090','EXP-091','EXP-094'])assert.ok(awards.includes(id));
});
test('Shootout completion, true saves and sudden-death must-score use authoritative rules',()=>{
 const kicks=[{side:0,outcome:'Goal'},{side:1,outcome:'Save'},{side:0,outcome:'Goal'},{side:1,outcome:'Save'}];
 const m=beginMatch(context('penaltyShootout'));const ids=unlocked(m,result({shootout:{kicks,first:0,limit:3}}));assert.ok(ids.includes('EXP-097'));assert.ok(ids.includes('EXP-104'));assert.ok(!ids.includes('EXP-099'));
 const unfinished=beginMatch(context('penaltyShootout'));assert.ok(!unlocked(unfinished,result({shootout:{kicks:kicks.slice(0,2),first:0,limit:3}})).includes('EXP-097'));
 const sudden=[...Array.from({length:6},(_,i)=>({side:i%2,outcome:'Goal'})),{side:0,outcome:'Goal'},{side:1,outcome:'Goal'},{side:0,outcome:'Wide'},{side:1,outcome:'Goal'}];
 const away=beginMatch(context('penaltyShootout',{humanTeams:[1],aiTeams:[0]}));assert.ok(unlocked(away,result({shootout:{kicks:sudden,first:0,limit:3}})).includes('EXP-105'));
});
test('Mastery is frozen, contains approved staged prerequisites, and cascades only when complete',()=>{
 assert.deepEqual(masteryRequirements['EXP-116'],['EXP-035','EXP-038']);
 for(const required of Object.values(masteryRequirements).flat()){assert.equal(definitions.find(d=>d.id===required)?.status,'Approved');assert.notEqual(required,'EXP-089');}
 const s=storage(),state=emptyState();state.unlocked['EXP-038']='2026-12-01';s.setItem(storageKey,JSON.stringify(state));unlocked(beginMatch(context()),result(),s);assert.equal(readState(s).unlocked['EXP-116'],undefined);
 const complete=emptyState();for(const ids of Object.values(masteryRequirements))for(const id of ids)if(!Object.hasOwn(masteryRequirements,id))complete.unlocked[id]='2026-12-01';s.setItem(storageKey,JSON.stringify(complete));unlocked(beginMatch(context()),result(),s);assert.ok(readState(s).unlocked['EXP-126']);
});
test('Custom, replay, debug, abandoned, and PvP matches never grant expansion performance',()=>{
 for(const extra of [{mode:'houseRules'},{mode:'mysteryMatch'},{replay:true},{debug:true},{simulated:true},{attract:true},{humanTeams:[0,1],aiTeams:[]}]){const m=beginMatch(context('snowpocalypse',extra));m.slide(0,1000);assert.ok(!unlocked(m).some(id=>id.startsWith('EXP-')));}
});
test('Tactical Genius uses an actual formation change and a 60-second active-play window',()=>{
 for(const [seconds,expected] of [[59,true],[60,true],[60.01,false]]){
  const m=beginMatch(context());m.formationChanged(0);m.advanceActiveTime(seconds);m.goal(goal({team:1,playerTeam:1}));assert.equal(unlocked(m).includes('EXP-141'),expected);
 }
 const unchanged=beginMatch(context());unchanged.advanceActiveTime(10);unchanged.goal(goal({team:1,playerTeam:1}));assert.ok(!unlocked(unchanged).includes('EXP-141'));
});

test('stale mastery definitions cannot crash a match or grant awards from retired saved unlocks',()=>{
 const previous=masteryRequirements['EXP-116'];
 try {
  masteryRequirements['removed-mastery']=['EXP-038'];
  masteryRequirements['EXP-116']=['removed-requirement'];
  const s=storage(),state=emptyState();state.unlocked['removed-requirement']='2026-12-01';
  s.setItem(storageKey,JSON.stringify(state));
  assert.ok(!unlocked(beginMatch(context()),result(),s).includes('EXP-116'));
 } finally {
  delete masteryRequirements['removed-mastery'];
  masteryRequirements['EXP-116']=previous;
 }
});

test('Derby Destroyer unlocks immediately for Pam headers across eligible modes, once only',()=>{
 assert.equal(definitions.find(d=>d.id==='EXP-014').live,true);
 for(const mode of ['classic','airBalls','snowpocalypse']) {
  const s=storage(),m=beginMatch(context(mode));
  m.goal(goal({player:'Pam',header:true,finish:'HEADER'}));
  assert.ok(m.checkLive(s,result({score:[1,2]})).unlocked.includes('EXP-014'));
  m.goal(goal({player:'Pam',header:true}));
  assert.ok(!m.checkLive(s,result()).unlocked.includes('EXP-014'));
  assert.ok(!m.finish(s,result()).unlocked.includes('EXP-014'));
  assert.ok(readState(s).unlocked['EXP-014']);
 }
});
test('Derby Destroyer rejects other finishes, players, own goals, opponents and ineligible matches',()=>{
 for(const change of [{player:'Chris',header:true},{player:'Pam',header:false,finish:'VOLLEY'},{player:'Pam',header:true,ownGoal:true},{player:'Pam',header:true,team:1,playerTeam:1}]) {
  const m=beginMatch(context());m.goal(goal(change));assert.ok(!unlocked(m).includes('EXP-014'));
 }
 for(const extra of [{debug:true},{replay:true},{simulated:true}]) {
  const m=beginMatch(context('classic',extra));m.goal(goal({player:'Pam',header:true}));assert.ok(!unlocked(m).includes('EXP-014'));
 }
 const other=beginMatch(context());other.goal(goal({player:'Pam',header:true}));assert.ok(!unlocked(other,result({clubs:['Other','Rival']})).includes('EXP-014'));
});

 test('Runway Closed counts only human tackles, resets on fouls and unlocks live',()=>{
 const m=beginMatch(context()),s=storage();
 for(let i=0;i<8;i++)m.action('ai'+i,0,'Chris','tackles');
 assert.ok(!m.checkLive(s,result()).unlocked.includes('EXP-002'));
 for(let i=0;i<4;i++)m.action('h'+i,0,'Chris','tackles',true);
 m.action('f',0,'Chris','fouls');
 for(let i=0;i<4;i++)m.action('r'+i,0,'Chris','tackles',true);
 assert.ok(!m.checkLive(s,result()).unlocked.includes('EXP-002'));
 m.action('fifth',0,'Chris','tackles',true);
 assert.ok(m.checkLive(s,result()).unlocked.includes('EXP-002'));
 });
 test('Runway Closed permits Kick Off and Career control modes but excludes mystery and AI',()=>{
 for(const mode of ['classic','street','houseRules','airBalls','firstToFive'])for(const seasonSaveId of [undefined,'career']){
 const m=beginMatch(context(mode,{seasonSaveId}));for(let i=0;i<5;i++)m.action('t'+i,0,'Chris','tackles',true);assert.ok(unlocked(m).includes('EXP-002'));
 }
 for(const extra of [{mode:'mysteryMatch'},{debug:true},{replay:true},{humanTeams:[1],aiTeams:[0]}]){const m=beginMatch(context('classic',extra));for(let i=0;i<5;i++)m.action('t'+i,0,'Chris','tackles',true);assert.ok(!unlocked(m).includes('EXP-002'));}
 });

 test('Minnesota Menace counts only Meghan snow sliding, never tackles or other players',()=>{
 const save=storage();
 const dry=beginMatch(context());for(let i=0;i<5;i++)dry.action('meghan'+i,0,'Meghan','tackles');dry.slide(0,1000,'Meghan');
 assert.ok(!unlocked(dry,result(),save).includes('EXP-003'));
 const snow=beginMatch(context('snowpocalypse'));snow.slide(0,1000,'Chris');snow.slide(1,1000,'Meghan');snow.slide(0,99,'Meghan');
 assert.ok(!snow.checkLive(save,result()).unlocked.includes('EXP-003'));
 snow.slide(0,1,'Meghan');assert.ok(snow.checkLive(save,result()).unlocked.includes('EXP-003'));
 assert.equal(readState(save).counters['exp:meghan-snow-slide-metres'],100);
 snow.checkLive(save,result(),true);assert.equal(readState(save).counters['exp:meghan-snow-slide-metres'],100);
 });
