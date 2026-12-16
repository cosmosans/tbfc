import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const source = readFileSync(new URL('../src/main.ts', import.meta.url), 'utf8');
test('leaving a simulation paints loading before reloading and preserves the destination', () => {
  const callbacks = [], overlays = [];
  let reloads = 0;
  const history = {state: {kickoffMenu: true, arcadeMenu: true}, replaceState(state) {this.state = state}};
  const context = {history, loadingOverlay: label => overlays.push(label), requestAnimationFrame: callback => callbacks.push(callback), location: {reload() {reloads++}}};
  runInNewContext(source.slice(source.indexOf('let reloadingWithOverlay'), source.indexOf('async function start()')), context);
  context.reloadWithLoading();
  context.reloadWithLoading();
  assert.deepEqual(overlays, ['Loading Menu']);
  assert.equal(history.state.menuReturnLoading, true);
  assert.equal(history.state.kickoffMenu, true);
  assert.equal(reloads, 0);
  callbacks.shift()();
  assert.equal(reloads, 0);
  callbacks.shift()();
  assert.equal(reloads, 1);
});
