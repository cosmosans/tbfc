import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import ts from 'typescript';

const source = readFileSync(new URL('../src/main.ts', import.meta.url), 'utf8');
const fn = source.slice(source.indexOf('  function tryQueuedArcadeShot()'), source.indexOf('  function tryPlaygroundShot()'));
function attempt(phase, freeKick) {
  const calls = [];
  const state = {
    phase, freeKick, playground: false, paused: false, squadOpen: false,
    celebrating: false, replay: {cut: -1}, blastShooter: null,
    held: true, inFlight: false, ballPlayer: 0, active: 0,
    players: [{age: -1}], queued: {action: 'shot', controlMode: 'arcade', playerNumber: 1, expires: 2500},
    performance: {now: () => 100}, owner: () => ({number: 1}),
    strikeControlModes: new Map(), arcadeCurled: new Map(),
    cancelCharge: () => { state.queued = null; calls.push('clear'); },
    prepareSetPiece: shooting => {assert.equal(shooting, true); calls.push('restart');},
    kick: () => calls.push('kick'),
  };
  runInNewContext(ts.transpile(fn + '\ntryQueuedArcadeShot();'), state);
  return {calls, state};
}
test('ready home free kick consumes an Arcade shot and releases the restart', () => {
  const {calls, state} = attempt('freeKick', {blue: false, penaltyKick: false, wait: 0});
  assert.deepEqual(calls, ['clear', 'restart', 'kick']);
  assert.equal(state.queued, null);
});
test('whistle wait, opponent free kicks, penalties and halftime cannot fire queued shots', () => {
  for (const restart of [
    {blue: false, penaltyKick: false, wait: 1},
    {blue: true, penaltyKick: false, wait: 0},
    {blue: false, penaltyKick: true, wait: 0},
    null,
  ]) assert.deepEqual(attempt('freeKick', restart).calls, []);
  assert.deepEqual(attempt('halftime', null).calls, []);
});
test('open-play Arcade shooting still executes normally', () => {
  assert.deepEqual(attempt('play', null).calls, ['clear', 'restart', 'kick']);
});
