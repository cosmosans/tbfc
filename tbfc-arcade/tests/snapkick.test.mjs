import test from 'node:test';
import assert from 'node:assert/strict';
import {createCareer,finishRound,nextWeek,restoreSnapkickPosts,clearWeeklyChat,trimWeeklyChat} from '../src/careerSeason.ts';
import {snapkickContext,publishSnapkick,registerSnapkickAssets,snapkickId} from '../src/snapkick.ts';
import {captionProfiles,eligibleCaptions,graphicTemplate} from '../src/snapkickCaptions.ts';
import {snapkickPost} from '../src/snapkickPost.ts';
import {loadSlot,saveSlot} from '../src/careerStore.ts';
const roster='Meghan Pam Jan Mandy Jeremy Chris Sean Stubbs José Steven Daniel Nelson Nadia'.split(' ');
const women=new Set(['Meghan','Pam','Jan','Mandy','Nadia']);
const ratings=[3,3,3,3,3,3];
const make=(careerType='player')=>{const c=createCareer('Chris','beginnerLeague',123,roster,women,6,true,careerType);c.id='snapkick-test';c.day=5;return c;};
const report=(score=[2,1],goals=[])=>({score,goals,shots:[4,4],played:roster,simulated:false,mode:'team'});
const goal=(minute,club=0,player='Chris',ownGoal=false)=>({minute,club,player,ownGoal});
const meta={date:'Thu, Mar 4',publishedAt:'2027-03-04',seasonLabel:'Spring 2027',stage:'League · Week 1'};
const settle=(c,r)=>{finishRound(c,r,ratings);return c.snapkickPosts[snapkickId(c)];};

