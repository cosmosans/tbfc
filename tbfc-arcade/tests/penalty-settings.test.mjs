import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import ts from 'typescript';

function mount() {
  const root = {
    classList: {add() {}},
    querySelectorAll() {return []},
    querySelector(selector) {return selector === '[data-length]' ? {focus() {}} : null},
  };
  const exports = {};
  const source = readFileSync(new URL('../src/penaltySetup.ts', import.meta.url), 'utf8');
  runInNewContext(ts.transpile(source, {module: ts.ModuleKind.CommonJS}), {
    exports,
    require: name => name.includes('kickOff') ? {
      screen: draw => new Promise(resolve => draw(root, resolve)),
    } : name.includes('matchSettings') ? {settingsOptions: {
      time: ['Day'], weather: ['Sun'], difficulty: ['beginner'],
    }} : name.includes('difficulty') ? {divisionLabel: () => "Beginner's League", profiles: {}} : {padBadge: () => ''},
  });
  const settings = {time: 'Day', weather: 'Sun', difficulty: 'beginner'};
  const club = {name: 'Test Club', crest: 'crest.png'};
  const result = exports.selectPenaltySettings({home: club, away: club}, settings, 5);
  const click = attribute => root.onclick({target: {closest: () => ({hasAttribute: name => name === attribute})}});
  return {result, click};
}

test('penalty settings initialize and Back resolves without a missing-element error', async () => {
  const {result, click} = mount();
  click('data-back');
  assert.equal(await result, null);
});

test('Start Shootout returns selected settings and length', async () => {
  const {result, click} = mount();
  click('data-next');
  const selected = await result;
  assert.equal(selected.length, 5);
  assert.equal(selected.settings.time, 'Day');
  assert.equal(selected.settings.difficulty, 'beginner');
});
