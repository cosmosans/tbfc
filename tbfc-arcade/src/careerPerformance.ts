import type { CareerLiveEvidence } from "./achievements/careerLive.ts";
import { matchHighlights } from "./careerHighlights.ts";
import { matchFeedback } from "./careerFeedback.ts";
import {
  awardDevelopment,
  developmentConfig,
  developmentThreshold,
  type AttributeValues,
} from "./careerDevelopment.ts";
import { bios } from "./lineupRoles.ts";
import type { Career, Report } from "./careerSeason.ts";
export type CareerAuditEvent = {
  sequence: number;
  minute: number;
  kind: string;
  details: Record<string, string | number | boolean | null>;
};
export type MatchEvidence = {
  careerChallenges?: CareerLiveEvidence;
  tackleEscapes?: number;
  successfulTakeOns?: number;
  combinationBonus?: Partial<AttributeValues>;
  recoverySprintSeconds?: number;
  auditEnabled: boolean;
  audit: CareerAuditEvent[];
  auditDropped: number;
  halfMinutes: number;
  perfectPasses: number;
  humanPerfectPasses: number;
  humanThroughBalls: number;
  positionMinutes: Record<string, number>;
  activeMinutes: number;
  humanPassAttempts: number;
  humanPassCompletions: number;
  humanChances: number;
  humanTackles: number;
  humanShots: number;
  humanOnTarget: number;
  minutes: number;
  distance: number;
  chances: number;
  passesAttempted: number;
  interceptions?: number;
  humanInterceptions?: number;
  passesCompleted: number;
  tackles: number;
  shots: number;
  onTarget: number;
  humanGoals: number;
  meaningfulPasses: number;
  sprintSeconds: number;
  resisted: number;
  humanMinutes: number;
  fouls: number;
  foulsDrawn: number;
};
export const emptyEvidence = (): MatchEvidence => ({
  tackleEscapes: 0,
  successfulTakeOns: 0,
  auditEnabled: false,
  audit: [],
  auditDropped: 0,
  halfMinutes: 3.5,
  perfectPasses: 0,
  humanPerfectPasses: 0,
  humanThroughBalls: 0,
  positionMinutes: {},
  activeMinutes: 0,
  humanPassAttempts: 0,
  humanPassCompletions: 0,
  humanChances: 0,
  humanTackles: 0,
  humanShots: 0,
  humanOnTarget: 0,
  minutes: 0,
  distance: 0,
  chances: 0,
  passesAttempted: 0,
  interceptions: 0,
  humanInterceptions: 0,
  passesCompleted: 0,
  tackles: 0,
  shots: 0,
  onTarget: 0,
  humanGoals: 0,
  meaningfulPasses: 0,
  sprintSeconds: 0,
  resisted: 0,
  humanMinutes: 0,
  fouls: 0,
  foulsDrawn: 0,
});
export type IndividualReport = {
  version: 1;
  fixtureId: string;
  rosterId: string;
  evaluation: {
    categories: number[];
    weights: readonly number[];
    confidence: number;
    rawScore: number;
    config: typeof performanceConfig;
  } | null;
  tuning: typeof developmentConfig;
  developmentBreakdown: ReturnType<
    typeof developmentContributions
  >["breakdown"];
  division: string;
  multiplier: number;
  position: string;
  minutes: number | null;
  stars: number | null;
  label: string;
  overall?: string;
  highlights?: string[];
  opportunities?: string;
  feedback: string[];
  feedbackProfiles: string[];
  stats: Record<string, number | null>;
  events: { kind: string; minute: number; related?: string }[];
  changes: ReturnType<typeof awardDevelopment>;
};
export const ratingLabelsByHalf = [
  "Nightmare",
  "Very Poor",
  "Poor Performance",
  "Not Your Night",
  "Not Your Night",
  "Average",
  "Solid Performance",
  "Good Performance",
  "Excellent",
  "Player of the Match",
  "Player of the Match",
];
export const performanceConfig = {
  baseline: 2.5,
  contributionScale: 3,
  confidenceMinutes: 20,
  ownGoalPenalty: 0.5,
};
// Fixed identities: preserve defender evaluation and blend the old attacking roles.
export const positionWeights = {
  Defender: [0.1, 0.15, 0.4, 0.15, 0.2],
  Attacker: [0.3, 0.3, 0.15, 0.1, 0.15],
  Goalkeeper: [0.1, 0.2, 0.4, 0.1, 0.2],
} as const;

