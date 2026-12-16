import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateArcadeShot, pairedComparison, defaultTuning, trajectoryPoint, automaticShotPower, curveForPower, ArcadeShotBuffer, calculateDirectedArcadeShot, arcadeGoalResult } from '../src/arcadeShooting.ts';
import { barrierContact, newFlight, selectThreat, simulateFlight, stepFlight } from '../src/arcadeShotWorld.ts';
import { keeperDivePosition, keeperContact } from '../src/shootingKeeper.ts';
const context = (overrides={}) => ({origin:{x:7,y:.18,z:0},goalX:21,halfWidth:2,goalHeight:2,pitchHalfWidth:12,shooting:85,finishing:85,technique:85,stamina:100,facing:0,speed:0,pressure:0,chemistry:false,burn:false,keeper:null,obstacles:[],curled:false,seed:42,...overrides});
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
test('paired shots preserve target, accuracy, power and integrated physical endpoint over seeds and angles',()=>{
 for(let seed=0;seed<100;seed++) for(const z of [-9,0,9]) {
  const c=context({seed,origin:{x:seed%3===0?-12:7,y:.18,z},curled:true});
  const pair=pairedComparison(c);
  assert.ok(pair.passed); assert.ok(pair.reproducible);
  assert.deepEqual(pair.standard.intendedTarget,pair.curled.intendedTarget);
  assert.deepEqual(pair.standard.actualTarget,pair.curled.actualTarget);
  assert.deepEqual(pair.standard.accuracyVariation,pair.curled.accuracyVariation);
  assert.equal(pair.standard.power,pair.curled.power);
  assert.equal(pair.standard.estimatedProbability,pair.curled.estimatedProbability);
  for(const shot of [pair.standard,pair.curled]) {
   const b=newFlight(shot), frames=137, dt=shot.duration/frames;
   for(let i=0;i<frames;i++) { b.position=trajectoryPoint(b.position,b.velocity,b.acceleration,dt); for(const key of ['x','y','z']) b.velocity[key]+=b.acceleration[key]*dt; }
   assert.ok(distance(b.position,shot.actualTarget)<1e-9);
  }
 }
});
test('curve sweet spot scales with automatic power without affecting accuracy or goal estimates',()=>{
 const shots=Array.from({length:101},(_,i)=>curveForPower(i/100,40,85));
 shots.slice(1).forEach((s,i)=>assert.ok(s>=shots[i]));
 const c=context({curled:true});
 const low=calculateArcadeShot(c,{...defaultTuning,curveSweetSpot:1});
 const high=calculateArcadeShot(c,{...defaultTuning,curveSweetSpot:5});
 assert.ok(high.curvature>low.curvature);
 for(const key of ['actualTarget','intendedTarget','accuracyVariation','chanceQuality','estimatedProbability','power','duration']) assert.deepEqual(low[key],high[key]);
 const poor=calculateArcadeShot(context({technique:20,curled:true})),good=calculateArcadeShot(context({technique:95,curled:true}));
 assert.deepEqual(poor.actualTarget,good.actualTarget);assert.ok(good.curvature>poor.curvature);
});
test('close finishes are softer, long efforts demand power, and weak shooters cannot produce the same thunderbolt',()=>{
 for(let seed=0;seed<100;seed++) {
  const close=automaticShotPower(context({seed,origin:{x:18,y:.18,z:0},shooting:95,finishing:95}));
  const far=automaticShotPower(context({seed,origin:{x:-12,y:.18,z:0},shooting:95,finishing:95}));
  const weak=automaticShotPower(context({seed,origin:{x:-12,y:.18,z:0},shooting:25,finishing:25}));
  assert.ok(close.power<.4); assert.ok(far.power>.9); assert.ok(far.launchSpeed>close.launchSpeed*1.6);
  assert.ok(far.launchSpeed>weak.launchSpeed*1.3); assert.ok(Math.abs(weak.powerError)>Math.abs(far.powerError));
 }
});
test('power execution uses ratings and leaves the established finishing random sequence unchanged',()=>{
 const s=calculateArcadeShot(context());
 assert.equal(s.chanceQuality,.862);assert.equal(s.estimatedProbability,.862);
 assert.deepEqual(s.intendedTarget,{x:21,y:.7407174387481064,z:0});
 assert.deepEqual(s.actualTarget,{x:21,y:.6603233135858821,z:.2811969489218459});
 assert.deepEqual(s.accuracyVariation,{z:.2811969489218459,y:-.08039412516222418});
 const strong=[],weak=[];
 for(let seed=0;seed<200;seed++) {
  strong.push(Math.abs(automaticShotPower(context({seed,shooting:95,finishing:95})).powerError));
  weak.push(Math.abs(automaticShotPower(context({seed,shooting:35,finishing:35})).powerError));
 }
 assert.ok(strong.reduce((a,b)=>a+b)<weak.reduce((a,b)=>a+b));
 // Obsolete controller duration values cannot affect any result.
 assert.deepEqual(calculateArcadeShot(context({charge:0})),calculateArcadeShot(context({charge:1})));
});
test('automatic curves bypass a physical direct-lane obstruction and both directions are evaluated',()=>{
 const open=calculateArcadeShot(context());
 const at=trajectoryPoint(open.origin,open.velocity,open.acceleration,open.duration*.55);
 const obstacle={x:at.x,z:at.z,radius:.38,height:2};
 const c=context({obstacles:[obstacle]});
 const pair=pairedComparison(c);
 const straight=simulateFlight(pair.standard,c),curl=simulateFlight(pair.curled,c);
 assert.ok(straight.blocked);assert.equal(curl.blocked,false);
 assert.equal(curl.outcome,'Goal');
 for(const sign of [-1,1]) {
  const options={...defaultTuning,direction:sign};
  const forced=calculateArcadeShot({...c,curled:true},options);
  const p=trajectoryPoint(forced.origin,forced.velocity,forced.acceleration,forced.duration*.5);
  const blocked=calculateArcadeShot({...c,curled:true,obstacles:[obstacle,{x:p.x,z:p.z,radius:.7,height:3}]});
  assert.equal(blocked.curveDirection,-sign);
 }
});
test('swept mannequins rebound fast shots without adding active defender pressure',()=>{
 const o={x:10,z:0,radius:.32,height:1.85};
 assert.ok(barrierContact({x:8,y:.4,z:0},{x:12,y:.4,z:0},o));
 assert.equal(barrierContact({x:8,y:3,z:0},{x:12,y:3,z:0},o),null);
 const s=calculateArcadeShot(context()),b=newFlight(s);
 b.position={x:9,y:.5,z:0};b.velocity={x:80,y:0,z:0}; b.acceleration={x:0,y:-17,z:0};
 stepFlight(b,.04,context({obstacles:[o]}),null);
 assert.ok(b.blocked);assert.ok(b.velocity.x<0);assert.equal(b.acceleration.z,0);
 assert.ok(calculateArcadeShot(context({obstacles:[o]})).modifiers.pressure === 0);
});
test('keeper prioritizes nearest incoming unresolved shot and ignores resolved balls',()=>{
 const far=newFlight(calculateArcadeShot(context({origin:{x:-8,y:.18,z:0}})));
 const close=newFlight(calculateArcadeShot(context({origin:{x:16,y:.18,z:0}})));
 assert.equal(selectThreat([far,close],19.6),close);
 close.outcome='Save';assert.equal(selectThreat([far,close],19.6),far);
 far.velocity.x=-3;assert.equal(selectThreat([far,close],19.6),undefined);
});
test('chance quality follows position, ability, pressure, chemistry and Burn relationships',()=>{
 const quality=c=>calculateArcadeShot(context(c)).chanceQuality;
 assert.ok(quality({origin:{x:15,y:.18,z:0}})>quality({origin:{x:-10,y:.18,z:0}}));
 assert.ok(quality({origin:{x:12,y:.18,z:0}})>quality({origin:{x:18,y:.18,z:10}}));
 assert.ok(quality({finishing:95})>quality({finishing:30}));
 assert.ok(quality({pressure:0})>quality({pressure:1}));
 assert.ok(quality({chemistry:true})>quality({chemistry:false}));
 assert.ok(quality({burn:true})>quality({burn:false}));
});
test('actual keeper saves reduce conversion without a second success roll',()=>{
 let open=0,weak=0,strong=0;
 for(let seed=0;seed<200;seed++) {
  for(const ability of [null,20,95]) { const c=context({seed,keeper:ability===null?null:{x:19.6,z:0,ability}}); const b=simulateFlight(calculateArcadeShot(c),c);if(b.outcome==='Goal') {if(ability===null)open++;else if(ability===20)weak++;else strong++;} }
 }
 assert.ok(open>weak,`${open} > ${weak}`);assert.ok(weak>strong,`${weak} > ${strong}`);
});
test('shared goalkeeper response retains regular match interpolation and collision envelope',()=>{
 for(const t of [0,.2,.5,.9,1]) for(const saved of [false,true]) for(const bend of [undefined,-3,2]) {
  const p=keeperDivePosition(19.6,.4,20.1,-1.5,t,1,saved,bend),u=Math.max(0,Math.min(1,(t-.25)/.75)),d=u*u*(3-2*u);
  const reach=bend!==undefined?-1.5-bend*(1-t)**2:saved?-1.5:-1.5-Math.sign(-1.5-.4)*1.2;
  assert.equal(p.z,.4+(Math.max(-2,Math.min(2,reach))-.4)*d);
  assert.equal(p.y,saved?d*.65:0);
 }
 assert.ok(keeperContact({x:19,y:.7,z:0},{x:20,y:.7,z:0},{x:19.6,z:.5}));
 assert.equal(keeperContact({x:19,y:.7,z:0},{x:20,y:.7,z:0},{x:19.6,z:1}),null);
});

