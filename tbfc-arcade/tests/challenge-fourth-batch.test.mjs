import test from 'node:test';
import assert from 'node:assert/strict';
import {beginMatch,definitions,emptyState} from '../src/achievements/engine.ts';
import {contextForRules,releaseModes} from '../src/achievements/eligibility.ts';
import {classicRules} from '../src/matchRules.ts';
import {originalSeasonChallenges} from '../src/achievements/careerSeasons.ts';
import {missedEveryPenalty} from '../src/achievements/shootout.ts';
const storage=()=>{const d=new Map();return {getItem:k=>d.get(k)??null,setItem:(k,v)=>d.set(k,v)}};
const context=(extra={})=>contextForRules(classicRules(),{matchId:'fourth',...extra});
const result=(extra={})=>({score:[2,0],clubs:['Turf Burners FC','Rival'],stars:[3,3],starters:[['Jeremy','Chris','Meghan'],['Rival']],weather:'Sun',time:'Day',teamSize:7,targetScore:0,yellow:[0,0],fouls:[0,0],woodwork:[0,0],possession:[50,50],eliminations:[0,0],...extra});
const goal=(extra={})=>({id:'g',team:0,playerTeam:0,player:'Chris',ownGoal:false,kind:'open',minute:5,points:1,...extra});
const missed={first:0,limit:5,kicks:Array.from({length:6},(_,i)=>({side:i%2,outcome:i%2?'Goal':['Save','Wide','Woodwork'][i/2]}))};
const career=()=>({id:'test',season:1,division:'beginnerLeague',history:[],schedule:Array.from({length:8},()=>[{a:0,b:1,score:[1,0]}]),reports:Array.from({length:8},()=>({score:[1,0],goals:[],played:[]}))});
test('all eight are earnable and marked Testing',()=>{
 for(const id of ['ACH-018','ACH-025','ACH-049','ACH-068','ACH-075','ACH-083','ACH-105','EXP-027']){
  const d=definitions.find(d=>d.id===id);assert.equal(d.live,true);assert.equal(d.developmentStatus,'Testing');
 }
});
test('FRIENDSHIP GOALS counts five unique players including the scorer and keeper in one possession',()=>{
 for(const players of [['Sean','Meghan','Chris','Daniel'],['Sean','Meghan','Chris','Chris']]){
  const m=beginMatch(context());for(const p of players)m.possession(0,p);m.advanceActiveTime(300);m.goal(goal({player:'Jeremy'}));
  assert.equal(m.checkLive(storage(),result()).unlocked.includes('ACH-018'),new Set([...players,'Jeremy']).size>=5);
 }
});
test('FRIENDSHIP GOALS cannot combine chains across opponent control, restarts or previous goals',()=>{
 for(const kind of ['turnover','restart','goal']){
  const m=beginMatch(context());for(const p of ['Sean','Meghan','Chris','Daniel'])m.possession(0,p);
  if(kind==='turnover')m.possession(1,'Rival');if(kind==='restart')m.restart();
  if(kind==='goal')m.goal(goal({id:'first',player:'Chris'}));
  m.possession(0,'Jeremy');m.goal(goal({player:'Jeremy'}));
  assert.equal(m.finish(storage(),result()).unlocked.includes('ACH-018'),false);
 }
});
test('LEFT SIDE STORY needs both assist directions in one TBFC match and excludes own goals',()=>{
 for(const reverse of [true,false])for(const ownGoal of [true,false]){
  const m=beginMatch(context());m.goal(goal({assist:'Meghan'}));m.goal(goal({id:'two',player:reverse?'Meghan':'Chris',assist:reverse?'Chris':'Meghan',ownGoal}));
  assert.equal(m.checkLive(storage(),result()).unlocked.includes('EXP-027'),reverse&&!ownGoal);
 }
 const m=beginMatch(context());m.goal(goal({assist:'Meghan'}));m.goal(goal({id:'two',player:'Meghan',assist:'Chris'}));
 assert.equal(m.finish(storage(),result({clubs:['Rival','Other']})).unlocked.includes('EXP-027'),false);
});
test('FIRE EXTINGUISHER credits the saving side and unlocks immediately once',()=>{
 const s=storage(),m=beginMatch(context());m.saveBurnShot(1);assert.equal(m.checkLive(s,result()).unlocked.includes('ACH-049'),false);
 m.action('save',0,'Sean','saves');assert.equal(m.checkLive(s,result()).unlocked.includes('ACH-049'),false);
 m.saveBurnShot(0);assert.ok(m.checkLive(s,result()).unlocked.includes('ACH-049'));assert.equal(m.finish(s,result()).unlocked.includes('ACH-049'),false);
});
test('IS THIS THING ON requires a completed all-missed shootout in either mode',()=>{
 assert.equal(missedEveryPenalty(missed,0),true);assert.equal(missedEveryPenalty(missed,1),false);
 assert.equal(missedEveryPenalty({...missed,kicks:missed.kicks.slice(0,4)},0),false);
 assert.equal(missedEveryPenalty({...missed,kicks:[...missed.kicks,{side:0,outcome:'Wide'}]},0),false);
 for(const mode of ['classic','penaltyShootout']){
  const m=beginMatch(context({mode}));assert.ok(m.checkLive(storage(),result({shootout:missed}),true).unlocked.includes('ACH-105'));
 }
});
test('MARATHON MAN waits for full time in every mode; removing and returning Jeremy cannot qualify',()=>{
 for(const mode of releaseModes){
  const s=storage(),m=beginMatch(context({mode}));assert.equal(m.checkLive(s,result(),true).unlocked.includes('ACH-025'),false);
  assert.ok(m.finish(s,result()).unlocked.includes('ACH-025'),mode);
 }
 for(const mode of ['classic','survival','penaltyShootout']){
  const m=beginMatch(context({mode}));m.playerLeft(0,'Jeremy');m.possession(0,'Jeremy');
  assert.equal(m.finish(storage(),result()).unlocked.includes('ACH-025'),false);
 }
 const m=beginMatch(context());m.playerLeft(0,'Chris');assert.ok(m.finish(storage(),result()).unlocked.includes('ACH-025'));
});
test('MARATHON MAN uses actual starters or shootout participants, including Jeremy in goal, not the bench',()=>{
 for(const present of [true,false]){
  const m=beginMatch(context({mode:'penaltyShootout'}));
  assert.equal(m.finish(storage(),result({participantsAtKickoff:[present?['Jeremy']:['Chris'],['Rival']]})).unlocked.includes('ACH-025'),present);
 }
 const m=beginMatch(context());assert.equal(m.finish(storage(),result({starters:[['Chris'],['Rival']]})).unlocked.includes('ACH-025'),false);
});
test('LESS IS MORE uses the pre-goal four-player deficit, never the elimination caused by that goal',()=>{
 for(const removed of [[3,0],[4,0],[4,1],[4,4]]){
  const m=beginMatch(context({mode:'survival'}));m.goal(goal({survivalRemoved:removed}));
  assert.equal(m.checkLive(storage(),result({eliminations:[4,0]})).unlocked.includes('ACH-075'),removed[0]-removed[1]===4);
 }
});
test('INVINCIBLE permits league draws but rejects any loss, playoff shootout defeat or unfinished season',()=>{
 const c=career();c.schedule[0][0].score=[1,1];assert.ok(originalSeasonChallenges(c,emptyState()).includes('ACH-068'));
 c.reports.pop();assert.equal(originalSeasonChallenges(c,emptyState()).includes('ACH-068'),false);c.reports.push({goals:[]});
 c.schedule[7][0].score=[1,1];assert.equal(originalSeasonChallenges(c,emptyState()).includes('ACH-068'),false);
 c.schedule[7][0].pens=[3,4];assert.equal(originalSeasonChallenges(c,emptyState()).includes('ACH-068'),false);
 c.schedule[7][0].pens=[4,3];assert.ok(originalSeasonChallenges(c,emptyState()).includes('ACH-068'));
 c.schedule[1][0].score=[0,1];assert.equal(originalSeasonChallenges(c,emptyState()).includes('ACH-068'),false);
});
test('MOVING ON UP needs the actual saved promotion decision, not a title or another clubs promotion',()=>{
 const c=career();assert.equal(originalSeasonChallenges(c,emptyState()).includes('ACH-083'),false);
 c.history=[{...structuredClone(c),promotedClub:1}];assert.equal(originalSeasonChallenges(c,emptyState()).includes('ACH-083'),false);
 c.history[0].promotedClub=0;assert.ok(originalSeasonChallenges(c,emptyState()).includes('ACH-083'));
});
test('debug, replay and simulation still cannot earn the new match awards',()=>{
 for(const extra of [{debug:true},{replay:true},{simulated:true}]){
  const m=beginMatch(context(extra));m.saveBurnShot(0);for(const p of ['Sean','Chris','Meghan','Daniel','Jeremy'])m.possession(0,p);
  m.goal(goal({assist:'Meghan',survivalRemoved:[4,0]}));m.goal(goal({id:'two',player:'Meghan',assist:'Chris'}));
  const got=m.finish(storage(),result({shootout:missed})).unlocked;
  for(const id of ['ACH-018','ACH-025','ACH-049','ACH-075','ACH-105','EXP-027'])assert.equal(got.includes(id),false);
 }
});
