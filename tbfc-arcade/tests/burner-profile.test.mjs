import test from 'node:test';
import assert from 'node:assert/strict';
import { createCareer, simulateMatch, finishRound } from '../src/careerSeason.ts';
import { bios } from '../src/lineupRoles.ts';
import { emptyEvidence } from '../src/careerPerformance.ts';
import { initializeVibes } from '../src/captainVibe.ts';
import { burnerMatches, burnerAttributeSeries, burnerSeasonSummary, snapshotCaptainAttendance } from '../src/burnerProfileData.ts';
const create = () => createCareer('Pam','beginnerLeague',42,Object.keys(bios),new Set(['Meghan','Pam','Jan','Mandy','Nadia']),6,true,'captain');
const report = extra => ({score:[2,1],shots:[3,2],goals:[{club:0,player:'Steven',minute:12},{club:0,player:'Jan',assist:'Steven',minute:20},{club:1,player:'Steven',minute:23}],played:['Pam','Steven'],simulated:false, ...extra});
const player = c => c.captain.development[`tbfc:${bios.Steven[0]}`];

test('profile reads archived and current records without changing saves or assigning invented grades',()=>{
  const c=create(),p=player(c);
  c.history=[{season:1,reports:[report({simulated:true})]}];c.season=2;
  c.reports=[report({squadEvidence:{Steven:{...emptyEvidence(),minutes:27,positionMinutes:{RW:20,ST:7}}}})];
  const before=JSON.stringify(c),rows=burnerMatches(c,p),summary=burnerSeasonSummary(c,p);
  assert.equal(rows.length,2);assert.equal(rows[0].season,1);assert.equal(rows[1].season,2);
  assert.equal(rows[1].goals,1);assert.equal(rows[1].assists,1);assert.equal(rows[1].grade,null);
  assert.deepEqual(rows[1].positions,['RW','ST']);assert.equal(summary.appearances,1);assert.equal(summary.minutes,27);
  assert.equal(JSON.stringify(c),before);
});
test('old simulations and unknown absences retain unavailable evidence',()=>{
  const c=create(),p=player(c);
  c.reports=[report({simulated:true,goals:[],played:['Steven']}),report({played:[],goals:[]})];
  const rows=burnerMatches(c,p);
  assert.equal(rows[0].minutes,null);assert.equal(rows[0].assists,null);assert.equal(rows[0].status,'Simulated');
  assert.match(rows[1].status,/availability unrecorded/);assert.equal(rows[1].minutes,0);
  assert.equal(burnerSeasonSummary(c,p).minutesComplete,false);
});
test('match attendance is recorded once and ordinary absence remains separate from Vibe',()=>{
  const c=create(),p=player(c),id=p.development.rosterId;
  c.week.events=[{name:'Steven',day:3,answer:'No',message:'Work'}];
  const r=report({played:[]});snapshotCaptainAttendance(c,r);
  c.week.events[0].answer='Yes';snapshotCaptainAttendance(c,r);
  assert.equal(r.captainAttendance[id],'unavailable');c.reports=[r];
  initializeVibes(c);c.captain.vibes[id].score=1;
  assert.equal(burnerMatches(c,p)[0].status,'Unavailable');
  const unused=report({played:[]});snapshotCaptainAttendance(c,unused);c.reports.push(unused);
  assert.equal(burnerMatches(c,p)[1].status,'Available · unused');
  assert.equal(unused.captainAttendance[c.captain.playerId],'available');
});
test('development charts merge practice and matches, carry fractional progress and scope seasons',()=>{
  const c=create(),p=player(c);c.season=2;
  const change=(before,after,progressBefore,progressAfter)=>({before,after,progressBefore,progressAfter,earned:1});
  p.attributes.Passing=71;p.development.progress.Passing=1;
  p.history=[{fixtureId:'1:0',season:1,round:0,opponent:'Old Club',changes:{Passing:change(70,70,0,1)}}];
  c.captain.training={weeks:[{key:'2:0',season:2,round:0,opportunities:[{id:'training',drill:'Passing Gates'}],sessions:[{opportunityId:'training',completed:true,result:{season:2,round:0,day:2,changes:{[p.development.rosterId]:{Passing:change(70,71,7,0)}}}}]}]};
  p.history.push({fixtureId:'2:0',season:2,round:0,opponent:'New Club',changes:{Passing:change(71,71,0,1)}});
  const season=burnerAttributeSeries(c,p,'Passing',true);
  assert.deepEqual(season.points.map(p=>p.value),[70.875,71,71.125]);
  assert.match(season.points[1].label,/Practice/);
  assert.equal(burnerAttributeSeries(c,p,'Passing',false).points.length,4);
  p.history=[];c.captain.training.weeks=[];
  const missing=burnerAttributeSeries(c,p,'Passing',true);
  assert.equal(missing.recorded,false);assert.equal(missing.points[0].value,71.125);
  assert.equal(missing.points[0].label,'Current recorded value');
});
test('confirmed awards match season and round; opponent goals and own goals do not inflate totals',()=>{
  const c=create(),p=player(c);c.reports=[report({goals:[{club:0,player:'Steven',ownGoal:true},{club:1,player:'Steven'},{club:0,player:'Steven'}]})];
  c.captain.recognition=[{season:c.season,round:0,award:{recipientId:p.development.rosterId}}];
  assert.equal(burnerMatches(c,p)[0].goals,1);assert.equal(burnerSeasonSummary(c,p).awards,1);
});
test('ordinary match completion persists attendance snapshot for reload and profile history',()=>{
  const c=create();c.day=5;
  const r=simulateMatch(c,Array(16).fill(75),65,['Opponent']);
  finishRound(c,r,Object.keys(bios).map(()=>75));
  assert.ok(r.captainAttendance);
  const copy=JSON.parse(JSON.stringify(c));
  assert.deepEqual(copy.reports[0].captainAttendance,r.captainAttendance);
  assert.equal(burnerMatches(copy,player(copy)).length,1);
});
