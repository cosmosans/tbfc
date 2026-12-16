import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import ts from 'typescript';

test('keyboard X and Y activate their buttons once, without intercepting text or modified shortcuts', () => {
  const source = readFileSync(new URL('../src/kickOff.ts', import.meta.url), 'utf8');
  const handler = source.slice(source.indexOf('root.onkeydown ='), source.indexOf('    navigation = draw'));
  const clicks = [];
  class Input { type = 'text'; }
  const root = {querySelector: selector => ({click: () => clicks.push(selector)})};
  runInNewContext(ts.transpile(handler), {root, HTMLInputElement: Input, navigation: undefined});
  const press = (key, extra = {}) => root.onkeydown({key, target: {}, preventDefault() {}, ...extra});
  press('x'); press('X'); press('y'); press('Y');
  assert.deepEqual(clicks, ['2','2','3','3'].map(n => `[data-pad-button="${n}"]:enabled`));
  press('x', {repeat: true});
  press('x', {ctrlKey: true});
  press('x', {metaKey: true});
  press('x', {altKey: true});
  press('x', {target: new Input()});
  assert.equal(clicks.length, 4);
});
