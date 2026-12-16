import { awardDevelopment, startingAttributes, developmentConfig, type AttributeValues, type DevelopmentState } from './careerDevelopment.ts';
import { developmentContributions, type MatchEvidence } from './careerPerformance.ts';
import { playerRatings, ratingLabels } from './playerRatings.ts';
import { bios } from './lineupRoles.ts';
import type { Career, Report } from './careerSeason.ts';

export type SquadGrowth = {
  fixtureId: string; season: number; round: number; opponent: string; minutes: number;
  changes: NonNullable<ReturnType<typeof awardDevelopment>>;
  breakdown: ReturnType<typeof developmentContributions>['breakdown'];
  tuning: typeof developmentConfig;
};
export type SquadPlayerDevelopment = { name: string; attributes: AttributeValues; development: DevelopmentState; history: SquadGrowth[] };
export function initializeSquadDevelopment(c: Career) {
  if (!c.captain) return;
  const squad = c.captain.development ??= {};
  for (const [name, bio] of Object.entries(bios)) {
    const id = `tbfc:${bio[0]}`, ratings = playerRatings[bio[0]];
    if (!ratings || squad[id]) continue;
    const stock = Object.fromEntries(ratingLabels.map((label, i) => [label, ratings[i]])) as AttributeValues;
    const {attributes, multiplier} = startingAttributes(stock);
    squad[id] = {name, attributes: {...attributes}, development: {version: 1, rosterId: id, stock, start: {...attributes}, multiplier, progress: Object.fromEntries(ratingLabels.map(label => [label, 0])) as AttributeValues, processed: []}, history: []};
  }
}
export function finalizeSquadDevelopment(c: Career, report: Report) {
  if (!c.captain || report.squadGrowth) return;
  initializeSquadDevelopment(c);
  const fixtureId = `${c.season}:${c.round}`;
  const growth: Record<string, SquadGrowth> = {};
  for (const [name, evidence] of Object.entries(report.squadEvidence ?? {})) {
    const player = c.captain.development?.[`tbfc:${bios[name]?.[0]}`];
    if (!player || evidence.minutes <= 0) continue;
    // The shared engine's human* fields mean qualifying actor evidence here.
    // This adapter is local to Captain Career: Player Career stays human-only.
    const {earned, breakdown} = developmentContributions(evidence, developmentConfig.developmentDivision[c.division], player.attributes);
    const adapter = {attributes: player.attributes, development: player.development} as Career;
    const changes = awardDevelopment(adapter, fixtureId, earned);
    if (!changes) continue;
    const entry: SquadGrowth = {fixtureId, season: c.season, round: c.round, opponent: report.context?.opponent ?? '', minutes: evidence.minutes, changes, breakdown, tuning: structuredClone(developmentConfig)};
    player.history.push(entry);
    growth[name] = entry;
  }
  report.squadGrowth = growth;
}
