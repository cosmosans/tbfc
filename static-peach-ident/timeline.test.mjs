import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const scope={structuredClone};vm.createContext(scope);vm.runInContext(readFileSync(new URL('./render-settings.js',import.meta.url),'utf8'),scope);vm.runInContext(readFileSync(new URL('./timeline.js',import.meta.url),'utf8'),scope);
const {DEFAULTS,stateAt,validate,waveProgress}=scope.StaticPeachTimeline;
const config=()=>structuredClone(DEFAULTS);
test('default schedule resolves at three seconds and holds for one second',()=>{assert.doesNotThrow(()=>validate(config()));for(const key of ['power','peach','wave','word','studios'])assert.equal(stateAt(3000,config())[key],1);assert.deepEqual(stateAt(3000,config()),stateAt(4000,config()));});
test('scrubbing is independent of timestamp visit order',()=>{const expected=JSON.stringify(stateAt(1500,config()));for(const t of [4000,0,2300,500,99])stateAt(t,config());assert.equal(JSON.stringify(stateAt(1500,config())),expected);assert.equal(stateAt(0,config()).peach,0);assert.equal(stateAt(1500,config()).wave,.5);});
test('wave markers retime path progression',()=>{const c=config();c.waveMarkers[1].at=100;assert.equal(waveProgress(1100,c),.25);c.waveDuration=2000;assert.equal(waveProgress(1200,c),.25);});
test('invalid holds and unordered markers are rejected',()=>{let c=config();c.duration=3500;assert.throws(()=>validate(c));c=config();c.waveMarkers[1].at=600;assert.throws(()=>validate(c));});
test('reduced motion preserves cues and reveals complete layers',()=>{const c=config();assert.equal(stateAt(499,c,true).peach,0);assert.equal(stateAt(500,c,true).peach,1);assert.equal(stateAt(1000,c,true).wave,1);});
test('zero duration reveals resolve immediately',()=>{const c=config();c.waveDuration=0;assert.equal(stateAt(1000,c).wave,1);assert.equal(stateAt(999,c).wave,0);});
const {disturbanceAt,parseDisturbanceTimes}=scope.StaticPeachTimeline;
test('disturbance times parse seconds, sort, deduplicate and reject invalid input',()=>{
 assert.equal(JSON.stringify(parseDisturbanceTimes('2.75, .5, 2.750, 1.2')),JSON.stringify([500,1200,2750]));
 assert.equal(parseDisturbanceTimes('').length,0);
 for(const input of ['-1','NaN','1,,2','130'])assert.throws(()=>parseDisturbanceTimes(input));
});
test('big and little hits have distinct strengths and recover fully',()=>{
 const c=config();c.disturbances.big.times=[1000];c.disturbances.little.times=[2000];
 assert.equal(disturbanceAt(999,c).amount,0);assert.equal(disturbanceAt(1000,c).amount,1);
 assert.equal(disturbanceAt(1000,c).big,true);assert.equal(disturbanceAt(1400,c).amount,0);
 assert.equal(disturbanceAt(2000,c).amount,.4);assert.equal(disturbanceAt(2160,c).amount,0);
});
test('disturbances reproduce when scrubbing and comfort suppression overrides all hits',()=>{
 const c=config();c.disturbances.big.times=[1000];c.disturbances.little.times=[1100];
 const before=JSON.stringify(disturbanceAt(1150,c));for(const t of [4000,0,1500])disturbanceAt(t,c);
 assert.equal(JSON.stringify(disturbanceAt(1150,c)),before);assert.equal(disturbanceAt(1150,c,true).amount,0);
});
test('legacy config adds empty disturbance slots and invalid tails are rejected',()=>{
 const c=config();delete c.disturbances;validate(c);assert.equal(c.disturbances.big.times.length,0);
 c.disturbances.big.times=[3900];assert.throws(()=>validate(c));
});
