import test from 'node:test';
import assert from 'node:assert/strict';
import {bios} from '../src/lineupRoles.ts';
import {createCareer,simulateMatch,finishRound,returnToCareerFriday,nextWeek,calendarTime} from '../src/careerSeason.ts';
import {captainEligible,captainName,captainPlayerId,captainAvailability,advanceCaptainDay,awardCaptainMatch,captainTitle} from '../src/captainCareer.ts';
import {loadSlot,saveSlot} from '../src/careerStore.ts';
const roster=Object.keys(bios), women=new Set(['Meghan','Pam','Jan','Mandy','Nadia']);
const create=(name='Pam',seed=42)=>createCareer(name,'beginnerLeague',seed,roster,women,6,true,'captain');

test('any outfield Burner can captain, with a stable identity and no self-generated attendance or welcome messages',()=>{
 for(const name of roster.filter(captainEligible)){
  const c=create(name);
  assert.equal(captainName(c),name);
  assert.equal(c.captain.playerId,`tbfc:${bios[name][0]}`);
  assert.equal(c.day,-1);
  assert.equal(c.development,undefined);
  assert.ok(c.captain.openingChat.every(message=>message.playerId!==captainPlayerId(name)));
  assert.deepEqual(c.week.events.filter(event=>event.name===name),[{name,day:-8,answer:'Yes',message:''}]);
 }
 assert.equal(captainEligible('Sean'),false);
 assert.equal(captainEligible('Unknown'),false);
 assert.throws(()=>create('Sean'),/outfield/);
});

test('daily advancement reveals persisted responses without replacing the lineup or rerolling events',()=>{
 const c=create();
 const sheet=structuredClone(c.week.sheet),events=structuredClone(c.week.events);
 const date=calendarTime(c);
 const first=captainAvailability(c,roster);
 assert.equal(first.find(player=>player.name==='Pam').answer,'Yes');
 assert.ok(first.some(player=>player.answer==='Pending'));
 for(let i=0;i<6;i++){
  advanceCaptainDay(c);
  assert.equal(calendarTime(c),date+(i+1)*86400000);
  assert.deepEqual(c.week.sheet,sheet);
  assert.deepEqual(c.week.events,events);
 }
 assert.equal(c.day,5);
 assert.throws(()=>advanceCaptainDay(c),/matchday/);
});

test('repeated sleep attempts on matchday leave the entire career unchanged',()=>{
 const c=create();
 while(c.day<5) advanceCaptainDay(c);
 const matchday=structuredClone(c);
 for(let press=0;press<20;press++){
  assert.throws(()=>advanceCaptainDay(c),/matchday/);
  assert.deepEqual(c,matchday);
 }
});

test('captain saves retain independent identities, daily state and legacy saves without conversion',()=>{
 const store=new Map();
 globalThis.localStorage={getItem:key=>store.get(key)??null,setItem:(key,value)=>store.set(key,value),removeItem:key=>store.delete(key)};
 const pam=create(),jeremy=create('Jeremy',123);
 advanceCaptainDay(pam);pam.captain.introductionSeen=true;
 saveSlot(0,pam);saveSlot(1,jeremy);
 const legacy=createCareer('Sean','liga404',42,roster,women,6,true,'team');saveSlot(2,legacy);
 assert.equal(captainName(loadSlot(0)),'Pam');assert.equal(captainName(loadSlot(1)),'Jeremy');
 assert.equal(loadSlot(0).day,0);assert.equal(loadSlot(1).day,-1);
 assert.equal(loadSlot(0).captain.introductionSeen,true);
 assert.equal(loadSlot(2).careerType,'team');assert.equal(loadSlot(2).captain,undefined);
 const restored=loadSlot(0);restored.player='Steven';saveSlot(0,restored);
 assert.equal(loadSlot(0).player,'Pam');
 assert.throws(()=>saveSlot(0,pam),/changed/);
});