test('both career types and every participation mode publish exactly one finalized post',()=>{
 for(const type of ['player','team'])for(const mode of ['burner','team','sim']){
  const c=make(type),r={...report(),mode,simulated:mode==='sim'};
  assert.equal(publishSnapkick(c,r,meta),undefined);
  const p=settle(c,r),before=JSON.stringify(p),seed=c.seed;
  assert.equal(p.author,'Chris');assert.equal(p.publishedAt,'2027-03-04');
  assert.equal(publishSnapkick(c,r,meta),p);assert.equal(c.seed,seed);
  assert.equal(JSON.stringify(p),before);assert.equal(Object.keys(c.snapkickPosts).length,1);
  assert.throws(()=>finishRound(c,r,ratings));
 }
});
test('away fixtures use actual home-away names, scores and shootout scores',()=>{
 const c=make(),g=c.schedule[0].find(g=>!g.a||!g.b);
 [g.a,g.b]=[g.b,g.a];assert.equal(g.b,0);
 const p=settle(c,report([5,2]));
 assert.equal(p.away.name,'Turf Burners FC');assert.deepEqual(p.score,[2,5]);
 assert.match(p.svg,/2 – 5/);assert.equal(p.template,'thriller');
 const c2=make(),g2=c2.schedule[0].find(g=>!g.a||!g.b);
 [g2.a,g2.b]=[g2.b,g2.a];g2.requiresWinner=true;
 const r=report([1,1]);r.kicks=Array.from({length:6},(_,i)=>({side:i%2,scored:i%2===0}));
 const p2=settle(c2,r);
 assert.deepEqual(p2.pens,[r.pens[1],r.pens[0]]);assert.match(p2.svg,/ON PENALTIES/);
 assert.doesNotMatch(p2.caption,/three points/i);
});
test('comeback and late winner require a complete, consistent event log',()=>{
 const c=make();
 const r=report([2,1],[goal(5,1,'Rival'),goal(35),goal(48,0,'José')]);
 assert.equal(snapkickContext(c,r).comeback,true);assert.equal(snapkickContext(c,r).lateWinner,true);
 assert.equal(settle(c,r).template,'comeback');
 const partial=snapkickContext(make(),report([2,1],[goal(5,1,'Rival'),goal(48)]));
 assert.equal(partial.completeGoals,false);assert.equal(partial.comeback,false);assert.equal(partial.hatTrick,undefined);
});
test('own goals never earn a hat trick or a first goal; first goals inspect prior seasons',()=>{
 const c=make(),r=report([3,0],[goal(5),goal(10),goal(15,0,'Chris',true)]);
 assert.equal(snapkickContext(c,r).hatTrick,undefined);
 const onlyOwn=snapkickContext(c,report([1,0],[goal(5,0,'Chris',true)]));
 assert.equal(onlyOwn.firstGoal,undefined);
 c.history.push({season:0,reports:[report([1,0],[goal(10)])]});
 assert.equal(snapkickContext(c,report([1,0],[goal(20)])).firstGoal,undefined);
});
test('hat tricks in defeats use supportive loss copy and four goals are not called three',()=>{
 const r=report([3,4],[goal(1),goal(2),goal(3),...Array.from({length:4},(_,i)=>goal(4+i,1,'Rival'))]);
 const p=settle(make(),r);assert.match(p.captionId,/hat-trick-loss/);assert.doesNotMatch(p.headline,/VICTORY|THREE POINTS|JOB DONE/);
 assert.equal(snapkickContext(make(),report([4,0],[goal(1),goal(2),goal(3),goal(4)])).hatTrick,undefined);
});
test('championship requires winning the actual final, and does not assert optional promotion',()=>{
 const c=make();c.schedule[6]=[{a:0,b:1},{a:2,b:3},{a:4,b:5}];c.round=7;c.reports=Array.from({length:7},()=>report());
 c.schedule[7]=[{a:0,b:1,requiresWinner:true},{a:2,b:3},{a:4,b:5}];
 const r=report([2,0]);const p=settle(c,r);
 assert.equal(p.template,'championship');assert.equal(p.headline,'CHAMPIONS');
 assert.equal(snapkickContext(c,r).promotion,false);
 c.schedule[7]=[{a:2,b:3},{a:0,b:1},{a:4,b:5}];
 assert.equal(snapkickContext(c,r).championship,false);
});
test('caption registry has eligible, interpolatable copy for every outcome',()=>{
 assert.equal(new Set(captionProfiles.map(p=>p.id)).size,captionProfiles.length);
 for(let a=0;a<8;a++)for(let b=0;b<8;b++){
  const context=snapkickContext(make(),report([a,b])),profiles=eligibleCaptions(context);
  assert.ok(profiles.length);assert.ok(profiles.every(p=>p.results.includes(context.result)));
  if(a<b)assert.ok(['defeat','thriller'].includes(graphicTemplate(context)));
 }
 const c=make();c.round=6;const context=snapkickContext(c,report([2,1]));
 assert.ok(eligibleCaptions(context).flatMap(p=>p.phrases).every(p=>!/three points/i.test(p)));
});
test('weekly feed stays bounded across five full seasons and legacy upgrades are idempotent',()=>{
 const c=make();
 for(let i=0;i<40;i++){
  c.day=5;settle(c,report([3,0]));nextWeek(c,roster,women,true);
 }
 assert.equal(Object.keys(c.snapkickPosts).length,1);assert.equal(c.chat.length,1);
 assert.equal(c.chat.filter(e=>e.name==='Full Time').length,1);
 const first=JSON.stringify(Object.values(c.snapkickPosts)[0]);
 assert.equal(restoreSnapkickPosts(c),false);assert.equal(JSON.stringify(Object.values(c.snapkickPosts)[0]),first);
 delete c.snapkickPosts;delete c.snapkickAssets;
 assert.equal(restoreSnapkickPosts(c),true);assert.equal(Object.keys(c.snapkickPosts).length,1);
 assert.equal(restoreSnapkickPosts(c),false);
});
test('saved post copy, SVG and asset bytes survive reloads and registry updates',()=>{
 const bytes='data:image/png;base64,YQ==';
 registerSnapkickAssets({crests:{'Turf Burners FC':bytes},portrait:bytes});
 const c=make(),p=settle(c,report()),saved=JSON.stringify(p);
 assert.equal(Object.keys(c.snapkickAssets).length,1);
 const storage=new Map(),previous=globalThis.localStorage;
 globalThis.localStorage={getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)};
 try{
  saveSlot(0,c);
  registerSnapkickAssets({crests:{},portrait:''});
  const loaded=loadSlot(0);assert.equal(restoreSnapkickPosts(loaded),false);
  assert.equal(JSON.stringify(loaded.snapkickPosts[p.id]),saved);assert.deepEqual(loaded.snapkickAssets,c.snapkickAssets);
  const html=snapkickPost(loaded.snapkickPosts[p.id],loaded.snapkickAssets);
  assert.match(html,/data:image\/png;base64,YQ==/);assert.match(html,/>snapkick</);
  assert.doesNotMatch(html,/<button/);assert.match(html,/Fictional snapkick engagement/);
 }finally{globalThis.localStorage=previous;}
});
test('stable identifiers produce repeatable content without consuming career randomness',()=>{
 const a=make(),b=make();const p=settle(a,report()),q=settle(b,report());
 assert.deepEqual(p,q);assert.equal(a.seed,b.seed);
 assert.ok(p.engagement.likes>=8&&p.engagement.likes<=35);
 assert.ok(p.engagement.views>=p.engagement.likes*3);assert.ok(p.hashtags.length<=2);
 assert.equal(p.caption.includes('{'),false);
});

test('kickoff discards the weekly feed and does not restore old posts',()=>{
 const c=make();settle(c,report());nextWeek(c,roster,women);
 clearWeeklyChat(c);
 assert.deepEqual(c.chat,[]);assert.deepEqual(c.snapkickAssets,{});
 assert.equal(c.reaction,'');assert.equal(c.week.events.some(e=>e.message),false);
 restoreSnapkickPosts(c);
 assert.deepEqual(c.snapkickPosts,{});
 c.day=5;settle(c,report());nextWeek(c,roster,women);
 assert.equal(c.chat.length,1);assert.equal(Object.keys(c.snapkickPosts).length,1);
});
test('legacy feed cleanup drops old posts, conversation and unused image bytes',()=>{
 const c=make(),p=settle(c,report());
 c.snapkickPosts.old={...p,id:'old',season:0};
 c.snapkickAssets.unused='large obsolete artwork';
 c.chat=[{name:'Chris',text:'old',date:'old'},{name:'Full Time',text:'latest reaction',date:p.date}];
 trimWeeklyChat(c);
 assert.deepEqual(Object.keys(c.snapkickPosts),[p.id]);
 assert.equal(c.chat.length,1);assert.equal('unused' in c.snapkickAssets,false);
});
