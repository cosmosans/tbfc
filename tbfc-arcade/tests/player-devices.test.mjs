import test from 'node:test';
import assert from 'node:assert/strict';
import {playerPad} from '../src/playerDevices.ts';

test('P1 can use the first controller, including one connected after kickoff',()=>{
 const p1={device:-1,sharedController:true};
 assert.equal(playerPad(p1,[p1],[]),undefined);
 const pad={index:2};
 assert.equal(playerPad(p1,[p1],[null,null,pad]),pad);
 assert.equal(playerPad(p1,[p1],[]),undefined);
 assert.equal(playerPad(p1,[p1],[{index:0}]).index,0);
});
test('shared P1 never takes a controller explicitly assigned to another player',()=>{
 const p1={device:-1,sharedController:true},p2={device:0,sharedController:false};
 const pads=[{index:0},{index:1}];
 assert.equal(playerPad(p1,[p1,p2],pads),pads[1]);
 assert.equal(playerPad(p2,[p1,p2],pads),pads[0]);
 assert.equal(playerPad(p1,[p1,p2],[pads[0]]),undefined);
});
test('joining with keyboard separates it from the controller, including when playing alone',()=>{
 const controller={device:0,sharedController:false},keyboard={device:-1,sharedController:false},pad={index:0};
 assert.equal(playerPad(keyboard,[controller,keyboard],[pad]),undefined);
 assert.equal(playerPad(keyboard,[keyboard],[pad]),undefined);
 assert.equal(playerPad(controller,[controller,keyboard],[pad]),pad);
});
test('moving a player to the other team does not change which input drives them',()=>{
 const p1={device:-1,sharedController:true,side:-1},pad={index:0};
 const moved={...p1,side:1};
 assert.equal(playerPad(moved,[moved],[pad]),pad);
 assert.equal(moved.device,-1);
});
