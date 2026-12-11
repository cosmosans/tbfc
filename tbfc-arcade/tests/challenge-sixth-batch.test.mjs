import test from 'node:test';
import assert from 'node:assert/strict';
import {beginMatch,definitions,emptyState} from '../src/achievements/engine.ts';
import {contextForRules} from '../src/achievements/eligibility.ts';
import {classicRules} from '../src/matchRules.ts';
import {originalSeasonChallenges} from '../src/achievements/careerSeasons.ts';
const storage=()=>{const d=new Map();return {getItem:k=>d.get(k)??null,setItem:(k,v)=>d.set(k,v)}};
const context=(extra={})=>contextForRules(classicRules(),{matchId:'sixth',...extra});
const result={score:[2,0],clubs:['Turf Burners FC','Another Club'],stars:[3,3],starters:[[],[]],weather:'Sun',time:'Day',teamSize:7,targetScore:0,yellow:[0,0],fouls:[0,0],woodwork:[0,0],possession:[50,50],eliminations:[0,0]};
const goal=(extra={})=>({id:'g',team:0,playerTeam:0,player:'Steven',ownGoal:false,kind:'open',minute:5,points:1,...extra});
test('four definitions enabled with updated copy',()=>{
 for(const id of ['ACH-019','ACH-084','ACH-090','EXP-005']){
  const d=definitions.find(d=>d.id===id);assert.equal(d.live,true);assert.equal(d.developmentStatus,'Testing');
 }
 assert.match(definitions.find(d=>d.id==='ACH-019').condition,/real-world minute/);
 assert.equal(definitions.find(d=>d.id==='ACH-084').condition,"Reach Terminus Premier from Beginner's League.");
});
test('SUPER SUB uses inclusive 60 active seconds for either human club',()=>{
 for(const team of [0,1])for(const seconds of [59,60,60.001]){
  const m=beginMatch(context({humanTeams:[team],aiTeams:[1-team]}));
  m.advanceActiveTime(20);m.substitutedOn(team,'Steven');m.advanceActiveTime(seconds);
  m.goal(goal({team,playerTeam:team}));
  assert.equal(m.checkLive(storage(),result).unlocked.includes('ACH-019'),seconds<=60);
 }
});
test('starting lineup edits and other scorers cannot earn SUPER SUB',()=>{
 for(const scenario of ['pregame','other','own']){
  const m=beginMatch(context());
  if(scenario!=='pregame')m.advanceActiveTime(10);
  m.substitutedOn(0,'Steven');m.advanceActiveTime(1);
  m.goal(goal({player:scenario==='other'?'Chris':'Steven',ownGoal:scenario==='own'}));
  assert.equal(m.finish(storage(),result).unlocked.includes('ACH-019'),false);
 }
});
test('SPEED DEMON needs Steven to carry across halfway uninterrupted',()=>{
 for(const scenario of ['valid','pass','turnover','restart','ownhalf','wrongplayer']){
  const m=beginMatch(context()),player=scenario==='wrongplayer'?'Chris':'Steven';
  m.possession(0,player);m.carryPosition(0,player,-10);
  if(scenario!=='ownhalf')m.carryPosition(0,player,10);
  if(scenario==='pass')m.passReleased(0);
  if(scenario==='turnover')m.possession(1,'Rival');
  if(scenario==='restart')m.restart();
  m.goal(goal({player}));
  assert.equal(m.checkLive(storage(),result).unlocked.includes('EXP-005'),scenario==='valid');
 }
});
const season=(number,division='beginnerLeague')=>({season:number,division,reports:Array.from({length:8},()=>({goals:[]})),schedule:Array.from({length:8},()=>[{a:1,b:0,score:[0,1]}])});
const career=()=>({id:'six',history:[],...season(1)});
test('ROAD WARRIORS requires completed season with actual away games and all wins',()=>{
 const c=career();assert.ok(originalSeasonChallenges(c,emptyState()).includes('ACH-090'));
 c.schedule[0][0].score=[1,1];assert.equal(originalSeasonChallenges(c,emptyState()).includes('ACH-090'),false);
 c.schedule[0][0].pens=[2,3];assert.ok(originalSeasonChallenges(c,emptyState()).includes('ACH-090'));
 c.reports.pop();assert.equal(originalSeasonChallenges(c,emptyState()).includes('ACH-090'),false);
 const home=career();home.schedule.forEach(r=>{r[0]={a:0,b:1,score:[1,0]}});assert.equal(originalSeasonChallenges(home,emptyState()).includes('ACH-090'),false);
});
test('STARTED FROM THE BOTTOM requires first season at Beginner and later reaching Premier in same save',()=>{
 const c={...career(),...season(3,'terminusPremier'),history:[season(1),season(2,'liga404')]};
 assert.ok(originalSeasonChallenges(c,emptyState()).includes('ACH-084'));
 c.division='liga404';assert.equal(originalSeasonChallenges(c,emptyState()).includes('ACH-084'),false);
 c.division='terminusPremier';c.history[0].division='liga404';assert.equal(originalSeasonChallenges(c,emptyState()).includes('ACH-084'),false);
 c.history=[];assert.equal(originalSeasonChallenges(c,emptyState()).includes('ACH-084'),false);
});
