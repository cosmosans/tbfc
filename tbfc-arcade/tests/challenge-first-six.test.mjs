import test from 'node:test';
import assert from 'node:assert/strict';
import {beginMatch,definitions,readState} from '../src/achievements/engine.ts';
import {contextForRules} from '../src/achievements/eligibility.ts';
import {classicRules} from '../src/matchRules.ts';
import {syncTutorialChallenge} from '../src/achievements/tutorial.ts';
import {freshProgress} from '../src/tutorial/progress.ts';
import {seasonChallenges} from '../src/achievements/careerSeasons.ts';
import {syncCareerChallenges} from '../src/achievements/career.ts';
import {emptyState} from '../src/achievements/engine.ts';
const storage=()=>{const data=new Map();return {getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)}};
const context=(extra={})=>contextForRules(classicRules(),{matchId:'six',...extra});
const result={score:[2,0],clubs:['Turf Burners FC','Rival'],stars:[3,3],starters:[['Pam','Daniel'],['Opponent']],weather:'Sun',time:'Day',teamSize:7,targetScore:0,yellow:[0,0],fouls:[0,0],woodwork:[0,0],possession:[50,50],eliminations:[0,0]};
const goal=(extra={})=>({id:'goal',team:0,playerTeam:0,player:'Pam',ownGoal:false,kind:'open',minute:5,points:1,...extra});
test('all six challenges are earnable and awaiting gameplay verification',()=>{
 for(const id of ['ACH-007','ACH-085','ACH-101','ACH-111','EXP-010','EXP-045']){
  const d=definitions.find(d=>d.id===id);assert.equal(d.live,true);assert.equal(d.developmentStatus,'Testing');
 }
});
test('BALL BALL BALL requires five unique same-team sideline exits within one match',()=>{
 const s=storage(),m=beginMatch(context());
 for(let i=0;i<4;i++)m.touchlineOut('o'+i,0);
 m.touchlineOut('o3',0);m.touchlineOut('opponent',1);
 assert.equal(m.checkLive(s,result).unlocked.includes('ACH-101'),false);
 m.touchlineOut('o4',0);assert.ok(m.checkLive(s,result).unlocked.includes('ACH-101'));
 assert.equal(m.finish(s,result).unlocked.includes('ACH-101'),false);
 const fresh=beginMatch(context({matchId:'next'}));fresh.touchlineOut('only',0);
 assert.equal(fresh.finish(storage(),result).unlocked.includes('ACH-101'),false);
});
test('BANK SHOT uses inclusive five-second window and credits the scoring side, including opponent own goals',()=>{
 for(const seconds of [0,5,5.001])for(const ownGoal of [false,true]){
  const m=beginMatch(context({mode:'street'}));m.wallContact();m.advanceActiveTime(seconds);
  m.goal(goal({ownGoal,playerTeam:ownGoal?1:0}));
  assert.equal(m.checkLive(storage(),result).unlocked.includes('EXP-045'),seconds<=5);
 }
 const m=beginMatch(context({mode:'street',humanTeams:[1],aiTeams:[0]}));m.wallContact();
 m.goal(goal({team:1,playerTeam:1}));assert.ok(m.checkLive(storage(),result).unlocked.includes('EXP-045'));
});
test('BANK SHOT cannot reuse a bank across restarts or goals; latest bank refreshes the window',()=>{
 for(const restart of [true,false]){
  const m=beginMatch(context({mode:'street'}));m.wallContact();
  if(restart)m.restart();else m.goal(goal({id:'opposition',team:1,playerTeam:1}));
  m.goal(goal());assert.equal(m.checkLive(storage(),result).unlocked.includes('EXP-045'),false);
 }
 const m=beginMatch(context({mode:'street'}));m.wallContact();m.advanceActiveTime(6);m.wallContact();m.advanceActiveTime(2);m.goal(goal());
 assert.ok(m.checkLive(storage(),result).unlocked.includes('EXP-045'));
});
test('BEND IT requires a direct free-kick goal, excluding penalties and own goals',()=>{
 for(const kind of ['freeKick','penalty','open','unknown'])for(const ownGoal of [false,true]){
  const m=beginMatch(context());m.goal(goal({kind,ownGoal}));
  assert.equal(m.checkLive(storage(),result).unlocked.includes('ACH-007'),kind==='freeKick'&&!ownGoal);
 }
});
test('BOX TO BOX works for any player but never combines teammates stats',()=>{
 for(const tackler of ['Pam','Daniel'])for(const assister of ['Pam','Daniel']){
  const m=beginMatch(context());m.goal(goal());m.goal(goal({id:'g2',player:'Steven',assist:assister}));
  for(let i=0;i<5;i++)m.action('t'+i,0,tackler,'tackles');
  assert.equal(m.checkLive(storage(),result).unlocked.includes('EXP-010'),tackler==='Pam'&&assister==='Pam');
 }
});
test('new match awards honor debug, replay, mystery and AI-only exclusions',()=>{
 for(const extra of [{debug:true},{replay:true},{mode:'mysteryMatch'},{humanTeams:[],aiTeams:[0,1]}]){
  const m=beginMatch(context(extra));m.goal(goal({kind:'freeKick'}));m.goal(goal({id:'g2',player:'Steven',assist:'Pam'}));
  for(let i=0;i<5;i++){m.action('t'+i,0,'Pam','tackles');m.touchlineOut('o'+i,0);}
  const got=m.finish(storage(),result).unlocked;
  for(const id of ['ACH-007','ACH-101','EXP-010'])assert.equal(got.includes(id),false);
 }
});
test('BACK TO SCHOOL unlocks on tutorial completion once; incomplete and debug tutorials do not count',()=>{
 const s=storage(),c=context({mode:'practice'}),p=freshProgress();
 assert.deepEqual(syncTutorialChallenge(s,c,p).unlocked,[]);p.completed=true;
 assert.deepEqual(syncTutorialChallenge(s,{...c,debug:true},p).unlocked,[]);
 assert.deepEqual(syncTutorialChallenge(s,c,p).unlocked,['ACH-111']);
 assert.deepEqual(syncTutorialChallenge(s,c,p).unlocked,[]);
 assert.ok(readState(s).unlocked['ACH-111']);
});
test('CHAMPIONS waits for the completed championship final, including shootouts',()=>{
 const schedule=Array.from({length:8},()=>[{a:0,b:1,score:[1,0]}]);
 const c={careerType:'captain',season:1,division:'beginnerLeague',history:[],schedule,reports:Array.from({length:8},()=>({goals:[],simulated:true}))};
 assert.ok(seasonChallenges(c,emptyState()).includes('ACH-085'));
 c.reports.pop();assert.equal(seasonChallenges(c,emptyState()).includes('ACH-085'),false);
 c.reports.push({goals:[]});schedule[7][0].score=[1,1];
 assert.equal(seasonChallenges(c,emptyState()).includes('ACH-085'),false);
 schedule[7][0].pens=[3,4];assert.equal(seasonChallenges(c,emptyState()).includes('ACH-085'),false);
 schedule[7][0].pens=[4,3];assert.ok(seasonChallenges(c,emptyState()).includes('ACH-085'));
});

test('legacy team seasons award CHAMPIONS without granting Player or Captain challenges',()=>{
 const s=storage(),c={careerType:'team',history:[],schedule:Array.from({length:8},()=>[{a:0,b:1,score:[1,0]}]),reports:Array.from({length:8},()=>({goals:[]}))};
 assert.deepEqual(syncCareerChallenges(s,c).unlocked.sort(),['ACH-068','ACH-085','ACH-089']);
 assert.deepEqual(syncCareerChallenges(s,c).unlocked,[]);
});
