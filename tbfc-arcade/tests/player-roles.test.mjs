import test from 'node:test';
import assert from 'node:assert/strict';
import { playerRole } from '../src/playerRoles.ts';
import { bios } from '../src/lineupRoles.ts';
import { opponentAttributes } from '../src/opponentAttributes.ts';
import { emptyEvidence, finalizeIndividual } from '../src/careerPerformance.ts';

test('Burner identities are fixed binary outfield roles with separate keepers', () => {
  for (const [name, [, role]] of Object.entries(bios)) {
    assert.ok(['Defender','Attacker','Goalkeeper'].includes(role));
    assert.equal(playerRole('Turf Burners FC',name),role);
  }
  for (const name of ['Jan','Jeremy','Bjorn','Chris','Mandy']) assert.equal(bios[name][1],'Defender');
  for (const name of ['Meghan','Daniel','José']) assert.equal(bios[name][1],'Attacker');
  assert.equal(bios.Sean[1],'Goalkeeper');
});
test('opponent midfield identities split evenly and every roster member has a stable role', () => {
  const midfield = [];
  for (const [club, roster] of Object.entries(opponentAttributes)) {
    for (const [name, player] of Object.entries(roster)) {
      const role = playerRole(club,name);
      assert.ok(['Defender','Attacker','Goalkeeper'].includes(role));
      if (player.id.endsWith(':player:5')) midfield.push(role);
      if (player.id.endsWith(':player:11')) assert.equal(role,'Goalkeeper');
      assert.equal(playerRole(club,name),role);
    }
  }
  assert.equal(midfield.length,17);
  assert.equal(midfield.filter(role=>role==='Defender').length,9);
  assert.equal(midfield.filter(role=>role==='Attacker').length,8);
});
test('formation minutes cannot change a character assessment role or weighting', () => {
  function evaluate(player, slot) {
    const career={id:'roles',season:1,round:0,player,careerType:'player',division:'beginnerLeague',reports:[],history:[],attributes:{}};
    const report={score:[1,0],goals:[],events:[],played:[player],simulated:false,mode:'burner',evidence:{...emptyEvidence(),minutes:30,humanMinutes:30,positionMinutes:{[slot]:30},passesAttempted:10,passesCompleted:8,tackles:2,distance:400}};
    finalizeIndividual(career,report);
    return report.individual;
  }
  for (const player of ['Jan','Daniel','Meghan']) {
    const defender=evaluate(player,'Defender');
    for (const slot of ['Midfielder','Forward','Goalkeeper']) {
      const report=evaluate(player,slot);
      assert.equal(report.position,bios[player][1]);
      assert.deepEqual(report.evaluation,defender.evaluation);
    }
  }
});
