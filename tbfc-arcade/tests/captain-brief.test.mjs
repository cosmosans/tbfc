import test from 'node:test';
import assert from 'node:assert/strict';
import {createCareer} from '../src/careerSeason.ts';
import {ensureCaptainBrief,previewCaptainBrief,briefingContext,championshipStakes} from '../src/captainBrief.ts';
const roster=['Meghan','Pam','Jan','Mandy','Jeremy','Chris','Sean','Stubbs','José','Steven','Daniel','Nelson','Nadia'];
const women=new Set(['Meghan','Pam','Jan','Mandy','Nadia']);
function career(player='Daniel'){const c=createCareer(player,'beginnerLeague',17,roster,women,6,false,'player');c.day=5;return c;}
const report=(score=[2,1])=>({score,goals:[],shots:[0,0],played:['Daniel'],simulated:false});
test('Player Matchday only; deterministic, bounded and independent of game RNG',()=>{
 const c=career(), seed=c.seed;c.day=4;assert.equal(ensureCaptainBrief(c),false);c.day=5;
 assert.equal(ensureCaptainBrief(c),true);assert.equal(c.seed,seed);assert.equal(c.captainBrief.captain,'Steven');
 assert.match(c.captainBrief.text,/first time|new to us/i);assert.equal(ensureCaptainBrief(c),false);
 const loaded=JSON.parse(JSON.stringify(c));assert.equal(ensureCaptainBrief(loaded),false);assert.deepEqual(c.captainBrief,loaded.captainBrief);
 assert.ok(JSON.stringify(c.captainBrief).length<2000);
 const manager=career();manager.careerType='team';assert.equal(ensureCaptainBrief(manager),false);
 c.reports.push(report());assert.equal(ensureCaptainBrief(c),false);
});
test('Steven does not address himself and an absent captain does not promise to play',()=>{
 const c=career('Steven');c.week.events=[{name:'Steven',day:5,answer:'No',message:''}];
 const p=previewCaptainBrief(c);assert.equal(p.context.captainPresent,false);assert.ok(!p.selected.some(s=>['debut','potm','hat-trick'].includes(s.profile)));assert.doesNotMatch(p.text,/See you out there|Steven,/);
});
test('historical club mapping, orientation, shootout outcome, duplicate and future exclusion',()=>{
 const c=career();const opponent=c.schedule[0].find(g=>g.a===0||g.b===0);const id=c.leagueClubs[opponent.a||opponent.b];
 const old={season:0,division:c.division,place:2,points:0,leagueClubs:[0,99,id],schedule:[[{a:2,b:0,score:[1,3]}]],reports:[report([3,1])]};
 c.history=[old,structuredClone(old)];const ctx=briefingContext(c);assert.equal(ctx.meetings.length,1);assert.equal(ctx.goalsFor,3);assert.equal(ctx.goalsAgainst,1);assert.equal(ctx.wins,1);
 old.schedule[0][0].score=[2,2];old.schedule[0][0].pens=[3,4];assert.equal(briefingContext(c).wins,1);
 old.schedule[0][0].score=undefined;c.history=[old];assert.equal(briefingContext(c).meetings.length,0);
});
test('availability uses resolved votes, Late remains available, keeper is conditional',()=>{
 const c=career();c.week.events=roster.slice(0,8).map(name=>({name,day:5,answer:'Yes',message:''}));c.week.events.push({name:'Sean',day:5,answer:'Late',message:''});
 const p=previewCaptainBrief(c);assert.equal(p.context.bench,1);assert.ok(p.context.available.includes('Sean'));assert.ok(p.selected.some(s=>s.profile==='short-bench'));
 const seed=c.seed;ensureCaptainBrief(c);const before=c.captainBrief.signature;c.week.events.push({name:'Nadia',day:5,answer:'Yes',message:''});assert.equal(ensureCaptainBrief(c),true);assert.equal(c.seed,seed);assert.notEqual(c.captainBrief.signature,before);
});
test('personal praise requires recorded human performance; poor games stay supportive',()=>{
 const c=career();c.round=1;const g=c.schedule[0].find(g=>g.a===0||g.b===0);g.score=[3,1];const r=report();r.individual={stars:4,minutes:30,stats:{Goals:3},changes:{}};c.reports=[r];
 assert.ok(previewCaptainBrief(c).selected.some(s=>s.profile==='hat-trick'));
 r.simulated=true;assert.ok(!previewCaptainBrief(c).selected.some(s=>s.profile==='hat-trick'));
 r.simulated=false;r.individual.stars=1;r.individual.stats.Goals=0;assert.ok(previewCaptainBrief(c).selected.some(s=>s.profile==='poor-game'));
 r.individual.minutes=2;assert.equal(briefingContext(c).personal,undefined);
});
test('standings guarantees conservatively treat ties as uncertain',()=>{
 const c=career();c.round=5;c.reports=Array.from({length:5},()=>report());c.schedule=Array.from({length:6},()=>[]);c.schedule[0]=[{a:0,b:1,score:[1,0]},{a:2,b:3,score:[1,0]},{a:4,b:5,score:[1,0]}];
 c.schedule[5]=[{a:0,b:1},{a:2,b:3},{a:4,b:5}];
 assert.equal(championshipStakes(c).secured,false);assert.equal(championshipStakes(c,true).secured,true);
 c.schedule[0]=[{a:0,b:5,score:[0,0]},{a:1,b:2,score:[0,0]},{a:3,b:4,score:[0,0]}];
 assert.equal(championshipStakes(c).eliminated,false);
});
test('varied messages stay concise and contain no unresolved interpolation',()=>{
 for(let seed=1;seed<=80;seed++){
  const c=career();c.id=`career-${seed}`;const p=previewCaptainBrief(c);assert.ok(p.text.split(/\s+/).length<=120);assert.doesNotMatch(p.text,/[{}]|undefined|NaN/);assert.ok(p.variantCount>=80);
 }
});
test('elimination requires four rivals strictly beyond the maximum; finalists get correct stakes',()=>{
 const c=career();c.round=5;c.reports=Array.from({length:5},()=>report());c.schedule=Array.from({length:6},()=>[]);
 c.schedule[0]=[{a:0,b:5,score:[0,1]},{a:1,b:2,score:[1,0]},{a:3,b:4,score:[1,0]}];
 c.schedule[1]=[{a:0,b:2,score:[0,1]},{a:1,b:4,score:[0,1]},{a:3,b:5,score:[0,1]}];
 c.schedule[2]=[{a:0,b:1,score:[0,1]},{a:2,b:3,score:[1,0]},{a:4,b:5,score:[1,0]}];
 c.schedule[5]=[{a:0,b:5},{a:1,b:2},{a:3,b:4}];
 assert.equal(championshipStakes(c).eliminated,true);
 assert.ok(previewCaptainBrief(c).selected.some(s=>s.profile==='eliminated'));
 c.round=7;c.schedule[7]=[{a:0,b:1},{a:2,b:3},{a:4,b:5}];
 assert.ok(previewCaptainBrief(c).selected.some(s=>s.profile==='final'));
 c.schedule[7]=[{a:2,b:1},{a:0,b:3},{a:4,b:5}];
 assert.ok(previewCaptainBrief(c).selected.some(s=>s.profile==='placement'));
});
test('new fixtures vary routine phrases and retain only bounded recent selections',()=>{
 const c=career();ensureCaptainBrief(c);const old=c.captainBrief.selections;
 c.round=1;ensureCaptainBrief(c);
 for(const id of c.captainBrief.selections.filter(id=>id.startsWith('hello:')||id.startsWith('sign-off:')))assert.ok(!old.includes(id));
 c.briefRecent=Array.from({length:100},(_,i)=>`old:${i}`);c.round=2;ensureCaptainBrief(c);assert.ok(c.briefRecent.length<=28);
});

test('older saved wording refreshes once without changing fixture or gameplay RNG',()=>{
 const c=career();ensureCaptainBrief(c);const seed=c.seed,fixture=c.captainBrief.fixtureId;
 c.captainBrief.signature='previous-wording';c.captainBrief.text='Old brief';
 assert.equal(ensureCaptainBrief(c),true);assert.notEqual(c.captainBrief.text,'Old brief');
 assert.equal(c.captainBrief.fixtureId,fixture);assert.equal(c.seed,seed);
 assert.equal(ensureCaptainBrief(c),false);
});
