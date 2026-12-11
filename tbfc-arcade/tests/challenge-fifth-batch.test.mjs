import test from 'node:test';
import assert from 'node:assert/strict';
import {beginMatch,definitions,readState} from '../src/achievements/engine.ts';
import {contextForRules} from '../src/achievements/eligibility.ts';
import {classicRules} from '../src/matchRules.ts';
import {challengeProgress} from '../src/achievements/progress.ts';
import {rivalClubNames} from '../src/playableClubNames.ts';
const storage=()=>{const d=new Map();return {getItem:k=>d.get(k)??null,setItem:(k,v)=>d.set(k,v)}};
const context=(extra={})=>contextForRules(classicRules(),{matchId:'fifth',...extra});
const result=(extra={})=>({score:[2,0],clubs:['Turf Burners FC','Rival'],stars:[3,3],starters:[['Chris','Meghan'],['Rival']],weather:'Sun',time:'Day',teamSize:7,targetScore:0,yellow:[0,0],fouls:[0,0],woodwork:[0,0],possession:[50,50],eliminations:[0,0],...extra});
const goal=(extra={})=>({id:'g',team:0,playerTeam:0,player:'Chris',ownGoal:false,kind:'open',minute:5,points:1,...extra});
test('all six are earnable and HEAVY METAL says woodwork',()=>{
 for(const id of ['ACH-034','ACH-038','ACH-042','ACH-063','ACH-114','EXP-046']){
  const d=definitions.find(d=>d.id===id);assert.equal(d.live,true);assert.equal(d.developmentStatus,'Testing');
 }
 assert.match(definitions.find(d=>d.id==='ACH-042').condition,/woodwork/);
});
test('HEAVY METAL needs three unique woodwork contacts for one side in one match',()=>{
 const s=storage(),m=beginMatch(context());m.woodworkHit('post',0);m.woodworkHit('bar',0);m.woodworkHit('bar',0);m.woodworkHit('rival',1);
 assert.equal(m.checkLive(s,result()).unlocked.includes('ACH-042'),false);
 m.woodworkHit('post2',0);assert.ok(m.checkLive(s,result()).unlocked.includes('ACH-042'));
 assert.equal(m.finish(s,result()).unlocked.includes('ACH-042'),false);
 const fresh=beginMatch(context({matchId:'next'}));fresh.woodworkHit('one',0);assert.equal(fresh.finish(storage(),result()).unlocked.includes('ACH-042'),false);
});
test('RETURN TICKET starts from the kickoff after conceding, with no time or pass-count requirement',()=>{
 for(const team of [0,1]){
  const m=beginMatch(context({humanTeams:[team],aiTeams:[1-team]}));m.goal(goal({id:'conceded',team:1-team,playerTeam:1-team}));
  m.restart(team);m.possession(team,'Chris');m.advanceActiveTime(100);m.possession(team,'Meghan');
  m.goal(goal({team,playerTeam:team,player:'Meghan'}));
  assert.ok(m.checkLive(storage(),result()).unlocked.includes('ACH-038'));
 }
});
test('RETURN TICKET cannot use an initial kickoff, another restart, a turnover or an own goal',()=>{
 for(const broken of ['initial','restart','turnover','own']){
  const m=beginMatch(context());if(broken!=='initial')m.goal(goal({id:'conceded',team:1,playerTeam:1}));
  m.restart(0);m.possession(0,'Chris');
  if(broken==='restart')m.restart();
  if(broken==='turnover'){m.possession(1,'Rival');m.possession(0,'Chris');}
  m.goal(goal({ownGoal:broken==='own',playerTeam:broken==='own'?1:0}));
  assert.equal(m.finish(storage(),result()).unlocked.includes('ACH-038'),false);
 }
});
test('NO ROOM TO BREATHE uses inclusive five active seconds since turnover; passes do not refresh it',()=>{
 for(const seconds of [0,5,5.001]){
  const m=beginMatch(context({mode:'street'}));m.possession(1,'Rival');m.possession(0,'Chris');m.advanceActiveTime(seconds);m.possession(0,'Meghan');m.goal(goal({player:'Meghan'}));
  assert.equal(m.checkLive(storage(),result()).unlocked.includes('EXP-046'),seconds<=5);
 }
});
test('NO ROOM TO BREATHE excludes initial possession and dead balls; a second turnover starts a new clock',()=>{
 for(const dead of [false,true]){
  const m=beginMatch(context({mode:'street'}));if(dead){m.possession(1,'Rival');m.possession(0,'Chris');m.restart();}
  m.possession(0,'Chris');m.goal(goal());assert.equal(m.finish(storage(),result()).unlocked.includes('EXP-046'),false);
 }
 const m=beginMatch(context({mode:'street'}));m.possession(1,'Rival');m.possession(0,'Chris');m.advanceActiveTime(6);m.possession(1,'Rival');m.possession(0,'Chris');m.advanceActiveTime(2);m.goal(goal());
 assert.ok(m.checkLive(storage(),result()).unlocked.includes('EXP-046'));
});
test('PARK THE BUS requires a full scoreless second half that starts and ends one goal ahead',()=>{
 const s=storage(),m=beginMatch(context());m.beginHalf(2,[2,1]);
 assert.equal(m.checkLive(s,result({score:[2,1]}),true).unlocked.includes('ACH-063'),false);
 m.endHalf(2,[2,1]);assert.ok(m.checkLive(s,result({score:[2,1]})).unlocked.includes('ACH-063'));
 assert.equal(m.finish(s,result()).unlocked.includes('ACH-063'),false);
 for(const start of [[0,0],[2,0]]){
  const m=beginMatch(context());m.beginHalf(2,start);m.endHalf(2,[2,1]);assert.equal(m.finish(storage(),result()).unlocked.includes('ACH-063'),false);
 }
});
test('PARK THE BUS cannot survive any second-half goal or a restarted half check',()=>{
 for(const team of [0,1]){
  const m=beginMatch(context());m.beginHalf(2,[1,0]);m.goal(goal({team,playerTeam:team}));m.beginHalf(2,[1,0]);m.endHalf(2,[1,0]);
  assert.equal(m.finish(storage(),result()).unlocked.includes('ACH-063'),false);
 }
 const m=beginMatch(context());m.endHalf(2,[1,0]);assert.equal(m.finish(storage(),result()).unlocked.includes('ACH-063'),false);
});
test('RIGHT ON SCHEDULE requires an attacking goal during a passing train at West End',()=>{
 for(const stadium of ['westend','school'])for(const trainPassing of [true,false])for(const ownGoal of [true,false]){
  const m=beginMatch(context({stadium}));m.goal(goal({trainPassing,ownGoal}));
  assert.equal(m.checkLive(storage(),result()).unlocked.includes('ACH-034'),stadium==='westend'&&trainPassing&&!ownGoal);
 }
});
test('KNOW YOUR ENEMY collects all 17 rivals only as TBFC at full time, once per fixture',()=>{
 assert.equal(rivalClubNames.length,17);const s=storage();
 for(const [i,rival] of rivalClubNames.entries()){
  const m=beginMatch(context({matchId:'rival-'+i})),r=result({clubs:['Turf Burners FC',rival]});
  assert.equal(m.checkLive(s,r,true).unlocked.includes('ACH-114'),false);
  assert.equal(m.finish(s,r).unlocked.includes('ACH-114'),i===16);
  beginMatch(context({matchId:'rival-'+i})).finish(s,r);assert.equal(readState(s).counters['rival-beaten:'+rival],1);
  assert.equal(challengeProgress('ACH-114',readState(s)).current,i+1);
 }
});
test('rival collection excludes draws and other clubs; an away TBFC shootout win counts',()=>{
 for(const extra of [{score:[1,1]},{clubs:['Orange Slices','Fleet Feet FC']}]){
  const s=storage();beginMatch(context()).finish(s,result({clubs:['Turf Burners FC','Fleet Feet FC'],...extra}));assert.equal(challengeProgress('ACH-114',readState(s)).current,0);
 }
 const s=storage(),m=beginMatch(context({humanTeams:[1],aiTeams:[0]}));
 const shootout={first:0,limit:5,kicks:Array.from({length:6},(_,i)=>({side:i%2,outcome:i%2?'Goal':'Save'}))};
 m.finish(s,result({score:[1,1],clubs:['Fleet Feet FC','Turf Burners FC'],shootout}));assert.equal(challengeProgress('ACH-114',readState(s)).current,1);
});
test('new event challenges preserve debug and replay exclusions',()=>{
 for(const extra of [{debug:true},{replay:true},{simulated:true}]){
  const m=beginMatch(context({stadium:'westend',...extra}));for(let i=0;i<3;i++)m.woodworkHit('w'+i,0);
  m.beginHalf(2,[1,0]);m.endHalf(2,[1,0]);m.goal(goal({id:'conceded',team:1,playerTeam:1}));m.restart(0);m.goal(goal({trainPassing:true}));
  const got=m.finish(storage(),result()).unlocked;
  for(const id of ['ACH-034','ACH-038','ACH-042','ACH-063'])assert.equal(got.includes(id),false);
 }
});

test('train challenge signal follows scheduled visibility and excludes intro previews',async()=>{
 const {readFileSync}=await import('node:fs');
 const source=readFileSync(new URL('../src/westEndTrain.ts',import.meta.url),'utf8');
 const {transform}=await import('esbuild');
 const js=(await transform(source.replace(/^import .*$/gm,'').replace('export async function','async function'),{loader:'ts',target:'es2022'})).code;
 class Group {position={lerpVectors(){}};rotation={y:0};visible=true;add(){} attach(){}}
 class PointLight {position={set(){}}}
 class Vector3 {}
 const ground={getObjectByName(){return {getWorldPosition(){return new Vector3()}}}};
 const make=new Function('Group','PointLight','Vector3','audio','trainUrl',js+';return westEndTrain;');
 const update=await make(Group,PointLight,Vector3,{},'')({add(){}},ground,false);
 assert.equal(update.isPassing(),false);update.intro(.5);assert.equal(update.isPassing(),false);
 update(.1,1,300,false);assert.equal(update.isPassing(),true);
 update(20,1,320,false);assert.equal(update.isPassing(),false);
 update(.1,2,0,false);assert.equal(update.isPassing(),false);
});
