import type { Career, Sheet } from './careerSeason.ts';
import type { Selection } from './lineup.ts';
import { classicFormations } from './lineupRoles.ts';
import { captainAvailability } from './captainCareer.ts';

export type CaptainLineupDraft = Sheet & { fixture: string; beganIncomplete?:boolean };
const careerShape = (shape: string): Sheet['shape'] =>
  Object.hasOwn(classicFormations, shape) ? shape as Sheet['shape'] : '1-3-3';
const fixtureKey = (c: Career) => `${c.season}:${c.round}`;

/** Only information already revealed to the captain can authorize a selection. */
export function captainLineup(c: Career, roster: string[]): Sheet {
  const draft = c.captain?.lineupDraft;
  const current = draft?.fixture === fixtureKey(c) ? draft : undefined;
  const allowed = new Set(captainAvailability(c, roster).filter(p => p.answer === 'Yes').map(p => p.name));
  const seen = new Set<string>();
  const keep = (name: string) => {
    if (!allowed.has(name) || seen.has(name)) return '';
    seen.add(name);
    return name;
  };
  return {
    shape: careerShape(current?.shape ?? '1-3-3'),
    starters: Array.from({length: 7}, (_, i) => keep(current?.starters[i] ?? '')),
    bench: (current?.bench ?? []).slice(0, 4).map(keep).filter(Boolean),
  };
}

export function saveCaptainLineup(c: Career, roster: string[], selection: Selection) {
  if (!c.captain) throw Error('Lineup Lab requires a captain.');
  const beganIncomplete=(c.captain.lineupDraft?.fixture===fixtureKey(c)&&c.captain.lineupDraft.beganIncomplete)||selection.starters.filter(Boolean).length<=4;
  c.captain.lineupDraft = { ...structuredClone(selection), shape: careerShape(selection.shape), fixture: fixtureKey(c), beganIncomplete };
  c.captain.lineupDraft = { ...captainLineup(c, roster), fixture: fixtureKey(c), beganIncomplete };
}