test('captain XP rewards the squad, works in all match modes and cannot replay a result for rewards',()=>{
 for(const mode of ['sim','team','burner']){
  const c=create();const report={score:[3,1],goals:[],played:['Steven'],shots:[5,1],simulated:mode==='sim',mode};
  awardCaptainMatch(c,report);
  assert.equal(c.captain.leadershipXp,26);
  assert.equal(report.captainXpEarned,26);
  assert.equal(c.xp,0);assert.equal(c.attributes,undefined);
  awardCaptainMatch(c,structuredClone(report));assert.equal(c.captain.leadershipXp,26);
 }
 assert.equal(captainTitle(0),'Captain in Training');assert.equal(captainTitle(100),'The Organizer');
});

test('captain completes multiple seasons without losing identity, attendance protection or rewards',()=>{
 const c=create('Jeremy');
 for(let season=0;season<2;season++)for(let week=0;week<8;week++){
  while(c.day<5)advanceCaptainDay(c);
  const report=simulateMatch(c,Array(6).fill(3),70,['Rival']);
  report.score=[2,0];delete report.pens;
  finishRound(c,report,Array(6).fill(3));
  assert.equal(c.xp,0);assert.equal(report.individual,undefined);
  if(week===7)nextWeek(c,roster,women,true);
  else {assert.equal(returnToCareerFriday(c,roster,women),true);assert.equal(returnToCareerFriday(c,roster,women),false);}
  assert.equal(captainName(c),'Jeremy');
  assert.equal(captainAvailability(c,roster).find(player=>player.name==='Jeremy').answer,'Yes');
 }
 assert.equal(c.history.length,2);assert.equal(c.captain.rewardedEvents.length,16);
 assert.ok(c.captain.leadershipXp>=16*24);
 assert.ok(Object.values(c.captain.development).some(p=>p.history.length>0));
});

const {captainLineup,saveCaptainLineup}=await import('../src/captainLineup.ts');
const {lineupChemistry}=await import('../src/lineupChemistry.ts');

test('Lineup Lab saves partial plans and never exposes future, maybe, late or unavailable players',()=>{
 const c=create('Pam');
 c.week.events=[{name:'Pam',day:-8,answer:'Yes',message:''},{name:'Chris',day:2,answer:'Yes',message:''},{name:'Jan',day:-1,answer:'Maybe',message:''},{name:'Sean',day:-1,answer:'Late',message:''}];
 saveCaptainLineup(c,roster,{shape:'1-2-1-3',starters:['Pam','Chris','Jan','','','','Sean'],bench:['Pam','Chris']});
 assert.deepEqual(captainLineup(c,roster),{shape:'1-2-1-3',starters:['Pam','','','','','',''],bench:[]});
 const restored=JSON.parse(JSON.stringify(c));
 assert.deepEqual(captainLineup(restored,roster),captainLineup(c,roster));
 restored.day=2;
 // A response becoming visible does not silently fill a position.
 assert.equal(captainLineup(restored,roster).starters.filter(Boolean).length,1);
 saveCaptainLineup(restored,roster,{shape:'1-2-1-3',starters:['Pam','Chris','','','','',''],bench:[]});
 assert.equal(captainLineup(restored,roster).starters[1],'Chris');
 restored.week.events.push({name:'Chris',day:2,answer:'No',message:''});
 assert.equal(captainLineup(restored,roster).starters[1],'');
 restored.round++;
 assert.deepEqual(captainLineup(restored,roster).starters,Array(7).fill(''));
});

test('partial lineup chemistry contains only real occupied links and remains finite',()=>{
 const empty=lineupChemistry('Turf Burners FC','1-3-3',Array(7).fill(null));
 assert.deepEqual(empty.links,[]);
 assert.equal(empty.score,0);
 const slots=['Pam','Chris',null,null,null,null,null];
 const partial=lineupChemistry('Turf Burners FC','1-3-3',slots);
 assert.ok(partial.links.every(({a,b})=>slots[a]&&slots[b]));
 assert.ok(Number.isFinite(partial.score));
});