test('a tapped shot buffers one finish, remembers RB and is consumed only once',()=>{
 const buffer=new ArcadeShotBuffer();
 buffer.queue(true,100);
 assert.equal(buffer.peek(500).curled,true);
 assert.equal(buffer.take(900).curled,true);
 assert.equal(buffer.take(901),null);
 buffer.queue(false,1000); buffer.queue(true,1100);
 assert.equal(buffer.take(1200).curled,true);assert.equal(buffer.take(1201),null);
 buffer.queue(true,2000);assert.equal(buffer.take(4501),null);
 buffer.queue(true,5000);buffer.clear();assert.equal(buffer.peek(5001),null);
});
test('buffered finishes calculate power from the contact location, with no stored charge or target',()=>{
 const buffer=new ArcadeShotBuffer();buffer.queue(true,0);
 const request=buffer.take(900);
 const shot=calculateArcadeShot(context({origin:{x:18,y:1.25,z:0},curled:request.curled}));
 assert.equal(shot.characteristics,'Header');assert.ok(shot.power<.4);
 assert.equal(shot.requestedType,'Curled');assert.equal(buffer.take(901),null);
});

test('keepers can collect softer strikes and parry thunderbolts through physical contact',()=>{
 for(const [speed,caught] of [[27,true],[40,false]]) {
  const b=newFlight(calculateArcadeShot(context()));
  b.position={x:19.4,y:.7,z:0};b.velocity={x:speed,y:0,z:0};b.acceleration={x:0,y:-17,z:0};
  stepFlight(b,1/60,context(),{x:19.6,y:0,z:0,ability:80});
  assert.equal(b.outcome,'Save');
  if(caught) assert.deepEqual(b.velocity,{x:0,y:0,z:0});
  else assert.ok(b.velocity.x<0);
 }
});

