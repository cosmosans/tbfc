import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {createAimIndicators} from '../src/aimIndicator.ts';
import {defaultSettingsValues,normalizeSettings} from '../src/settingsRegistry.ts';

test('aim indicator defaults off, including existing saved preferences',()=>{
 assert.equal(defaultSettingsValues().passShotAimIndicator,false);
 assert.equal(normalizeSettings({version:1,values:{}}).passShotAimIndicator,false);
 assert.equal(normalizeSettings({version:1,values:{passShotAimIndicator:true}}).passShotAimIndicator,true);
});
test('markers follow analog direction, fall back at neutral, and hide on disable',()=>{
 const scene=new T.Scene(), indicators=createAimIndicators(scene);
 const position=new T.Vector3(4,2,6);
 indicators.update([{position,aim:[.8,.3],facing:[-1,0]}]);
 const marker=scene.children[0];
 assert.equal(marker.rotation.y,-Math.atan2(.3,.8));
 assert.equal(marker.position.x,4);assert.equal(marker.position.z,6);
 indicators.update([{position,aim:[.05,.05],facing:[-1,0]}]);
 assert.equal(marker.rotation.y,-Math.PI);
 indicators.update([]);assert.equal(marker.visible,false);
 indicators.dispose();assert.equal(scene.children.length,0);
});
