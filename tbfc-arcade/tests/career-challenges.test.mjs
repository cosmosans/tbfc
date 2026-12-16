import test from 'node:test';
import assert from 'node:assert/strict';
import {syncCareerChallenges} from '../src/achievements/career.ts';
import {definitions, readState, storageKey} from '../src/achievements/engine.ts';
import {createCareer} from '../src/careerSeason.ts';
import {saveSlot, loadSlot} from '../src/careerStore.ts';
const ids=['CM-001','CM-002','CM-003','CM-004','CM-008','CM-009','CM-010','CM-011'];
const storage=()=>{const data=new Map();return {getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};};
const career=(extra={})=>({careerType:'player',player:'Felipe',xp:0,reports:[],history:[],...extra});
const report=(extra={})=>({played:['Felipe'],goals:[],score:[0,0],...extra});
test('only implemented career challenges are live',()=>{
 assert.deepEqual(definitions.filter(d=>d.id.startsWith('CM-')&&d.live).map(d=>d.id),[...ids,'CM-038','CM-039','CM-044','CM-045','CM-106','CM-078','CM-092','CM-046','CM-049','CM-126','CM-035','CM-036','CM-057','CM-059','CM-061','CM-062','CM-063','CM-066','CM-067','CM-068','CM-107','CM-108','CM-109','CM-081','CM-082','CM-084','CM-085','CM-101','CM-104','CM-105','CM-132','CM-113','CM-114','CM-117','CM-118','CM-120','CM-122','CM-124','CM-128','CM-037','CM-040','CM-042','CM-051','CM-052','CM-111','CM-125','CM-131','CM-097','CM-098','CM-099','CM-100','CM-102','CM-103','CM-077','CM-080','CM-087','CM-088','CM-089','CM-090','CM-091','CM-005','CM-006','CM-034','CM-041','CM-047','CM-053','CM-054','CM-055','CM-056','CM-007','CM-069','CM-072','CM-073','CM-074','CM-075','CM-076','CM-079',...Array.from({length:8},(_,i)=>`CM-${String(i+25).padStart(3,'0')}`),...Array.from({length:11},(_,i)=>`CM-${String(i+13).padStart(3,'0')}`)].sort());
});
test('Player Career creation qualifies; captain, team, and unspecified careers do not',()=>{
 for(const type of ['team',undefined])assert.deepEqual(syncCareerChallenges(storage(),career({careerType:type,xp:1900})).unlocked,[]);
 assert.deepEqual(syncCareerChallenges(storage(),career()).unlocked,['CM-001']);
});
test('appearance requires participation; goals and assists require own player and club, excluding own goals',()=>{
 const s=storage(),c=career({reports:[report({played:['Nelson'],goals:[{club:0,player:'Nelson'}]})]});
 assert.deepEqual(syncCareerChallenges(s,c).unlocked,['CM-001']);
 c.reports.push(report({goals:[{club:1,player:'Felipe',assist:'Felipe'},{club:0,player:'Felipe',assist:'Felipe',ownGoal:true},{club:0,player:'Nelson',assist:'Chris'}]}));
 assert.deepEqual(syncCareerChallenges(s,c).unlocked,['CM-002']);
 c.reports.push(report({goals:[{club:0,player:'Felipe'},{club:0,player:'Nelson',assist:'Felipe'}]}));
 assert.deepEqual(syncCareerChallenges(s,c).unlocked,['CM-003','CM-004']);
});
test('past seasons and simulations backfill; repeated evaluation preserves timestamps and other awards',()=>{
 const s=storage(),c=career({xp:1900,history:[{reports:[report({simulated:true,goals:[{club:0,player:'Felipe',assist:'Felipe'}]})]}]});
 s.setItem(storageKey,JSON.stringify({version:1,counters:{goals:4},unlocked:{'ACH-002':'original'},processedMatches:{match:true}}));
 assert.deepEqual(syncCareerChallenges(s,c).unlocked,ids);
 const before=s.getItem(storageKey);
 assert.deepEqual(syncCareerChallenges(s,c).unlocked,[]);
 assert.equal(s.getItem(storageKey),before);
 assert.equal(readState(s).counters.goals,4);
});
test('each level threshold is inclusive and never sums XP across careers',()=>{
 for(const [id,xp] of [['CM-008',400],['CM-009',900],['CM-010',1400],['CM-011',1900]]){
  const s=storage();syncCareerChallenges(s,career({xp:xp-1}));assert.equal(readState(s).unlocked[id],undefined);
  syncCareerChallenges(s,career({xp:xp-1}));assert.equal(readState(s).unlocked[id],undefined);
  assert.ok(syncCareerChallenges(s,career({xp})).unlocked.includes(id));
 }
});
test('corrupt or unwritable challenge storage is preserved and can retry',()=>{
 const s=storage();s.setItem(storageKey,'broken');assert.equal(syncCareerChallenges(s,career()).saved,false);assert.equal(s.getItem(storageKey),'broken');
 const failing={getItem:()=>null,setItem:()=>{throw Error('full');}};
 assert.deepEqual(syncCareerChallenges(failing,career()).unlocked,[]);
 assert.equal(syncCareerChallenges(storage(),career()).saved,true);
});
test('only saved careers unlock; load backfills and failed career saves do not award',()=>{
 const previous=globalThis.localStorage,s=storage();globalThis.localStorage=s;
 try{
  const c=createCareer('Felipe','beginnerLeague',123,'Felipe Meghan Pam Jan Mandy Jeremy Chris Sean Stubbs José Steven Daniel Nelson Nadia'.split(' '),new Set(['Meghan','Pam','Jan']),6,true);
  assert.equal(s.getItem(storageKey),null);
  saveSlot(0,c);assert.ok(readState(s).unlocked['CM-001']);
  c.xp=400;saveSlot(0,c);assert.ok(readState(s).unlocked['CM-008']);
  const legacy={...c,xp:1900};s.setItem('tbfc.arcade.career.v1.1',JSON.stringify(legacy));
  loadSlot(1);assert.ok(readState(s).unlocked['CM-011']);
  s.setItem(storageKey,JSON.stringify({version:1,counters:{},unlocked:{},processedMatches:{}}));
  c.revision=-1;assert.throws(()=>saveSlot(0,c));assert.deepEqual(readState(s).unlocked,{});
 }finally{globalThis.localStorage=previous;}
});
const session=(id,extra={})=>({opportunityId:id,status:'completed',completed:true,mode:'delegate',result:{tier:'Good Session',simulated:true,changes:{}},...extra});
const captain=(weeks)=>career({careerType:'captain',captain:{playerId:'captain',training:{weeks}}});
test('attribute milestone needs a whole rating increase above saved starting attributes',()=>{
 const c=career({development:{start:{Passing:75},progress:{Passing:7}},attributes:{Passing:75}}),s=storage();
 assert.equal(syncCareerChallenges(s,c).unlocked.includes('CM-007'),false);
 c.attributes.Passing=76;assert.ok(syncCareerChallenges(s,c).unlocked.includes('CM-007'));
});
test('training counts completed valid sessions once; weekly completion cannot span weeks',()=>{
 const good=session('one'),c=captain([{sessions:[good,good,session('two',{status:'canceled'}),session('bad',{result:{valid:false}})]},{sessions:[session('three'),session('four')]}]);
 const got=syncCareerChallenges(storage(),c).unlocked;
 assert.deepEqual(got,['CM-047','CM-069']);
 c.captain.training.weeks[1].sessions.push(session('five'));
 assert.ok(syncCareerChallenges(storage(),c).unlocked.includes('CM-072'));
});
test('training thresholds and personally led excellent results use saved evidence',()=>{
 const c=captain([{sessions:[]}]),s=storage();
 for(let i=0;i<50;i++){
  c.captain.training.weeks[0].sessions.push(session(String(i),i<10?{mode:'lead',result:{tier:'Excellent Session',simulated:false,changes:{teammate:{Passing:{before:75,after:i===9?76:75}}}}}:{}));
  const got=syncCareerChallenges(s,c).unlocked;
  assert.equal(got.includes('CM-074'),i===9);
  assert.equal(got.includes('CM-075'),i===24);
  assert.equal(got.includes('CM-076'),i===49);
  assert.equal(got.includes('CM-073'),i===9);
  assert.equal(got.includes('CM-079'),i===0);
 }
 assert.deepEqual(syncCareerChallenges(s,c).unlocked,[]);
});
const attributes=values=>Object.fromEntries(['Passing','Pace','Tackling','Finishing','Dribbling','Stamina'].map((key,i)=>[key,values[i]]));
test('each 90 milestone uses its correct attribute and exact threshold',()=>{
 for(let i=0;i<6;i++){
  const s=storage(),values=Array(6).fill(70),c=career({attributes:attributes(values)}),id=`CM-0${13+i}`;
  values[i]=89;c.attributes=attributes(values);assert.equal(syncCareerChallenges(s,c).unlocked.includes(id),false);
  values[i]=90;c.attributes=attributes(values);assert.ok(syncCareerChallenges(s,c).unlocked.includes(id));
  assert.equal(Object.keys(readState(s).unlocked).filter(x=>/^CM-01[3-8]$/.test(x)).length,1);
 }
});
test('maxed and all-round attributes must belong to the same Player Career',()=>{
 const s=storage();syncCareerChallenges(s,career({attributes:attributes([99,70,70,70,70,70])}));
 assert.ok(readState(s).unlocked['CM-019']);assert.equal(readState(s).unlocked['CM-020'],undefined);
 syncCareerChallenges(s,career({attributes:attributes([70,99,70,70,70,70])}));assert.equal(readState(s).unlocked['CM-020'],undefined);
 assert.ok(syncCareerChallenges(s,career({attributes:attributes([99,99,90,90,90,90])})).unlocked.includes('CM-020'));
 assert.ok(readState(s).unlocked['CM-021']);
 for(const careerType of ['captain','team'])assert.deepEqual(syncCareerChallenges(storage(),career({careerType,attributes:attributes(Array(6).fill(99))})).unlocked,careerType==='captain'?['CM-047']:[]);
});
test('growth uses career baseline; lowest starting ties qualify, other attributes do not',()=>{
 const c=career({attributes:attributes([79,70,80,80,80,80]),development:{start:attributes([70,70,80,80,80,80])}}),s=storage();
 assert.equal(syncCareerChallenges(s,c).unlocked.includes('CM-022'),false);
 c.attributes.Passing=80;assert.ok(syncCareerChallenges(s,c).unlocked.includes('CM-022'));
 c.attributes.Tackling=95;assert.equal(syncCareerChallenges(s,c).unlocked.includes('CM-023'),false);
 c.attributes.Pace=85;assert.ok(syncCareerChallenges(s,c).unlocked.includes('CM-023'));
 assert.deepEqual(syncCareerChallenges(s,c).unlocked,[]);
});
test('missing baseline and invalid or missing ratings do not manufacture attribute awards',()=>{
 const c=career({attributes:{Passing:Infinity,Pace:NaN,Tackling:100}});
 assert.deepEqual(syncCareerChallenges(storage(),c).unlocked,['CM-001']);
 c.attributes=attributes(Array(6).fill(90));const got=syncCareerChallenges(storage(),c).unlocked;
 assert.equal(got.includes('CM-022'),false);assert.equal(got.includes('CM-023'),false);
});
test('career goals and assists unlock at exact thresholds including simulated and archived results',()=>{
 for(const [id,field,threshold] of [['CM-025','player',10],['CM-026','player',25],['CM-027','player',50],['CM-028','player',100],['CM-029','assist',25],['CM-030','assist',50]]){
  const s=storage(),c=career({history:[{reports:[report({simulated:true,goals:Array.from({length:threshold-1},()=>({club:0,[field]:'Felipe'}))})]}]});
  syncCareerChallenges(s,c);assert.equal(readState(s).unlocked[id],undefined);
  c.reports.push(report({goals:[{club:0,[field]:'Felipe'}]}));assert.ok(syncCareerChallenges(s,c).unlocked.includes(id));
  assert.deepEqual(syncCareerChallenges(s,c).unlocked,[]);
 }
});
test('appearances include substitutions and simulations but exclude unused players',()=>{
 for(const [id,threshold] of [['CM-031',15],['CM-032',30]]){
  const s=storage(),c=career({reports:Array.from({length:threshold-1},()=>report({simulated:true}))});
  c.reports.push(report({played:['Nelson']}));syncCareerChallenges(s,c);assert.equal(readState(s).unlocked[id],undefined);
  c.history.push({reports:[report({events:[{kind:'substitution',club:0,incoming:'Felipe'}]})]});assert.ok(syncCareerChallenges(s,c).unlocked.includes(id));
 }
});
test('career totals exclude own goals, opposition, teammates, and never combine different saves',()=>{
 const s=storage();
 const c=career({reports:[report({goals:Array.from({length:9},()=>({club:0,player:'Felipe'}))})]});
 syncCareerChallenges(s,c);syncCareerChallenges(s,structuredClone(c));assert.equal(readState(s).unlocked['CM-025'],undefined);
 c.reports.push(report({goals:[{club:0,player:'Felipe',ownGoal:true},{club:1,player:'Felipe'},{club:0,player:'Nelson'}]}));
 syncCareerChallenges(s,c);assert.equal(readState(s).unlocked['CM-025'],undefined);
 c.reports.push(report({played:[],goals:[{club:0,player:'Felipe'}]}));syncCareerChallenges(s,c);assert.equal(readState(s).unlocked['CM-025'],undefined);
});
test('captain creation and levels use leadership XP, not player XP',()=>{
 const c=captain([]),s=storage();c.xp=9999;
 assert.deepEqual(syncCareerChallenges(s,c).unlocked,['CM-047']);
 for(const [id,xp] of [['CM-053',400],['CM-054',900],['CM-055',1400],['CM-056',1900]]){
  c.captain.leadershipXp=xp-1;syncCareerChallenges(s,c);assert.equal(readState(s).unlocked[id],undefined);
  c.captain.leadershipXp=xp;assert.ok(syncCareerChallenges(s,c).unlocked.includes(id));
 }
 assert.deepEqual(syncCareerChallenges(s,c).unlocked,[]);
});
const ratedReport=(stars,extra={})=>report({individual:{stars},...extra});
test('rating awards require actual ratings and participation, with exact star thresholds',()=>{
 for(const [stars,expected] of [[3,[]],[3.5,['CM-005']],[4,['CM-005','CM-041']],[4.5,['CM-005','CM-041']],[5,['CM-005','CM-006','CM-041']],[null,[]],[Infinity,[]]]){
  const got=syncCareerChallenges(storage(),career({reports:[ratedReport(stars)]})).unlocked;
  assert.deepEqual(got.filter(id=>['CM-005','CM-006','CM-041'].includes(id)),expected);
 }
 for(const extra of [{played:[]},{simulated:true}]){
  const got=syncCareerChallenges(storage(),career({reports:[ratedReport(5,extra)]})).unlocked;
  assert.equal(got.includes('CM-006'),false);
 }
});
test('rating streak spans seasons in chronological order, skips nonappearances and breaks on unrated appearances',()=>{
 const c=career({history:[{season:1,reports:[ratedReport(4),ratedReport(5),ratedReport(4)]}],reports:[ratedReport(null,{played:[]}),ratedReport(4),ratedReport(4)]});
 assert.ok(syncCareerChallenges(storage(),c).unlocked.includes('CM-034'));
 for(const middle of [ratedReport(null),ratedReport(3.5),ratedReport(5,{simulated:true})]){
  c.reports=[middle,ratedReport(4),ratedReport(4)];assert.equal(syncCareerChallenges(storage(),c).unlocked.includes('CM-034'),false);
 }
});
test('Doing My Part excludes goals or assists anywhere in the fixture',()=>{
 for(const goal of [{club:0,player:'Felipe'},{club:0,assist:'Felipe',simulated:true}]){
  assert.equal(syncCareerChallenges(storage(),career({reports:[ratedReport(4,{goals:[goal]})]})).unlocked.includes('CM-041'),false);
 }
 assert.ok(syncCareerChallenges(storage(),career({reports:[ratedReport(4,{goals:[{club:1,player:'Felipe'}]})]})).unlocked.includes('CM-041'));
});
test('Football School requires completed sessions for all six distinct attributes',()=>{
 const labels=['Passing','Pace','Tackling','Finishing','Dribbling','Stamina'];
 const week={opportunities:labels.map((attribute,i)=>({id:String(i),attribute})),sessions:labels.map((_,i)=>session(String(i)))};
 const c=captain([week]),s=storage();week.sessions[5].status='canceled';
 syncCareerChallenges(s,c);assert.equal(readState(s).unlocked['CM-077'],undefined);
 week.sessions[5].status='completed';assert.ok(syncCareerChallenges(s,c).unlocked.includes('CM-077'));
});
test('Straight A Student requires three distinct personally led Excellent sessions in one week',()=>{
 const excellent=id=>session(id,{mode:'lead',result:{tier:'Excellent Session',simulated:false,changes:{}}});
 const c=captain([{sessions:[excellent('a'),excellent('b')]},{sessions:[excellent('c')]}]),s=storage();
 syncCareerChallenges(s,c);assert.equal(readState(s).unlocked['CM-080'],undefined);
 c.captain.training.weeks[0].sessions.push(excellent('a'));syncCareerChallenges(s,c);assert.equal(readState(s).unlocked['CM-080'],undefined);
 c.captain.training.weeks[0].sessions.push(excellent('d'));assert.ok(syncCareerChallenges(s,c).unlocked.includes('CM-080'));
});
const squadPlayer=(start,current)=>({development:{start:attributes(start)},attributes:attributes(current)});
test('squad growth thresholds use starting ratings, while teammate milestones exclude captain and unchanged ratings',()=>{
 const c=captain([]),s=storage();c.captain.development={captain:squadPlayer(Array(6).fill(70),[94,70,70,70,70,70]),a:squadPlayer(Array(6).fill(90),Array(6).fill(90))};
 syncCareerChallenges(s,c);assert.equal(readState(s).unlocked['CM-087'],undefined);assert.equal(readState(s).unlocked['CM-089'],undefined);
 c.captain.development.captain.attributes.Passing=95;assert.ok(syncCareerChallenges(s,c).unlocked.includes('CM-087'));
 c.captain.development.a.attributes.Passing=99;const got=syncCareerChallenges(s,c).unlocked;assert.ok(got.includes('CM-089'));assert.ok(got.includes('CM-090'));
 c.captain.development.captain.attributes.Pace=86;assert.ok(syncCareerChallenges(s,c).unlocked.includes('CM-088'));
});
test('Superstars needs five different improved teammates in one save, not five attributes',()=>{
 const c=captain([]),s=storage();c.captain.development={a:squadPlayer(Array(6).fill(70),Array(6).fill(90))};
 syncCareerChallenges(s,c);assert.equal(readState(s).unlocked['CM-091'],undefined);
 for(const id of ['b','c','d'])c.captain.development[id]=squadPlayer(Array(6).fill(70),[90,70,70,70,70,70]);
 syncCareerChallenges(s,c);assert.equal(readState(s).unlocked['CM-091'],undefined);
 c.captain.development.e=squadPlayer(Array(6).fill(70),[90,70,70,70,70,70]);assert.ok(syncCareerChallenges(s,c).unlocked.includes('CM-091'));
 assert.deepEqual(syncCareerChallenges(s,c).unlocked,[]);
});
const recognition=(extra={})=>({status:'awarded',season:1,round:0,captainId:'captain',nominees:[{playerId:'tbfc:1',name:'Sean'}],award:{recipientId:'tbfc:1',before:9,after:10,adjustment:1},...extra});
test('recognition awards use saved recipient, match report, and Vibe snapshot',()=>{
 const c=captain([]),s=storage();c.season=1;c.captain.recognition=[recognition()];c.reports=[report({played:['Sean'],score:[0,1]})];
 const got=syncCareerChallenges(s,c).unlocked;
 for(const id of ['CM-097','CM-098','CM-099','CM-100','CM-102','CM-103'])assert.ok(got.includes(id),id);
 assert.deepEqual(syncCareerChallenges(s,c).unlocked,[]);
});
test('pending, skipped, and self-recognition do not earn recognition challenges',()=>{
 for(const entry of [recognition({status:'pending'}),recognition({status:'skipped'}),recognition({award:{recipientId:'captain',before:9,after:10,adjustment:1}})]){
  const c=captain([]);c.captain.recognition=[entry];assert.deepEqual(syncCareerChallenges(storage(),c).unlocked,['CM-047']);
 }
});
test('recognition needs original report for stats and defeat; assists exclude no-contribution award',()=>{
 const c=captain([]);c.season=2;c.captain.recognition=[recognition()];
 let got=syncCareerChallenges(storage(),c).unlocked;assert.equal(got.includes('CM-098'),false);assert.equal(got.includes('CM-100'),false);
 c.history=[{season:1,reports:[report({played:['Sean'],score:[1,1],pens:[2,3],goals:[{club:0,player:'Felipe',assist:'Sean'}]})]}];
 got=syncCareerChallenges(storage(),c).unlocked;assert.equal(got.includes('CM-098'),false);assert.ok(got.includes('CM-100'));
 c.history[0].reports[0].pens=[3,2];assert.equal(syncCareerChallenges(storage(),c).unlocked.includes('CM-100'),false);
});
test('recognition Vibe challenges require historical thresholds, not current Vibe or old scale',()=>{
 for(const [before,after,adjustment,frustrated,promoted] of [[7,8,1,true,false],[12,13,1,false,true],[15,15,0,false,false],[70,80,10,false,false],[9,10,0,true,false]]){
  const c=captain([]);c.captain.recognition=[recognition({award:{recipientId:'tbfc:1',before,after,adjustment}})];
  const got=syncCareerChallenges(storage(),c).unlocked;assert.equal(got.includes('CM-102'),frustrated);assert.equal(got.includes('CM-103'),promoted);
 }
});
test('live career match awards require correct mode, participant, and nonsimulated goals',()=>{
 const r=report({mode:'burner',simulated:false,score:[2,1],goals:[{club:0,player:'Felipe',minute:30}],events:[{kind:'substitution',club:0,incoming:'Felipe',minute:20}]});
 for(const [type,expected] of [['player',['CM-037','CM-040','CM-042','CM-111']],['captain',['CM-051','CM-125','CM-131','CM-111']]]){
  const c=career({careerType:type,reports:[r]});const got=syncCareerChallenges(storage(),c).unlocked;
  for(const id of expected)assert.ok(got.includes(id),id);
 }
 for(const changes of [{mode:'team'},{simulated:true},{played:[]}]){
  const got=syncCareerChallenges(storage(),career({reports:[{...r,...changes}]})).unlocked;
  assert.equal(got.includes('CM-037'),false);assert.equal(got.includes('CM-040'),false);
 }
 const got=syncCareerChallenges(storage(),career({reports:[{...r,goals:[{...r.goals[0],simulated:true}]}]})).unlocked;
 assert.equal(got.includes('CM-040'),false);
});
test('substitute scoring requires a later goal and own-team incoming substitution',()=>{
 for(const [minute,club,qualifies] of [[20,0,false],[19,0,false],[21,0,true],[21,1,false]]){
  const c=career({reports:[report({goals:[{club:0,player:'Felipe',minute}],events:[{kind:'substitution',club,incoming:'Felipe',minute:20}]})]});
  assert.equal(syncCareerChallenges(storage(),c).unlocked.includes('CM-042'),qualifies);
 }
});
test('simulated captain wins include shootouts but do not grant live awards; playoffs are not league wins',()=>{
 const c=captain([]);c.reports=Array.from({length:6},()=>report());
 c.reports.push(report({mode:'sim',simulated:true,score:[1,1],pens:[4,3]}));
 const got=syncCareerChallenges(storage(),c).unlocked;
 assert.ok(got.includes('CM-052'));assert.equal(got.includes('CM-051'),false);assert.equal(got.includes('CM-111'),false);
 c.reports[6].score=[2,1];assert.equal(syncCareerChallenges(storage(),c).unlocked.includes('CM-111'),false);
 c.history=[{season:1,reports:[report({score:[1,0]})]}];assert.ok(syncCareerChallenges(storage(),c).unlocked.includes('CM-111'));
});
