import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {beginMatch,definitions} from '../src/achievements/engine.ts';
import {contextForRules,releaseModes} from '../src/achievements/eligibility.ts';
import {classicRules} from '../src/matchRules.ts';
const storage=()=>{const d=new Map();return {getItem:k=>d.get(k)??null,setItem:(k,v)=>d.set(k,v)}};
const context=(extra={})=>contextForRules(classicRules(),{matchId:'keepers',...extra});
const result=(extra={})=>({score:[1,0],clubs:['Turf Burners FC','Turf Burners FC'],stars:[3,3],starters:[[],[]],weather:'Sun',time:'Day',teamSize:7,targetScore:0,yellow:[0,0],fouls:[0,0],woodwork:[0,0],possession:[50,50],eliminations:[0,0],...extra});
test('keeper challenges are live and Testing',()=>{
 for(const id of ['ACH-011','EXP-008']){
  const d=definitions.find(d=>d.id===id);assert.equal(d.live,true);assert.equal(d.developmentStatus,'Testing');
 }
});
test('SAFE HANDS works in every mode for either human side, including custom rules',()=>{
 for(const mode of releaseModes)for(const team of [0,1]){
  const m=beginMatch(context({mode,humanTeams:[team],aiTeams:[1-team],modifiers:mode==='houseRules'?['superSprint']:[]})),s=storage();
  m.penaltySaved(team);
  assert.ok(m.checkLive(s,result()).unlocked.includes('ACH-011'),mode);
  assert.equal(m.finish(s,result()).unlocked.includes('ACH-011'),false);
 }
});
test('SAFE HANDS does not count generic saves, rival saves, debug, practice or simulated matches',()=>{
 for(const extra of [{debug:true},{simulated:true},{replay:true},{mode:'practice'}]){
  const m=beginMatch(context(extra));m.penaltySaved(0);
  assert.equal(m.finish(storage(),result()).unlocked.includes('ACH-011'),false);
 }
 const m=beginMatch(context());m.action('save',0,'Sean','saves');m.penaltySaved(1);
 assert.equal(m.finish(storage(),result()).unlocked.includes('ACH-011'),false);
});
test('SAFE HANDS can count saves against another human team',()=>{
 const m=beginMatch(context({humanTeams:[0,1],aiTeams:[]}));m.penaltySaved(1);
 assert.ok(m.checkLive(storage(),result()).unlocked.includes('ACH-011'));
});
test('SWISS ARMY KNIFE needs same eligible player in both roles and waits for a win',()=>{
 for(const player of ['José','Sean'])for(const team of [0,1]){
  const m=beginMatch(context({humanTeams:[team],aiTeams:[1-team]})),s=storage(),r=result({score:team?[0,1]:[1,0]});
  m.playedRole(team,player,true);m.playedRole(team,player,false);
  assert.equal(m.checkLive(s,r).unlocked.includes('EXP-008'),false);
  assert.ok(m.finish(s,r).unlocked.includes('EXP-008'));
 }
});
test('roles cannot combine between players, teams or matches; draws and losses do not qualify',()=>{
 for(const scenario of ['different-player','different-team','wrong-player','one-role','draw','loss','wrong-club']){
  const m=beginMatch(context()),p=scenario==='wrong-player'?'Jeremy':'José';
  m.playedRole(0,p,true);
  if(scenario!=='one-role')m.playedRole(scenario==='different-team'?1:0,scenario==='different-player'?'Sean':p,false);
  const r=result(scenario==='draw'?{score:[1,1]}:scenario==='loss'?{score:[0,1]}:scenario==='wrong-club'?{clubs:['Other','Other']}:{});
  assert.equal(m.finish(storage(),r).unlocked.includes('EXP-008'),false,scenario);
 }
 const s=storage(),a=beginMatch(context());a.playedRole(0,'José',true);a.finish(s,result());
 const b=beginMatch(context({matchId:'next'}));b.playedRole(0,'José',false);
 assert.equal(b.finish(s,result()).unlocked.includes('EXP-008'),false);
});
test('runtime hooks distinguish saved penalties and sample roles during active play',()=>{
 const main=readFileSync(new URL('../src/main.ts',import.meta.url),'utf8');
 assert.match(main,/kick.outcome==='Save'\)achievementMatch.penaltySaved\(1-kick.side\)/);
 assert.match(main,/shot.result === "Save" && shot.achievementPenalty\)achievementMatch.penaltySaved/);
 assert.match(main,/if\(shot.achievementPenalty\)achievementMatch.penaltySaved\(1-shootingSide\)/);
 assert.match(main,/if\(!actor.penalty\)achievementMatch.playedRole\(team,actor.displayName,false\)/);
});
