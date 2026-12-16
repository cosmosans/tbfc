import test from 'node:test';
import assert from 'node:assert/strict';
import {createCareer} from '../src/careerSeason.ts';
import {bios} from '../src/lineupRoles.ts';
import {syncCaptainInbox,respondToInbox,settleCaptainInbox,inboxCommitments,inboxUnread,markCaptainMessagesRead} from '../src/captainInbox.ts';
import {captainInboxView} from '../src/captainInboxView.ts';
import {initializeVibes} from '../src/captainVibe.ts';
const create=()=>createCareer('Pam','beginnerLeague',42,Object.keys(bios),new Set(['Meghan','Pam','Jan','Mandy','Nadia']),6,true,'captain');
function request() {
 const c=create(); c.round=2;c.reports=[{played:['Pam']},{played:['Pam']}];
 c.week.events=[{name:'Jan',day:-1,answer:'Yes',message:"I'm in!"}];syncCaptainInbox(c);
 initializeVibes(c);
 return {c,item:c.captain.inbox.items.find(i=>i.kind==='opportunity')};
}
test('catch-up shows only revealed events, never the captain, and reloads are idempotent',()=>{
 const c=create();c.week.events=[{name:'Pam',day:-8,answer:'Yes',message:''},{name:'Jan',day:-1,answer:'Yes',message:'Yes!'},{name:'Meghan',day:4,answer:'No',message:'Unavailable.'}];
 assert.equal(syncCaptainInbox(c),true);assert.equal(c.captain.inbox.items.length,1);
 const restored=JSON.parse(JSON.stringify(c));assert.equal(syncCaptainInbox(restored),false);
 assert.equal(inboxUnread(restored),1);assert.equal(restored.captain.inbox.items[0].playerId,'tbfc:'+bios.Jan[0]);
});
test('previewing preserves unread state; explicit selection reads one thread and Y reads the rest',()=>{
 const c=create();
 c.week.events=[{name:'Jan',day:-1,answer:'Yes',message:'Jan here.'},{name:'Meghan',day:-1,answer:'Yes',message:'Meghan here.'}];
 syncCaptainInbox(c);
 const jan='tbfc:'+bios.Jan[0];
 assert.equal(inboxUnread(c),2);
 assert.match(captainInboxView(c,jan,()=>''),/Jan here/);
 assert.equal(inboxUnread(c),2);
 assert.equal(markCaptainMessagesRead(c,jan),true);
 assert.equal(inboxUnread(c),1);
 assert.equal(markCaptainMessagesRead(c,jan),false);
 assert.equal(markCaptainMessagesRead(c),true);
 assert.equal(inboxUnread(c),0);
 assert.equal(markCaptainMessagesRead(c),false);
});
test('requests require two missed matches and current confirmation; growth context uses recorded evidence',()=>{
 const {c,item}=request();assert.ok(item);assert.match(item.text,/Pam/);
 assert.equal(c.captain.inbox.items.filter(i=>i.kind==='opportunity').length,1);
 c.week.events.push({name:'Jan',day:-1,answer:'No',message:'Change of plans'});
 assert.equal(respondToInbox(c,item.id,'accept'),false);
 assert.equal(respondToInbox(c,item.id,'decline'),true);
});
test('a promise is not a reward and resolves once from actual participation in live or simulated reports',()=>{
 for(const simulated of [false,true]){
 const {c,item}=request();const xp=c.captain.leadershipXp;
 assert.equal(respondToInbox(c,item.id,'accept'),true);assert.equal(inboxCommitments(c).length,1);
 assert.equal(respondToInbox(c,item.id,'accept'),false);
 const report={played:['Jan'],simulated,squadGrowth:{}};
 settleCaptainInbox(c,report);assert.equal(item.outcome,'fulfilled');assert.equal(inboxCommitments(c).length,0);
 assert.equal(c.captain.vibes[item.playerId].score,12);
 const snapshot=JSON.stringify(c);settleCaptainInbox(c,report);assert.equal(JSON.stringify(c),snapshot);
 assert.equal(c.captain.leadershipXp,xp);
 }
});
test('unavailable players excuse promises; an available unplayed player gets a factual follow-up',()=>{
 for(const unavailable of [false,true]){
 const {c,item}=request();respondToInbox(c,item.id,'accept');
 if(unavailable)c.week.events.push({name:'Jan',day:5,answer:'No',message:'Unavailable'});
 settleCaptainInbox(c,{played:[],squadGrowth:{}});
 assert.equal(item.outcome,unavailable?'excused':'unfulfilled');assert.equal(item.read,false);
 assert.equal(c.captain.vibes[item.playerId].score,unavailable?11:9);
 }
});
test('unanswered requests expire and cannot be accepted after the fixture',()=>{
 const {c,item}=request();settleCaptainInbox(c,{played:[],squadGrowth:{}});
 assert.equal(item.outcome,'expired');assert.equal(respondToInbox(c,item.id,'accept'),false);
 assert.equal(c.captain.vibes[item.playerId].score,10);
});
test('recognition comes only from earned notches, excludes the captain, and cannot award XP or duplicate',()=>{
 const c=create();const changes={Passing:{before:60,after:61,earned:2}};
 const report={played:['Jan','Pam'],squadGrowth:{Jan:{changes},Pam:{changes},Meghan:{changes:{Passing:{before:60,after:60,earned:0}}}}};
 settleCaptainInbox(c,report);const item=c.captain.inbox.items[0];
 assert.equal(c.captain.inbox.items.length,1);assert.match(item.text,/\+2 Passing/);
 assert.equal(respondToInbox(c,item.id,'encourage'),true);
 assert.equal(respondToInbox(c,item.id,'encourage'),false);assert.equal(c.captain.leadershipXp,0);
 settleCaptainInbox(c,report);assert.equal(c.captain.inbox.items.length,1);
});
test('Player Career stays untouched',()=>{
 const c={careerType:'player'};assert.equal(syncCaptainInbox(c),false);settleCaptainInbox(c,{played:[]});assert.deepEqual(c,{careerType:'player'});
});

test('normal career persistence retains replies and commitments without replaying arrivals',async()=>{
 const {loadSlot,saveSlot}=await import('../src/careerStore.ts');
 const storage=new Map();
 globalThis.localStorage={getItem:key=>storage.get(key)??null,setItem:(key,value)=>storage.set(key,value),removeItem:key=>storage.delete(key)};
 const {c,item}=request();respondToInbox(c,item.id,'accept');saveSlot(0,c);
 const restored=loadSlot(0);
 assert.equal(inboxCommitments(restored).length,1);
 assert.equal(restored.captain.inbox.items.find(i=>i.id===item.id).reply,item.reply);
 const count=restored.captain.inbox.items.length;
 syncCaptainInbox(restored);assert.equal(restored.captain.inbox.items.length,count);
});

test('private chat roster always lists fifteen teammates in jersey order, unchanged by reading',()=>{
 const {c,item}=request();
 const ids=html=>[...html.matchAll(/data-action="inbox-player-(\d+)"/g)].map(m=>Number(m[1]));
 const before=ids(captainInboxView(c,item.playerId,()=>''));
 assert.equal(before.length,15);
 assert.ok(!before.includes(bios.Pam[0]));
 assert.deepEqual(before,[...before].sort((a,b)=>a-b));
 markCaptainMessagesRead(c,item.playerId);
 assert.deepEqual(ids(captainInboxView(c,item.playerId,()=>'')),before);
 c.captain.inbox.items=[];
 assert.deepEqual(ids(captainInboxView(c,item.playerId,()=>'')),before);
});
