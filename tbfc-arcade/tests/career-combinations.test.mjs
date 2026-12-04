import test from 'node:test';
import assert from 'node:assert/strict';
import { CareerCombinations, defensiveRecovery } from '../src/careerCombinations.ts';
import { emptyEvidence, developmentContributions } from '../src/careerPerformance.ts';

test('recovery recognizes tracking back and closing a runner, but not aimless deep retreat or possession running', () => {
  assert.equal(defensiveRecovery(8, -5, -1, 20, false, true), true);
  assert.equal(defensiveRecovery(-8, -5, 0, 5, true, true), true);
  assert.equal(defensiveRecovery(-20, -5, -1, 20, false, true), false);
  assert.equal(defensiveRecovery(8, -5, -1, 5, true, false), false);
});
test('sprint, tackle, qualifying pass add 50% of the linked contributions once', () => {
  const combo = new CareerCombinations();
  combo.sprint(10, 2);
  assert.equal(combo.regain(20, 3), .08);
  assert.deepEqual(combo.pass(35, 2.2), {Passing: 1.1, Tackling: 1.5});
  assert.deepEqual(combo.pass(36, 2.2), {Passing: 0, Tackling: 0});
});
test('blocks and interceptions can reward sprint and outlet without inventing tackle credit', () => {
  const combo = new CareerCombinations();
  combo.sprint(0, 3);
  assert.equal(combo.regain(15), .12);
  assert.deepEqual(combo.pass(30, 1.2), {Passing: .6, Tackling: 0});
});
test('old or tiny sprints, late outlets and possession losses cannot complete combos', () => {
  const combo = new CareerCombinations();
  combo.sprint(0, 3); assert.equal(combo.regain(61, 3), 0);
  combo.sprint(70, .5); assert.equal(combo.regain(71, 3), 0);
  combo.sprint(100, 2); combo.regain(110, 3);
  assert.deepEqual(combo.pass(171, 2), {Passing: 0, Tackling: 0});
  combo.sprint(240, 2); combo.regain(250, 3); combo.lostPossession();
  assert.deepEqual(combo.pass(260, 2), {Passing: 0, Tackling: 0});
});
test('combo cooldown, sprint cap and restart reset bound repeated sequences', () => {
  const combo = new CareerCombinations();
  combo.sprint(0, 50); assert.equal(combo.regain(1, 3), .32);
  combo.sprint(2, 2); assert.equal(combo.regain(3, 3), 0);
  combo.reset(); assert.deepEqual(combo.pass(4, 2), {Passing: 0, Tackling: 0});
  combo.sprint(130, 2); assert.equal(combo.regain(131, 3), .08);
});
test('bonus evidence is transparent, remains capped, and cannot reward a simulation', () => {
  const evidence = {...emptyEvidence(), humanMinutes:30, humanTackles:2, combinationBonus:{Tackling:3}};
  const result = developmentContributions(evidence,1);
  assert.equal(result.breakdown.Tackling.combinationBonus, 3);
  assert.equal(result.breakdown.Tackling.base, 9);
  assert.equal(result.earned.Tackling, 1);
  assert.equal(developmentContributions({...evidence, combinationBonus:{Tackling:1000}},1).earned.Tackling, 2);
  assert.equal(developmentContributions({...evidence, humanMinutes:0},1).earned.Tackling, 0);
  assert.equal(developmentContributions({...emptyEvidence(), humanMinutes:30},1).breakdown.Tackling.combinationBonus, 0);
});
