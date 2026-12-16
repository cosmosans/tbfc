import test from 'node:test';
import assert from 'node:assert/strict';
import {assignBurnerField,burnerPositionPreferences,burnerFormationRoles,careerKeeperOrder,positionPreferenceCost} from '../src/burnerPositions.ts';
import {createCareer} from '../src/careerSeason.ts';
const roster=Object.keys(burnerPositionPreferences);
const women=new Set(['Meghan','Pam','Jan','Mandy','Nadia']);
test('annotated preferences and aliases preserve sides and ranked backups',()=>{
 assert.deepEqual(burnerPositionPreferences.Mandy,[['RB'],['LW'],['GK']]);
 assert.equal(positionPreferenceCost('Jan','RB'),0);
 assert.equal(positionPreferenceCost('Chris','LB'),0);
 assert.equal(positionPreferenceCost('Jeremy','CM'),1);
 assert.equal(positionPreferenceCost('Chris','LCB'),0);
 assert.equal(positionPreferenceCost('Jan','RCB'),0);
 assert.equal(positionPreferenceCost('Jeremy','LB'),positionPreferenceCost('Jeremy','RB'));
 assert.deepEqual(burnerPositionPreferences.Felipe,[['CAM'],['ST'],['RW']]);
 assert.ok(roster.includes('Felipe'));
 assert.equal(positionPreferenceCost('Felipe','CAM'),0);
 assert.equal(positionPreferenceCost('Felipe','ST'),10);
 assert.equal(positionPreferenceCost('Felipe','RW'),20);
});
test('lineup fills primary positions and uses an explicit RB backup when Jan is absent',()=>{
 const names=['Chris','Jeremy','Jan','Meghan','Steven','José','Mandy','Pam'];
 const roles=burnerFormationRoles['1-3-3'];
 const full=assignBurnerField(names,roles,women,2,'José');
 assert.equal(full[3],'Chris');assert.equal(full[4],'Jeremy');assert.equal(full[5],'Jan');
 const absent=assignBurnerField(names.filter(n=>n!=='Jan'),roles,women,2,'José');
 assert.equal(absent[5],'Mandy');assert.equal(absent[3],'Chris');
});
test('formation changes retain all starters and map central and wide positions',()=>{
 const names=['Meghan','José','Steven','Chris','Jeremy','Jan'];
 for(const roles of Object.values(burnerFormationRoles)){
  const field=assignBurnerField(names,roles,women);
  assert.deepEqual([...field].sort(),[...names].sort());
  assert.equal(field[roles.indexOf('LB')],'Chris');assert.equal(field[roles.indexOf('RB')],'Jan');
  if(roles.includes('CM'))assert.equal(field[roles.indexOf('CM')],'Jeremy');
 }
});
test('random weekly squads always include a prioritized keeper and a legal, position-aware lineup',()=>{
 const attendances=new Set();
 for(const type of ['player','team'])for(let seed=1;seed<=100;seed++){
  const player=roster[seed%roster.length];
  const c=createCareer(player,'beginnerLeague',seed,roster,women,6,true,type);
  const {starters,bench}=c.week.sheet, all=[...starters,...bench];
  assert.equal(all.length,11);assert.equal(new Set(all).size,11);
  assert.ok(all.includes(player));
  const expected=careerKeeperOrder.find(n=>all.includes(n)&&(type==='team'||n!==player));
  assert.equal(starters[6],expected);
  assert.ok(starters.filter(n=>women.has(n)).length>=2);
  if(type==='player')assert.ok(starters.slice(0,6).includes(player));
  for(const name of roster){const vote=c.week.events.filter(e=>e.name===name).at(-1);assert.equal(vote.answer!=='No',all.includes(name));}
  assert.deepEqual(createCareer(player,'beginnerLeague',seed,roster,women,6,true,type).week,c.week);
  attendances.add([...all].sort().join(','));
 }
 assert.ok(attendances.size>20);
});
test('Mandy is fourth-choice keeper when the other three cannot attend',()=>{
 const available=roster.filter(n=>!['Sean','José','Spencer'].includes(n));
 const c=createCareer('Chris','beginnerLeague',2,available,women,6,false,'player');
 assert.equal(c.week.sheet.starters[6],'Mandy');
 assert.ok(c.week.sheet.starters.filter(n=>women.has(n)).length>=2);
});


test('secondary and tertiary positions do not incur old broad-role penalties',async()=>{
 const {outOfPosition}=await import('../src/lineupRoles.ts');
 assert.equal(outOfPosition('Turf Burners FC','Meghan','LB'),false);
 assert.equal(outOfPosition('Turf Burners FC','Jeremy','RB'),false);
 assert.equal(outOfPosition('Turf Burners FC','Mandy','GK'),false);
 assert.equal(outOfPosition('Turf Burners FC','Jan','ST'),true);
});
