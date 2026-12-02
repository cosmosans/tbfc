import tasteTheTurf from '../art/challenges/taste-the-turf.png?url';
import mexicanHatTrick from '../art/challenges/mexican-hat-trick.png?url';
import iceKing from '../art/challenges/ice-king.png?url';
import offTheMark from '../art/challenges/off-the-mark.png?url';
import goalMachine from '../art/challenges/goal-machine.png?url';
import certifiedBaller from '../art/challenges/certified-baller.png?url';
import fromTheSpot from '../art/challenges/from-the-spot.png?url';
import threesCompany from '../art/challenges/threes-company.png?url';
import brickWall from '../art/challenges/brick-wall.png?url';
import weAreTurfBurners from '../art/challenges/we-are-turf-burners.png?url';

/** Approved badge batches; challenges without artwork retain their text cards. */
export const challengeBadges:Record<string,string> = {
  'ACH-001':tasteTheTurf,
  'ACH-002':offTheMark,
  'ACH-004':goalMachine,
  'ACH-005':certifiedBaller,
  'ACH-006':fromTheSpot,
  'ACH-008':threesCompany,
  'ACH-012':brickWall,
  'ACH-013':weAreTurfBurners,
  'ACH-024':mexicanHatTrick,
  'EXP-118':iceKing,
};
export const badgePreviewIds=['ACH-006','ACH-008','ACH-012','ACH-013','ACH-002','ACH-004','ACH-005','ACH-001','ACH-024','EXP-118'];