export function developmentContributions(
  e: MatchEvidence | undefined,
  multiplier: number,
  attributes: Partial<AttributeValues> = {},
) {
  const { sources: w, limits } = developmentConfig;
  const durationScale = 3.5 / Math.max(2, e?.halfMinutes ?? 3.5);
  const raw: AttributeValues = {
    Passing: 0,
    Pace: 0,
    Tackling: 0,
    Finishing: 0,
    Dribbling: 0,
    Stamina: 0,
  };
  const efficiency: AttributeValues = {
    Passing: 1,
    Pace: 1,
    Tackling: 1,
    Finishing: 1,
    Dribbling: 1,
    Stamina: 1,
  };
  if (e && e.humanMinutes > 0) {
    raw.Passing =
      (e.meaningfulPasses * w.meaningfulPass +
        e.humanChances * w.chanceCreated +
        e.humanPerfectPasses * w.perfectPass +
        e.humanThroughBalls * w.throughBall) *
      durationScale;
    raw.Pace = e.sprintSeconds * w.sprintSecond; // Sprint seconds are already normalized during collection.
    raw.Tackling =
      (e.humanTackles * w.tackleWon +
        (e.humanInterceptions ?? 0) * w.interception) *
      durationScale;
    raw.Finishing =
      (e.humanGoals * w.goal + e.humanOnTarget * w.onTarget) * durationScale;
    raw.Dribbling =
      (e.resisted * w.resistedTackle +
        (e.successfulTakeOns ?? 0) * w.successfulTakeOn +
        (e.tackleEscapes ?? 0) * w.tackleEscape) *
      durationScale;
    raw.Stamina = e.activeMinutes * w.activeMinute; // Football minutes, independent of real match length.
    efficiency.Passing = e.humanPassAttempts
      ? Math.min(1, e.humanPassCompletions / e.humanPassAttempts)
      : 0;
    efficiency.Finishing = e.humanShots
      ? Math.min(1, e.humanOnTarget / e.humanShots)
      : 0;
  }
  const earned = {} as AttributeValues;
  const breakdown = {} as Record<
    keyof AttributeValues,
    {
      base: number;
      efficiency: number;
      limit: number;
      division: number;
      creditedContribution: number;
      qualified: boolean;
      quality: number;
      grade: number;
      threshold: number;
      awarded: number;
      combinationBonus: number;
    }
  >;
  for (const stat of Object.keys(raw) as (keyof AttributeValues)[]) {
    const combinationBonus =
      e && e.humanMinutes > 0
        ? Math.max(0, e.combinationBonus?.[stat] ?? 0)
        : 0;
    const points =
      Math.max(0, Number.isFinite(raw[stat]) ? raw[stat] : 0) +
      combinationBonus;
    const creditedContribution = Math.min(
      limits[stat],
      points * efficiency[stat] * multiplier,
    );
    const pacing = developmentConfig.pacing,
      rating = attributes[stat] ?? 70;
    const threshold = developmentThreshold(rating);
    const difficulty =
      1 +
      0.25 *
        Math.max(
          0,
          (rating - pacing.slowdownStartsAt) / (99 - pacing.slowdownStartsAt),
        );
    const quality =
      creditedContribution / pacing.normalContribution[stat] / difficulty;
    const qualified = quality >= pacing.goodScore;
    const grade = quality >= pacing.greatScore ? 3 : qualified ? 2 : 1;
    earned[stat] = rating >= 99 || !qualified ? 0 : 1;
    breakdown[stat] = {
      combinationBonus,
      base: points,
      efficiency: efficiency[stat],
      limit: limits[stat],
      division: multiplier,
      creditedContribution,
      qualified,
      quality,
      grade,
      threshold,
      awarded: earned[stat],
    };
  }
  return { earned, breakdown, durationScale };
}
export function finalizeIndividual(c: Career, r: Report) {
  if (c.careerType === "team" || c.careerType === "captain" || r.individual)
    return;
  const id = `${c.id}:${c.season}:${c.round}`;
  const e = r.simulated ? undefined : r.evidence;
  const ratingGoals = r.goals.filter((g) => !g.simulated);
  const played = r.played.includes(c.player);
  const goals = r.goals.filter(
    (g) => !g.ownGoal && g.club === 0 && g.player === c.player,
  ).length;
  const playedGoals = ratingGoals.filter(
    (g) => !g.ownGoal && g.club === 0 && g.player === c.player,
  ).length;
  const playedAssists = ratingGoals.filter(
    (g) => !g.ownGoal && g.club === 0 && g.assist === c.player,
  ).length;
  const assists = r.goals.filter(
    (g) => !g.ownGoal && g.club === 0 && g.assist === c.player,
  ).length;
  const yellows = (r.events ?? []).filter(
    (x) => x.kind === "yellow" && x.club === 0 && x.player === c.player,
  ).length;
  const position = bios[c.player]?.[1] ?? "Attacker";
  const weights =
    positionWeights[position as keyof typeof positionWeights] ??
    positionWeights.Attacker;
  const minutes = e?.minutes ?? null;
  const accuracy =
    e && e.passesAttempted ? e.passesCompleted / e.passesAttempted : null;
  let stars: number | null = null;
  let evaluation: IndividualReport["evaluation"] = null;
  if (played && e && e.minutes > 0) {
    const confidence = Math.min(
      1,
      e.minutes / performanceConfig.confidenceMinutes,
    );
    const categories = [
      Math.min(1, (playedGoals + playedAssists * 0.7) / 2) *
        (e.shots >= 5
          ? Math.min(
              1,
              (playedGoals + e.onTarget * 0.5) / Math.max(1, e.shots * 0.5),
            )
          : 1),
      accuracy === null || e.passesAttempted < 5 ? 0 : (accuracy - 0.65) * 2,
      Math.min(1, e.tackles / 5),
      Math.min(1, e.distance / 600),
      e.fouls === 0 && yellows === 0 && e.tackles >= 2
        ? 0.5
        : -Math.min(1, e.fouls * 0.2 + yellows * 0.4),
    ];
    const score = categories.reduce((sum, v, i) => sum + v * weights[i], 0);
    // Four and a half stars or above earns the Player of the Match designation, not a separate award gate.
    const rawScore =
      performanceConfig.baseline +
      score * performanceConfig.contributionScale * confidence -
      ratingGoals.filter((g) => g.ownGoal && g.player === c.player).length *
        performanceConfig.ownGoalPenalty;
    evaluation = {
      categories,
      weights: [...weights],
      confidence,
      rawScore,
      config: { ...performanceConfig },
    };
    stars = Math.max(0, Math.min(5, Math.round(rawScore * 2) / 2));
  }
  const selected = matchFeedback(
    id,
    e,
    r.simulated ? goals : playedGoals,
    r.simulated ? assists : playedAssists,
    yellows,
    r.score[0] > r.score[1],
    played,
    {
      stars,
      position,
      cleanSheet: r.score[1] === 0,
      winningGoal:
        r.score[0] > r.score[1] &&
        ratingGoals
          .filter((g) => g.club === 0)
          .sort((a, b) => a.minute - b.minute)[r.score[1]]?.player === c.player,
      lateEqualizer:
        r.score[0] === r.score[1] &&
        (() => {
          const last = [...ratingGoals]
            .sort((a, b) => a.minute - b.minute)
            .at(-1);
          return (
            !!last &&
            !last.ownGoal &&
            last.club === 0 &&
            last.player === c.player &&
            last.minute >= 40
          );
        })(),
      ownGoals: ratingGoals.filter((g) => g.ownGoal && g.player === c.player)
        .length,
      debut: ![
        ...(c.history ?? []).flatMap((s) => s.reports),
        ...(c.reports ?? []),
      ].some(
        (previous) => previous !== r && previous.played.includes(c.player),
      ),
      previous: [
        ...(c.history ?? []).flatMap((s) => s.reports),
        ...(c.reports ?? []),
      ]
        .filter((previous) => previous !== r)
        .slice(-2)
        .flatMap((previous) => previous.individual?.feedback ?? []),
    },
  );
  const feedback = selected.paragraphs;
  const multiplier = developmentConfig.developmentDivision[c.division];
  const { earned, breakdown } = developmentContributions(
    e,
    multiplier,
    c.attributes,
  );
  const changes = awardDevelopment(c, id, earned);
  r.individual = {
    version: 1,
    fixtureId: id,
    evaluation,
    rosterId: c.development?.rosterId ?? `tbfc:${bios[c.player]?.[0]}`,
    tuning: structuredClone(developmentConfig),
    developmentBreakdown: breakdown,
    division: c.division,
    multiplier,
    position,
    minutes,
    stars,
    label: stars === null ? "N/A" : ratingLabelsByHalf[stars * 2],
    feedback,
    feedbackProfiles: selected.profiles,
    stats: {
      Goals: goals,
      Assists: r.simulated ? null : assists,
      "Own goals": r.goals.filter((g) => g.ownGoal && g.player === c.player)
        .length,
      "Passes attempted": e?.passesAttempted ?? null,
      "Passes Completed": e?.passesCompleted ?? null,
      Interceptions: e?.interceptions ?? null,
      "Perfect passes": e?.perfectPasses ?? null,
      "Passing accuracy": accuracy === null ? null : Math.round(accuracy * 100),
      "Chances Created": e?.chances ?? null,
      Tackles: e?.tackles ?? null,
      Fouls: e?.fouls ?? null,
      "Fouls drawn": e?.foulsDrawn ?? null,
      "Yellow cards": r.simulated ? null : yellows,
      Shots: e?.shots ?? null,
      "Shots on target": e?.onTarget ?? null,
      "Tackle escapes": e?.tackleEscapes ?? null,
      "Successful take-ons": e?.successfulTakeOns ?? null,
      "Distance (metres)": e ? Math.round(e.distance) : null,
      Minutes: minutes === null ? null : Math.round(minutes),
    },
    events: [
      ...r.goals.flatMap((g) =>
        g.ownGoal
          ? g.player === c.player
            ? [{ kind: "Own goal", minute: g.minute }]
            : []
          : g.club !== 0
            ? []
            : g.player === c.player
              ? [{ kind: "Goal", minute: g.minute, related: g.assist }]
              : g.assist === c.player
                ? [{ kind: "Assist", minute: g.minute, related: g.player }]
                : [],
      ),
      ...(r.events ?? [])
        .filter(
          (x) => x.club === 0 && x.player === c.player && x.kind === "yellow",
        )
        .map((x) => ({ kind: "Yellow card", minute: x.minute })),
    ].sort((a, b) => a.minute - b.minute),
    changes,
  };
  // Keep the legacy pair for audit compatibility; new sections have explicit meanings.
  r.individual.overall = selected.paragraphs[0].replace(
    /\. ([A-Z])/g,
    (_, initial: string) => "; " + initial.toLowerCase(),
  );
  r.individual.opportunities = selected.paragraphs[1];
  const reports = c.reports ?? [];
  const previousReport = reports.at(-1) === r ? reports.at(-2) : reports.at(-1);
  r.individual.highlights = matchHighlights(
    id,
    r.individual.stats,
    r.individual.events,
    previousReport?.individual?.stats,
  );
}
