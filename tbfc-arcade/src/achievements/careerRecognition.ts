import type {Career} from '../careerSeason.ts';
import {bios} from '../lineupRoles.ts';

/** Recognition snapshots preserve the recipient's Vibe at award time. */
export function recognitionChallenges(career: Career): string[] {
  if (career.careerType !== 'captain' || !career.captain) return [];
  const candidates = new Set<string>();
  for (const entry of career.captain.recognition ?? []) {
    const award = entry.award;
    if (entry.status !== 'awarded' || !award || award.recipientId === entry.captainId) continue;
    candidates.add('CM-097');
    const nominee = entry.nominees.find(n => n.playerId === award.recipientId);
    const identity = Object.entries(bios).find(([, bio]) => `tbfc:${bio[0]}` === award.recipientId);
    if (identity?.[1][1] === 'Goalkeeper') candidates.add('CM-099');
    const validScore = (score:number) => Number.isInteger(score) && score >= 1 && score <= 15;
    if (validScore(award.before) && validScore(award.after)) {
      if (award.before >= 7 && award.before <= 9) candidates.add('CM-102');
      if (award.adjustment > 0 && award.after > award.before && Math.floor((award.after-1)/3) > Math.floor((award.before-1)/3)) candidates.add('CM-103');
    }
    const reports = entry.season === career.season ? career.reports : career.history.find(season => season.season === entry.season)?.reports;
    const report = reports?.[entry.round];
    const name = identity?.[0] ?? nominee?.name;
    if (!report || !name || !report.played.includes(name)) continue;
    if (!report.goals.some(goal => !goal.ownGoal && goal.club === 0 && (goal.player === name || goal.assist === name))) candidates.add('CM-098');
    if (report.score[0] < report.score[1] || (report.score[0] === report.score[1] && report.pens && report.pens[0] < report.pens[1])) candidates.add('CM-100');
  }
  return [...candidates];
}
