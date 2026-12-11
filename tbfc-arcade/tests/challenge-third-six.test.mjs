import test from 'node:test';
import assert from 'node:assert/strict';
import {beginMatch,definitions,emptyState,readState,storageKey} from '../src/achievements/engine.ts';
import {contextForRules} from '../src/achievements/eligibility.ts';
import {classicRules} from '../src/matchRules.ts';
import {originalSeasonChallenges} from '../src/achievements/careerSeasons.ts';
import {syncCareerChallenges} from '../src/achievements/career.ts';
import {challengeProgress} from '../src/achievements/progress.ts';
const storage=()=>{const data=new Map();return {getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)}};
const context=(extra={})=>contextForRules(classicRules(),{matchId:'third-six',...extra});
const result=(extra={})=>({score:[2,0],clubs:['Turf Burners FC','Rival'],stars:[3,3],starters:[['Pam','Daniel'],['Opponent']],weather:'Sun',time:'Day',teamSize:7,targetScore:0,yellow:[0,0],fouls:[0,0],woodwork:[0,0],possession:[50,50],eliminations:[0,0],...extra});
const goal=(extra={})=>({id:'goal',team:0,playerTeam:0,player:'Pam',ownGoal:false,kind:'open',minute:5,points:1,...extra});
const career=()=>({id:'fortress-save',careerType:'team',season:1,division:'beginnerLeague',history:[],schedule:Array.from({length:8},(_,i)=>[{a:i%2?1:0,b:i%2?0:1,score:i%2?[1,0]:[1,0]}]),reports:Array.from({length:8},()=>({goals:[],played:[],score:[1,0],simulated:true}))});
test('five challenges are Testing, HEAD OFFICE is cut and AIR TRAFFIC CONTROL stays live',()=>{
 for(const id of ['ACH-003','ACH-045','ACH-056','ACH-089','EXP-028']){
  const d=definitions.find(d=>d.id===id);assert.equal(d.live,true);assert.equal(d.developmentStatus,'Testing');
 }
 assert.equal(definitions.find(d=>d.id==='EXP-089').status,'Cut');
 assert.equal(definitions.find(d=>d.id==='EXP-089').live,false);
 assert.equal(definitions.find(d=>d.id==='ACH-073').live,true);
});
test('FINDING YOUR FEET counts ten goals across matches, including penalties and free kicks, once',()=>{
 const s=storage();
 for(let match=0;match<2;match++){
  const m=beginMatch(context({matchId:'goals-'+match}));
  for(let i=0;i<5;i++)m.goal(goal({id:'g'+i,kind:['open','penalty','freeKick','unknown','open'][i]}));
  m.goal(goal({id:'own',team:1,ownGoal:true}));
  assert.equal(m.checkLive(s,result()).unlocked.includes('ACH-003'),match===1);
  assert.equal(m.finish(s,result()).unlocked.includes('ACH-003'),false);
 }
 assert.equal(readState(s).counters.goals,10);assert.equal(challengeProgress('ACH-003',readState(s)).percent,100);
});
test('FINDING YOUR FEET recognizes previously saved ten-goal progress',()=>{
 const s=storage(),state=emptyState();state.counters.goals=10;s.setItem(storageKey,JSON.stringify(state));
 assert.ok(beginMatch(context()).checkLive(s,result(),true).unlocked.includes('ACH-003'));
});
test('FEELING HOT requires an actual activation for the human side and saves immediately',()=>{
 const s=storage(),m=beginMatch(context());m.activateBurn(1);
 assert.equal(m.checkLive(s,result()).unlocked.includes('ACH-045'),false);
 m.activateBurn(0);assert.ok(m.checkLive(s,result()).unlocked.includes('ACH-045'));
 m.activateBurn(0);assert.equal(m.finish(s,result()).unlocked.includes('ACH-045'),false);
});
test('FRAME PERFECT accepts aerial finishes across eligible official modes, never grounded goals or set-piece labels',()=>{
 for(const mode of ['classic','airBalls','street','snowpocalypse'])for(const finish of ['HEADER','VOLLEY','HALF-VOLLEY','BICYCLE KICK','GROUNDED','DIRECT FREE KICK','PENALTY']){
  const m=beginMatch(context({mode}));m.goal(goal({finish}));
  assert.equal(m.checkLive(storage(),result()).unlocked.includes('ACH-056'),['HEADER','VOLLEY','HALF-VOLLEY','BICYCLE KICK'].includes(finish));
 }
 const m=beginMatch(context());m.goal(goal({header:true}));assert.ok(m.checkLive(storage(),result()).unlocked.includes('ACH-056'));
 const own=beginMatch(context());own.goal(goal({finish:'HEADER',ownGoal:true,playerTeam:1}));assert.equal(own.checkLive(storage(),result()).unlocked.includes('ACH-056'),false);
});
test('FROM THE BACK permits a single uninterrupted Sean-to-goal chain with no timer or pass count',()=>{
 const s=storage(),m=beginMatch(context());m.possession(0,'Sean');m.advanceActiveTime(300);
 m.possession(0,'Pam');m.possession(0,'Daniel');m.goal(goal({player:'Daniel'}));
 assert.ok(m.checkLive(s,result()).unlocked.includes('EXP-028'));
 assert.equal(m.finish(s,result()).unlocked.includes('EXP-028'),false);
});
test('FROM THE BACK resets on opponent control, restarts and earlier goals; regaining without Sean is insufficient',()=>{
 for(const interruption of ['opponent','restart','goal']){
  const m=beginMatch(context());m.possession(0,'Sean');
  if(interruption==='opponent')m.possession(1,'Rival');
  if(interruption==='restart')m.restart();
  if(interruption==='goal')m.goal(goal({id:'own',team:1,playerTeam:0,ownGoal:true}));
  m.possession(0,'Pam');m.goal(goal());
  assert.equal(m.checkLive(storage(),result()).unlocked.includes('EXP-028'),false);
 }
 const m=beginMatch(context());m.possession(0,'Sean');m.possession(1,'Rival');m.possession(0,'Sean');m.possession(0,'Pam');m.goal(goal());
 assert.ok(m.checkLive(storage(),result()).unlocked.includes('EXP-028'));
});
test('FROM THE BACK checks Sean identity, TBFC identity, credited scoring side, and away human team',()=>{
 for(const keeper of ['Mandy','Sean'])for(const club of ['Turf Burners FC','Rival']){
  const m=beginMatch(context());m.possession(0,keeper);m.goal(goal());
  assert.equal(m.finish(storage(),result({clubs:[club,'Other']})).unlocked.includes('EXP-028'),keeper==='Sean'&&club==='Turf Burners FC');
 }
 const m=beginMatch(context({humanTeams:[1],aiTeams:[0]}));m.possession(1,'Sean');m.possession(1,'Pam');m.goal(goal({team:1,playerTeam:1}));
 assert.ok(m.finish(storage(),result({clubs:['Rival','Turf Burners FC']})).unlocked.includes('EXP-028'));
});
test('new live challenges retain debug, replay, simulated and Mystery exclusions',()=>{
 for(const extra of [{debug:true},{replay:true},{simulated:true},{mode:'mysteryMatch'},{humanTeams:[],aiTeams:[0,1]}]){
  const m=beginMatch(context(extra));m.activateBurn(0);m.possession(0,'Sean');
  for(let i=0;i<10;i++)m.goal(goal({id:'g'+i,finish:'HEADER'}));
  const got=m.finish(storage(),result()).unlocked;
  for(const id of ['ACH-003','ACH-045','ACH-056','EXP-028'])assert.equal(got.includes(id),false);
 }
});
test('FORTRESS waits for a completed season; away losses do not matter',()=>{
 const c=career();assert.ok(originalSeasonChallenges(c,emptyState()).includes('ACH-089'));
 c.reports.pop();assert.equal(originalSeasonChallenges(c,emptyState()).includes('ACH-089'),false);
 c.reports.push({goals:[]});c.schedule[0][0].score=[1,1];assert.equal(originalSeasonChallenges(c,emptyState()).includes('ACH-089'),false);
 c.schedule[0][0].score=[0,1];assert.equal(originalSeasonChallenges(c,emptyState()).includes('ACH-089'),false);
});
test('FORTRESS includes home playoff games, accepts shootout wins, and rejects no-home seasons',()=>{
 const c=career();c.schedule[6][0].score=[1,1];c.schedule[6][0].pens=[4,3];
 assert.ok(originalSeasonChallenges(c,emptyState()).includes('ACH-089'));
 c.schedule[6][0].pens=[3,4];assert.equal(originalSeasonChallenges(c,emptyState()).includes('ACH-089'),false);
 c.schedule=c.schedule.map(()=>[{a:1,b:0,score:[0,1]}]);
 assert.equal(originalSeasonChallenges(c,emptyState()).includes('ACH-089'),false);
});
test('FORTRESS recognizes archived seasons and persists only one award',()=>{
 const s=storage(),c=career();c.history=[{...structuredClone(c),season:1}];c.season=2;c.reports=[];
 assert.ok(syncCareerChallenges(s,c).unlocked.includes('ACH-089'));
 assert.deepEqual(syncCareerChallenges(s,c).unlocked,[]);
});