test('approved defaults are shared by ordinary and directed Arcade shots',()=>{
 assert.deepEqual([defaultTuning.direction,defaultTuning.curveSweetSpot,defaultTuning.curveMultiplier,defaultTuning.maxCurve,defaultTuning.curvePowerResponse],[0,2.6,.6,8,1.15]);
 assert.deepEqual(calculateDirectedArcadeShot(context(),1),calculateArcadeShot(context()));
});
test('away attacks and switched ends mirror power, accuracy, obstacles and physical endpoints',()=>{
 for (let seed=0;seed<100;seed++) for(const curled of [false,true]) {
  const c=context({seed,curled,origin:{x:-8,y:1.3,z:4},facing:.2,keeper:{x:19.6,z:1,ability:80},obstacles:[{x:13.6,z:.8,radius:.38,height:1.5}]});
  const forward=calculateDirectedArcadeShot(c,1);
  const reverse=calculateDirectedArcadeShot({...c,goalX:-c.goalX,origin:{...c.origin,x:-c.origin.x},facing:Math.PI-c.facing,keeper:{...c.keeper,x:-c.keeper.x},obstacles:c.obstacles.map(o=>({...o,x:-o.x}))},-1);
  assert.equal(forward.power,reverse.power);assert.deepEqual(forward.accuracyVariation,reverse.accuracyVariation);
  assert.equal(forward.curvature,reverse.curvature);assert.equal(forward.curveDirection,reverse.curveDirection);
  assert.ok(distance(trajectoryPoint(reverse.origin,reverse.velocity,reverse.acceleration,reverse.duration),reverse.actualTarget)<1e-9);
  assert.equal(reverse.actualTarget.x,-forward.actualTarget.x);assert.equal(reverse.actualTarget.z,forward.actualTarget.z);
 }
});
test('goal-mouth results use the physical endpoint for both goal sizes',()=>{
 for(const [half,height] of [[2,2],[1.5,1.5]]) {
  for(const [z,y,result] of [[0,.5,'Goal'],[half,.5,'Post'],[0,height,'Crossbar'],[half+.3,.5,'Wide'],[0,height+.3,'Over']])
   assert.equal(arcadeGoalResult({x:21,y,z},half,height),result);
 }
});

test('Jose-level finishing converts clear six-metre chances against a strong keeper',()=>{
 const totals={strong:0,weak:0};
 for(let seed=0;seed<1000;seed++)for(const [key,rating] of [['strong',95],['weak',40]]){
  const c=context({seed,origin:{x:15,y:.18,z:0},shooting:rating,finishing:rating,technique:rating,keeper:{x:19.6,z:0,ability:92}});
  if(simulateFlight(calculateArcadeShot(c),c).outcome==='Goal')totals[key]++;
 }
 assert.ok(totals.strong>=480&&totals.strong<=650,JSON.stringify(totals));
 assert.ok(totals.strong>totals.weak*2,JSON.stringify(totals));
});
test('close-range finishing uses corner space without changing the approved curve tuning',()=>{
 const close=calculateArcadeShot(context({origin:{x:15,y:.18,z:0},shooting:95,finishing:95,keeper:{x:19.6,z:0,ability:92}}));
 assert.ok(Math.abs(close.intendedTarget.z)>1.56);
 assert.ok(Math.abs(close.intendedTarget.z)<1.86);
});
