import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {beginMatch,definitions,emptyState,readState} from '../src/achievements/engine.ts';
import {contextForRules} from '../src/achievements/eligibility.ts';
import {classicRules} from '../src/matchRules.ts';
import {defenderBetweenShooterAndGoal as lane} from '../src/achievements/shotLane.ts';
import {perfectWinningShootout} from '../src/achievements/shootout.ts';
import {originalSeasonChallenges} from '../src/achievements/careerSeasons.ts';
import {syncCareerChallenges} from '../src/achievements/career.ts';
import {challengeProgress} from '../src/achievements/progress.ts';
import {playableClubNames} from '../src/playableClubNames.ts';
const storage=()=>{const data=new Map();return {getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)}};
const context=(extra={})=>contextForRules(classicRules(),{matchId:'next-six',...extra});
const result=(extra={})=>({score:[2,0],clubs:['Turf Burners FC','Rival'],stars:[3,3],starters:[['Pam','Daniel'],['Opponent']],weather:'Sun',time:'Day',teamSize:7,targetScore:0,yellow:[0,0],fouls:[0,0],woodwork:[0,0],possession:[50,50],eliminations:[0,0],...extra});
const goal=(extra={})=>({id:'goal',team:0,playerTeam:0,player:'Pam',ownGoal:false,kind:'open',minute:5,points:1,...extra});
const season=(number,win=true)=>({season:number,division:'beginnerLeague',place:win?1:2,points:0,schedule:Array.from({length:8},()=>[{a:0,b:1,score:win?[1,0]:[0,1]}]),reports:Array.from({length:8},()=>({score:win?[1,0]:[0,1],goals:[],played:[],simulated:true}))});
const career=(numbers,extra={})=>({id:'save-a',careerType:'team',player:'Pam',xp:0,history:numbers.slice(0,-1).map(n=>season(n)),...season(numbers.at(-1)),...extra});
const kicks=(first=0,limit=5)=>({first,limit,kicks:Array.from({length:6},(_,i)=>({side:(i+first)%2,outcome:(i+first)%2?'Save':'Goal'}))});
test('second six are active and marked Testing',()=>{
 for(const id of ['ACH-022','ACH-051','ACH-080','ACH-086','ACH-092','ACH-113']){
  const d=definitions.find(d=>d.id===id);assert.equal(d.live,true);assert.equal(d.developmentStatus,'Testing');
 }
});
test('forgiving shot corridor includes padded edges but excludes behind-shooter and beyond-goal defenders',()=>{
 for(const sign of [-1,1]){
  const origin={x:0,z:0},goal={x:20*sign,z:0};
  assert.equal(lane(origin,goal,3,[{x:10*sign,z:4.5}]),true);
  assert.equal(lane(origin,goal,3,[{x:10*sign,z:4.51}]),false);
  assert.equal(lane(origin,goal,3,[{x:-sign,z:0}]),false);
  assert.equal(lane(origin,goal,3,[{x:21*sign,z:0}]),false);
  assert.equal(lane(origin,goal,3,[]),false);
 }
 assert.equal(lane({x:0,z:10},{x:20,z:0},3,[{x:10,z:5}]),true);
 assert.equal(lane({x:0,z:10},{x:20,z:0},3,[{x:10,z:15}]),false);
 assert.equal(lane({x:0,z:0},{x:0,z:0},3,[{x:0,z:0}]),false);
});
test('DONT MIND ME requires a curved attacking goal with a defender snapshot',()=>{
 for(const curved of [false,true])for(const defenderInLane of [false,true])for(const ownGoal of [false,true]){
  const m=beginMatch(context());m.goal(goal({curved,defenderInLane,ownGoal}));
  assert.equal(m.checkLive(storage(),result()).unlocked.includes('ACH-051'),curved&&defenderInLane&&!ownGoal);
 }
 for(const extra of [{debug:true},{replay:true},{mode:'mysteryMatch'},{humanTeams:[1],aiTeams:[0]}]){
  const m=beginMatch(context(extra));m.goal(goal({curved:true,defenderInLane:true}));
  assert.equal(m.finish(storage(),result()).unlocked.includes('ACH-051'),false);
 }
});
test('perfect winning shootout accepts either starting side and rejects incomplete or malformed sequences',()=>{
 for(const first of [0,1])assert.equal(perfectWinningShootout(kicks(first),0),true);
 const data=kicks();assert.equal(perfectWinningShootout({...data,kicks:data.kicks.slice(0,-1)},0),false);
 assert.equal(perfectWinningShootout(data,1),false);
 assert.equal(perfectWinningShootout({...data,kicks:[...data.kicks,{side:0,outcome:'Goal'}]},0),false);
 assert.equal(perfectWinningShootout({...data,kicks:[{side:1,outcome:'Goal'},...data.kicks.slice(1)]},0),false);
 assert.equal(perfectWinningShootout({...data,kicks:[]},0),false);
 assert.equal(perfectWinningShootout({...data,limit:1},0),false);
 const missed=kicks();missed.kicks[0].outcome='Wide';
 missed.kicks.push({side:0,outcome:'Goal'},{side:1,outcome:'Save'});
 assert.equal(perfectWinningShootout(missed,0),false);
 const sudden={first:0,limit:3,kicks:[...Array.from({length:6},(_,i)=>({side:i%2,outcome:'Goal'})),{side:0,outcome:'Goal'},{side:1,outcome:'Wide'}]};
 assert.equal(perfectWinningShootout(sudden,0),true);
});
test('COOL UNDER PRESSURE unlocks once on deciding kick in standalone and regular shootouts',()=>{
 for(const mode of ['classic','penaltyShootout'])for(const side of [0,1]){
  const s=storage(),m=beginMatch(context({mode,humanTeams:[side],aiTeams:[1-side]}));
  const data=kicks();if(side===1)data.kicks=data.kicks.map(k=>({...k,side:1-k.side})),data.first=1;
  const r=result({score:[1,1],shootout:data});
  assert.ok(m.checkLive(s,r,true).unlocked.includes('ACH-080'));
  assert.equal(m.finish(s,r).unlocked.includes('ACH-080'),false);
 }
 for(const extra of [{debug:true},{replay:true},{mode:'mysteryMatch'},{simulated:true},{humanTeams:[0,1],aiTeams:[]}]){
  const m=beginMatch(context(extra));assert.equal(m.finish(storage(),result({shootout:kicks()})).unlocked.includes('ACH-080'),false);
 }
});
test('three consecutive completed seasons and titles require adjacent distinct seasons in one save',()=>{
 for(const type of ['team','player','captain']){
  const c=career([1,2,3],{careerType:type}),got=syncCareerChallenges(storage(),c).unlocked;
  assert.ok(got.includes('ACH-022'));assert.ok(got.includes('ACH-086'));
 }
 const c=career([1,3,4]);assert.equal(originalSeasonChallenges(c,emptyState()).includes('ACH-022'),false);
 c.history.push(season(3));assert.equal(originalSeasonChallenges(c,emptyState()).includes('ACH-022'),false);
 c.history.push(season(2,false));const got=originalSeasonChallenges(c,emptyState());
 assert.ok(got.includes('ACH-022'));assert.equal(got.includes('ACH-086'),false);
 const unfinished=career([1,2,3]);unfinished.reports.pop();
 assert.equal(originalSeasonChallenges(unfinished,emptyState()).includes('ACH-022'),false);
});
test('CLUB HISTORIAN accumulates ten unique completed seasons across saves without mixing consecutive streaks',()=>{
 const s=storage();
 for(let i=0;i<5;i++){
  const c=career([1,2],{id:'save-'+i});const got=syncCareerChallenges(s,c).unlocked;
  assert.equal(got.includes('ACH-092'),i===4);assert.equal(got.includes('ACH-022'),false);assert.equal(got.includes('ACH-086'),false);
  assert.deepEqual(syncCareerChallenges(s,c).unlocked,[]);
  assert.equal(readState(s).counters['career:completed-seasons'],(i+1)*2);
 }
 assert.equal(challengeProgress('ACH-092',readState(s)).percent,100);
});
test('archived/current duplication, incomplete and consolation finals never create extra season titles',()=>{
 const c=career([1,2,3]);c.history.push(season(3));
 const state=emptyState();originalSeasonChallenges(c,state);assert.equal(state.counters['career:completed-seasons'],3);
 const consolation=career([1,2,3]);consolation.schedule[7]=[{a:2,b:3,score:[1,0]},{a:0,b:1,score:[1,0]}];
 assert.equal(originalSeasonChallenges(consolation,emptyState()).includes('ACH-086'),false);
 const pens=career([1,2,3]);pens.schedule[7][0].score=[1,1];pens.schedule[7][0].pens=[4,3];
 assert.ok(originalSeasonChallenges(pens,emptyState()).includes('ACH-086'));
});
test('playable roster covers every real club definition, including all expansion clubs',()=>{
 const source=readFileSync(new URL('../src/opponentSquads.ts',import.meta.url),'utf8');
 const actual=[...source.matchAll(/name: "([^"]+)"/g)].map(m=>m[1]);
 assert.equal(playableClubNames.length,18);assert.deepEqual([...playableClubNames].sort(),actual.sort());
});
test('EQUAL OPPORTUNITY tracks each club at full time, persists progress and deduplicates fixtures',()=>{
 const s=storage();
 for(const [i,club] of playableClubNames.entries()){
  const m=beginMatch(context({matchId:'club-'+i})),r=result({clubs:[club,'Rival']});
  assert.equal(m.checkLive(s,r,true).unlocked.includes('ACH-113'),false);
  assert.equal(m.finish(s,r).unlocked.includes('ACH-113'),i===playableClubNames.length-1);
  assert.equal(challengeProgress('ACH-113',readState(s)).current,i+1);
  beginMatch(context({matchId:'club-'+i})).finish(s,r);
  assert.equal(readState(s).counters['club-win:'+club],1);
 }
});
test('club collection rejects losses, draws, nonstandard games and opponents wins; away wins count',()=>{
 for(const [extra,score] of [[{},[0,1]],[{},[1,1]],[{debug:true},[2,0]],[{mode:'street'},[2,0]],[{mode:'mysteryMatch'},[2,0]]]){
  const s=storage();beginMatch(context(extra)).finish(s,result({score}));
  assert.equal(challengeProgress('ACH-113',readState(s)).current,0);
 }
 const s=storage();beginMatch(context({humanTeams:[1],aiTeams:[0]})).finish(s,result({score:[0,2],clubs:['Rival','Orange Slices']}));
 assert.equal(readState(s).counters['club-win:Orange Slices'],1);
});
