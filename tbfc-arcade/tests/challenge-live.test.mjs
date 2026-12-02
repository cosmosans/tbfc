import test from 'node:test';
import assert from 'node:assert/strict';
import {beginMatch,readState,storageKey} from '../src/achievements/engine.ts';
import {contextForRules} from '../src/achievements/eligibility.ts';
import {classicRules} from '../src/matchRules.ts';
import {createAlertQueue} from '../src/achievements/alertQueue.ts';
const storage=()=>{const data=new Map();return {getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)}};
const context=(extra={})=>contextForRules(classicRules(),{matchId:'live-match',...extra});
const result=(extra={})=>({score:[3,0],clubs:['Turf Burners FC','Rival'],stars:[3,3],starters:[['José','Daniel'],['Opponent']],weather:'Sun',time:'Day',teamSize:7,targetScore:0,yellow:[0,0],fouls:[0,0],woodwork:[0,0],possession:[50,50],eliminations:[0,0],...extra});
const goal=(id,extra={})=>({id,team:0,playerTeam:0,player:'José',ownGoal:false,kind:'open',minute:5,points:1,...extra});
test('Third goal immediately saves hat trick, but wins and participation wait; full time never repeats it',()=>{
 const s=storage(),m=beginMatch(context());
 for(let i=1;i<=3;i++){
  m.goal(goal('g'+i));const live=m.checkLive(s,result({score:[i,0]}));
  assert.equal(live.unlocked.includes('ACH-024'),i===3);
  assert.equal(live.unlocked.includes('ACH-013'),false);
  assert.equal(live.unlocked.includes('ACH-001'),false);
 }
 assert.equal(readState(s).counters.goals,3);
 assert.equal(readState(s).counters.matches,undefined);
 assert.deepEqual(m.checkLive(s,result()).unlocked,[]);
 const final=m.finish(s,result());
 assert.ok(final.unlocked.includes('ACH-013'));
 assert.ok(final.unlocked.includes('ACH-001'));
 assert.equal(final.unlocked.includes('ACH-024'),false);
 assert.equal(readState(s).counters.goals,3);
 assert.equal(readState(s).counters.matches,1);
});
test('Earned live awards survive quitting; stable fixture receipts prevent duplicate counting',()=>{
 const s=storage(),m=beginMatch(context());m.goal(goal('g'));m.checkLive(s,result());m.abandon();
 assert.ok(readState(s).unlocked['ACH-002']);assert.equal(readState(s).counters.matches,undefined);
 const retry=beginMatch(context());retry.goal(goal('g'));retry.checkLive(s,result());
 assert.equal(readState(s).counters.goals,1);
 retry.goal(goal('g2'));retry.finish(s,result());assert.equal(readState(s).counters.goals,2);
});
test('Whole-match foul-free conditions and clean sheets wait even with enough tackles',()=>{
 const s=storage(),m=beginMatch(context());
 for(let i=0;i<5;i++)m.action('t'+i,0,'Chris','tackles');
 assert.equal(m.checkLive(s,result()).unlocked.includes('EXP-002'),false);
 m.action('f',0,'Chris','fouls');assert.equal(m.finish(s,result()).unlocked.includes('EXP-002'),false);
 assert.equal(readState(s).counters.cleanSheets,1);
});
test('Cumulative goals unlock immediately across matches and failed writes can retry without duplicates',()=>{
 const s=storage(),first=beginMatch(context({matchId:'first'}));
 for(let i=0;i<99;i++)first.goal(goal('g'+i));first.finish(s,result());
 const m=beginMatch(context());m.goal(goal('g'));
 const failed={...s,setItem(){throw Error('quota')}};
 assert.equal(m.checkLive(failed,result()).saved,false);
 assert.equal(readState(s).counters.goals,99);
 assert.ok(m.checkLive(s,result(),true).unlocked.includes('ACH-004'));
 m.finish(s,result());assert.equal(readState(s).counters.goals,100);
});
test('Live evaluation preserves eligibility and replay safeguards',()=>{
 for(const extra of [{debug:true},{replay:true},{humanTeams:[0,1],aiTeams:[]}]){
  const s=storage(),m=beginMatch(context(extra));for(let i=0;i<3;i++)m.goal(goal('g'+i));
  assert.deepEqual(m.checkLive(s,result()).unlocked,[]);assert.equal(readState(s).counters.goals,undefined);
 }
 const s=storage(),m=beginMatch(context());m.goal(goal('g'));m.invalidate({gameplayModifier:'changed-rules'});
 assert.deepEqual(m.checkLive(s,result()).unlocked,[]);
});
test('Save and shootout event challenges can unlock before the match ends',()=>{
 const s=storage(),m=beginMatch(context());for(let i=0;i<3;i++)m.action('s'+i,0,'Sean','saves');
 assert.ok(m.checkLive(s,result()).unlocked.includes('EXP-018'));
 const pk=beginMatch(context({matchId:'pk',mode:'penaltyShootout'}));
 const kicks=Array.from({length:6},(_,i)=>({side:i%2,outcome:i%2?'Save':'Wide'}));
 const live=pk.checkLive(s,result({shootout:{kicks,first:0,limit:5}}),true);
 assert.ok(live.unlocked.includes('EXP-099'));assert.equal(live.unlocked.includes('EXP-097'),false);
});
test('Alert queue gives each award a four-second hold after entry, exits, and cancels timers when cleared',()=>{
 let now=0,id=0;const timers=new Map(),events=[];
 const clock={set(fn,ms){timers.set(++id,{at:now+ms,fn});return id;},clear(id){timers.delete(id);}};
 const advance=ms=>{const end=now+ms;while(true){const next=[...timers].sort((a,b)=>a[1].at-b[1].at)[0];if(!next||next[1].at>end)break;now=next[1].at;timers.delete(next[0]);next[1].fn();}now=end;};
 const q=createAlertQueue({show:item=>events.push(['show',item,now]),leave:()=>events.push(['leave',now]),remove:()=>events.push(['remove',now])},clock);
 q.push(['one','two']);advance(4899);assert.deepEqual(events,[['show','one',0]]);
 advance(1);assert.deepEqual(events.at(-1),['leave',4900]);advance(300);
 assert.deepEqual(events.at(-1),['show','two',5200]);advance(4900);assert.deepEqual(events.at(-1),['leave',10100]);
 q.clear();advance(10000);assert.equal(timers.size,0);assert.deepEqual(events.at(-1),['remove',10100]);
});
