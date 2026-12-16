import test from 'node:test';
import assert from 'node:assert/strict';
import {seasonChallenges} from '../src/achievements/careerSeasons.ts';
import {syncCareerChallenges} from '../src/achievements/career.ts';
import {emptyState,readState} from '../src/achievements/engine.ts';
const game=(a,b,score=[1,0])=>({a,b,score});
const season=(number=1)=>({season:number,division:'beginnerLeague',place:1,points:0,schedule:Array.from({length:8},()=>[game(0,1),game(2,3),game(4,5)]),reports:Array.from({length:8},()=>({score:[1,0],goals:[],played:[],simulated:true,mode:'sim'}))});
const career=(extra={})=>({careerType:'player',player:'Felipe',season:1,history:[],xp:0,...season(),...extra});
test('title and playoff win unlock at saved final, not before or from consolation placement',()=>{
 const c=career();assert.ok(seasonChallenges(c,emptyState()).includes('CM-113'));
 c.reports.pop();assert.equal(seasonChallenges(c,emptyState()).includes('CM-113'),false);assert.ok(seasonChallenges(c,emptyState()).includes('CM-118'));
 c.schedule[6]=[game(1,2),game(3,4),game(0,5)];c.schedule[7]=[game(1,3),game(2,4),game(0,5)];c.reports.push(season().reports[0]);
 assert.equal(seasonChallenges(c,emptyState()).includes('CM-113'),false);assert.equal(seasonChallenges(c,emptyState()).includes('CM-118'),false);
});
test('final winner respects home/away and shootouts; tied unresolved final is no title',()=>{
 const c=career();c.schedule[7][0]=game(1,0,[1,1]);
 assert.equal(seasonChallenges(c,emptyState()).includes('CM-113'),false);
 c.schedule[7][0].pens=[3,4];assert.ok(seasonChallenges(c,emptyState()).includes('CM-113'));
 c.schedule[7][0].pens=[4,3];assert.equal(seasonChallenges(c,emptyState()).includes('CM-113'),false);
});
test('consecutive titles need neighboring seasons; long haul counts distinct completed seasons',()=>{
 const c=career({season:5,history:[season(1),season(3)]});assert.equal(seasonChallenges(c,emptyState()).includes('CM-114'),false);
 c.history.push(season(4));assert.ok(seasonChallenges(c,emptyState()).includes('CM-114'));
 c.history.push(season(1));assert.equal(seasonChallenges(c,emptyState()).includes('CM-120'),false);
 c.history.push(season(2));assert.ok(seasonChallenges(c,emptyState()).includes('CM-120'));
});
test('turnaround uses halfway standings and the top-four title qualification cutoff',()=>{
 const c=career();
 // Three losses put Burners below four clubs after three league matches.
 c.schedule[0]=[game(0,1,[0,1]),game(2,3),game(4,5)];
 c.schedule[1]=[game(0,2,[0,1]),game(3,4),game(5,1)];
 c.schedule[2]=[game(0,3,[0,1]),game(4,1),game(2,5)];
 assert.ok(seasonChallenges(c,emptyState()).includes('CM-117'));
 for(let i=0;i<3;i++)c.schedule[i][0].score=[3,0];
 assert.equal(seasonChallenges(c,emptyState()).includes('CM-117'),false);
});
test('special captain titles inspect entire season and only that season training',()=>{
 const c=career({careerType:'captain',captain:{training:{weeks:[{season:2,sessions:[{completed:true,mode:'lead'}]}]}}});
 let got=seasonChallenges(c,emptyState());assert.ok(got.includes('CM-124'));assert.ok(got.includes('CM-128'));
 c.reports[0].goals=[{club:0,player:'Felipe'}];assert.equal(seasonChallenges(c,emptyState()).includes('CM-128'),false);
 c.reports[0].simulatedFrom=20;assert.equal(seasonChallenges(c,emptyState()).includes('CM-124'),false);
 delete c.reports[0].simulatedFrom;c.captain.training.weeks.push({season:1,sessions:[{completed:true,mode:'lead'}]});assert.equal(seasonChallenges(c,emptyState()).includes('CM-124'),false);
 c.captain.training.weeks[1].sessions[0].mode='delegate';assert.ok(seasonChallenges(c,emptyState()).includes('CM-124'));
});
test('both armbands persists evidence across saves, in either order, without duplicate awards',()=>{
 for(const order of [['player','captain'],['captain','player']]){
  const data=new Map(),s={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
  const a=career({careerType:order[0]}),b=career({careerType:order[1]});
  assert.equal(syncCareerChallenges(s,a).unlocked.includes('CM-122'),false);
  assert.ok(syncCareerChallenges(s,b).unlocked.includes('CM-122'));
  const before=JSON.stringify(readState(s));assert.deepEqual(syncCareerChallenges(s,b).unlocked,[]);assert.equal(JSON.stringify(readState(s)),before);
 }
});
