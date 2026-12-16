import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import ts from 'typescript';

const source = readFileSync(new URL('../src/main.ts', import.meta.url), 'utf8');
const card = source.slice(source.indexOf('  function matchCard('), source.indexOf('  function halfTimeLeague('));
const board = readFileSync(new URL('../src/leagueBoard.ts', import.meta.url), 'utf8');
const home = {name: 'Turf Burners FC', crest: 'burners.png', color: 'orange'};
const away = {name: 'Goal Dancers FC', crest: 'dancers.png', color: 'red'};
const defaults = [home, {name: 'Whiff City FC', crest: 'whiff.png', color: 'blue'}];
const exports = {};
runInNewContext(ts.transpile(board, {module: ts.ModuleKind.CommonJS}), {
  exports, require: () => ({clubs: defaults, clubAccent: team => team.color}),
});

for (const status of ['HT', 'FINAL']) {
  test(`career ${status} card uses the played fixture instead of default club indices`, () => {
    const html = runInNewContext(ts.transpile(card + `\nmatchCard('${status}');`), {
      ticket: {career: {}}, opponent: () => 1,
      home, matchOpponent: away, burners: home,
      homeScore: 6, awayScore: 1,
      facts: {control: [39, 61], passes: [29, 14], tackles: [11, 2], fouls: [2, 0], corners: [0, 0], yellow: [0, 0], metres: [100, 100]},
      careerGoals: [{club: 1, player: 'Bruno', minute: 18}],
      rivalHeadshot: () => 'bruno.png', headshots: {},
      longRange: false, mystery: false, house: false, street: false,
      careerShots: [37, 7], onTarget: [20, 2], woodwork: [3, 0],
      clubAccent: team => team.color, ...exports,
    });
    assert.match(html, /Goal Dancers FC/);
    assert.match(html, /src="dancers.png"/);
    assert.match(html, /--team-color:red/);
    assert.match(html, /Bruno/);
    assert.match(html, /6 – 1/);
    assert.doesNotMatch(html, /Whiff City|whiff.png|--team-color:blue/);
  });
}
