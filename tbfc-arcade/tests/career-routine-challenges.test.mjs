import test from 'node:test';
import assert from 'node:assert/strict';
import {recordCareerSleep,routineChallenges} from '../src/achievements/careerRoutine.ts';
import {advanceCaptainDay} from '../src/captainCareer.ts';
import {createCareer} from '../src/careerSeason.ts';
import {bios} from '../src/lineupRoles.ts';
test('actual captain sleep earns first award; repeated evaluation and same-day tracking do not increase progress',()=>{
 const c=createCareer('Pam','beginnerLeague',42,Object.keys(bios),new Set(['Pam','Meghan','Jan','Mandy','Nadia']),6,true,'captain');
 c.day=-8; // The preseason window after a season rollover supports seven daily advances.
 assert.deepEqual(routineChallenges(c),[]);advanceCaptainDay(c);assert.ok(routineChallenges(c).includes('CM-049'));
 const before=JSON.stringify(c.captain.sleepProgress);recordCareerSleep(c);routineChallenges(c);assert.equal(JSON.stringify(c.captain.sleepProgress),before);
 for(let i=0;i<6;i++)advanceCaptainDay(c);assert.ok(routineChallenges(c).includes('CM-126'));
});
test('sleep streak resets on calendar gaps but preserves a previously earned best',()=>{
 const c={careerType:'captain',captain:{},season:1,round:0,day:0};
 for(let i=0;i<6;i++){c.day=i;recordCareerSleep(c);}assert.equal(routineChallenges(c).includes('CM-126'),false);
 c.day=7;recordCareerSleep(c);assert.equal(c.captain.sleepProgress.streak,1);
 for(let i=8;i<14;i++){c.day=i;recordCareerSleep(c);}assert.ok(routineChallenges(c).includes('CM-126'));
 c.day=20;recordCareerSleep(c);assert.ok(routineChallenges(c).includes('CM-126'));
});
test('entire-season Burner award requires all eight appearances, correct mode, and no simulations',()=>{
 const report=()=>({played:['Felipe'],mode:'burner',simulated:false});
 const c={careerType:'player',player:'Felipe',history:[],schedule:Array(8).fill([]),reports:Array.from({length:7},report)};
 assert.deepEqual(routineChallenges(c),[]);c.reports.push(report());assert.deepEqual(routineChallenges(c),['CM-046']);
 for(const patch of [{mode:'team'},{simulated:true},{simulatedFrom:40},{played:[]}]){c.reports[0]={...report(),...patch};assert.deepEqual(routineChallenges(c),[]);}
 c.reports[0]=report();c.history=[{schedule:c.schedule,reports:c.reports}];c.reports=[];assert.deepEqual(routineChallenges(c),['CM-046']);
 c.careerType='captain';c.captain={};assert.deepEqual(routineChallenges(c),[]);
});
