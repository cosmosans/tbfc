import test from 'node:test';
import assert from 'node:assert/strict';
import {lineupChallenges,snapshotCareerLineup} from '../src/achievements/careerLineups.ts';
import {saveCaptainLineup} from '../src/captainLineup.ts';
const names=['Meghan','Felipe','Steven','Chris','Jeremy','Jan','Sean'];
const career=()=>({careerType:'captain',player:'Felipe',season:1,round:0,day:5,history:[],reports:[],captain:{},week:{sheet:{shape:'1-3-3',starters:[...names],bench:[]},events:names.map(name=>({name,day:0,answer:'Yes'}))}});
const report=(c,extra={})=>({score:[1,0],goals:[],played:[...names],lineupEvidence:snapshotCareerLineup(c),...extra});
test('snapshot freezes starters and actual preferred positions, including midfield aliases',()=>{
 const c=career(),e=snapshotCareerLineup(c);assert.deepEqual(e.positions,['LW','CAM','RW','LB','CDM','RB','GK']);assert.ok(e.preferred.every(Boolean));
 c.week.sheet.starters[0]='Nadia';assert.equal(e.starters[0],'Meghan');
});
test('player starts require 20 preferred starts and three distinct starting positions',()=>{
 const c=career();c.careerType='player';c.reports=Array.from({length:19},()=>report(c));assert.equal(lineupChallenges(c).includes('CM-035'),false);
 c.reports.push(report(c));assert.ok(lineupChallenges(c).includes('CM-035'));
 c.reports[0].lineupEvidence.positions[1]='ST';c.reports[1].lineupEvidence.positions[1]='RW';assert.ok(lineupChallenges(c).includes('CM-036'));
 c.reports.forEach(r=>r.lineupEvidence.starters[1]='Nadia');assert.deepEqual(lineupChallenges(c),[]);
});
test('captain wins compare consecutive matches; missing lineup evidence cannot bridge a streak',()=>{
 const c=career();c.reports=[report(c),report(c)];let got=lineupChallenges(c);assert.ok(got.includes('CM-062'));assert.ok(got.includes('CM-066'));assert.ok(got.includes('CM-067'));assert.equal(got.includes('CM-068'),false);
 c.reports.splice(1,0,{score:[0,1],played:[],goals:[]});assert.equal(lineupChallenges(c).includes('CM-062'),false);
 c.reports[2].lineupEvidence.shape='1-3-1-2';assert.equal(lineupChallenges(c).includes('CM-063'),false);
 c.reports.splice(1,1);assert.ok(lineupChallenges(c).includes('CM-063'));
 c.reports[1].lineupEvidence.starters[1]='Nadia';assert.ok(lineupChallenges(c).includes('CM-068'));
});
test('all formations, out-of-position lineup, availability and incomplete lineups',()=>{
 const c=career();c.reports=['1-3-3','1-3-1-2','1-2-1-3','1-2-3-1'].map(shape=>{c.week.sheet.shape=shape;return report(c);});
 assert.ok(lineupChallenges(c).includes('CM-061'));assert.ok(lineupChallenges(c).includes('CM-059'));
 for(const r of c.reports)r.lineupEvidence.available.push('Nadia');assert.equal(lineupChallenges(c).includes('CM-067'),false);
 for(const r of c.reports)r.lineupEvidence.starters[0]='';assert.deepEqual(lineupChallenges(c),[]);
});
test('provisional history survives completion and does not carry to another fixture',()=>{
 const c=career();saveCaptainLineup(c,names,{shape:'1-3-3',starters:['Meghan','','','','Jeremy','Jan','Sean'],bench:[]});
 assert.equal(c.captain.lineupDraft.beganIncomplete,true);
 saveCaptainLineup(c,names,{shape:'1-3-3',starters:names,bench:[]});assert.equal(c.captain.lineupDraft.beganIncomplete,true);
 c.reports=[report(c)];assert.ok(lineupChallenges(c).includes('CM-057'));
 c.round++;assert.equal(snapshotCareerLineup(c).fromProvisional,false);
});
