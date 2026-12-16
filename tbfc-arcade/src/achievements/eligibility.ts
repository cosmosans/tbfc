import type { GameMode, MatchRules } from "../matchRules.ts";
import {
  classicRules,
  streetRules,
  streetPreferences,
  firstToFiveRules,
  infernoRules,
  beatTheClockRules,
} from "../matchRules.ts";

export type EligibilityClass =
  | "humanAction"
  | "competitive"
  | "modeSpecific"
  | "environmental"
  | "participation"
  | "training"
  | "career";
export type Policy = {
  class: EligibilityClass;
  modes?: string[];
  stadiums?: string[];
  halfMinutes?: number[];
  difficulties?: string[];
  modifiers?: string[];
  humanOpponents?: boolean;
  seasonOnly?: boolean;
  customParticipation?: boolean;
};
export type Context = {
  matchId: string;
  mode: GameMode | "practice";
  stadium: string;
  difficulty: string;
  controlStyles: string[];
  halfMinutes: number | null;
  modifiers: string[];
  humanTeams: number[];
  aiTeams: number[];
  debug: boolean;
  replay: boolean;
  simulated: boolean;
  attract: boolean;
  seasonSaveId?: string;
  invalidated: boolean;
  competitiveInvalidated: boolean;
};
export const releaseModes = [
  "classic",
  "street",
  "snowpocalypse",
  "longRange",
  "firstToFive",
  "inferno",
  "survival",
  "beatTheClock",
  "airBalls",
  "mysteryMatch",
  "penaltyShootout",
  "houseRules",
];
export const releaseStadiums = [
  "school",
  "westend",
  "southside",
  "mill",
  "eastside",
  "topdeck",
];
// Registry IDs from houseRules/mysteryMatch. All gameplay modifiers fail closed;
// presentation/control settings never enter this registry.
export const modifierImpact = {
  normal: "neutral",
  ...Object.fromEntries(
    [
      "inferno",
      "secondWind",
      "noRules",
      "survival",
      "theWall",
      "weakKeepers",
      "superCurve",
      "shootOnSight",
      "aerialAssist",
      "superSprint",
      "blackIce",
      "longRange",
      "doublePoints",
      "turbo",
      "slowMotion",
      "moonBall",
      "heavyBall",
    ].map((id) => [id, "gameplay"]),
  ),
} as Record<string, "gameplay" | "neutral">;
export function contextForRules(
  rules: MatchRules,
  extra: Partial<Context> = {},
): Context {
  const standard =
    rules.mode === "street"
      ? streetRules(
          streetPreferences({
            teamSize: rules.teamSize,
            court: rules.court,
            winCondition: rules.winCondition,
            halfMinutes: rules.halfMinutes,
          }),
        )
      : rules.mode === "firstToFive"
        ? firstToFiveRules(rules.targetScore)
        : rules.mode === "inferno"
          ? infernoRules()
          : rules.mode === "beatTheClock"
            ? beatTheClockRules()
            : { ...classicRules(), mode: rules.mode };
  const changedRules =
    rules.mode !== "houseRules" &&
    Object.keys({ ...standard, ...rules }).some(
      (key) =>
        JSON.stringify(rules[key as keyof MatchRules]) !==
        JSON.stringify(standard[key as keyof MatchRules]),
    );
  return {
    matchId: "preview",
    mode: rules.mode,
    stadium: rules.arena ?? "school",
    difficulty: "beginnerLeague",
    controlStyles: ["arcade"],
    halfMinutes: rules.halfMinutes ?? 3.5,
    modifiers: [
      ...(rules.house?.modifiers ?? []),
      ...(changedRules ? ["nonstandard-rules"] : []),
    ],
    humanTeams: [0],
    aiTeams: [1],
    debug: false,
    replay: false,
    simulated: false,
    attract: false,
    invalidated: false,
    competitiveInvalidated: false,
    ...extra,
  };
}
export function eligible(c: Context, p: Policy): boolean {
  if (p.class === "career") return false; // Career unlock rules are not implemented yet.
  if (
    c.invalidated ||
    c.debug ||
    c.replay ||
    c.simulated ||
    c.attract ||
    !c.humanTeams.length
  )
    return false;
  if (p.modes && !p.modes.includes(c.mode)) return false;
  if (p.stadiums && !p.stadiums.includes(c.stadium)) return false;
  if (p.seasonOnly && !c.seasonSaveId) return false;
  if (p.difficulties && !p.difficulties.includes(c.difficulty)) return false;
  if (
    p.halfMinutes &&
    (c.halfMinutes === null || !p.halfMinutes.includes(c.halfMinutes))
  )
    return false;
  if (c.mode === "practice") return p.class === "training";
  if (!releaseModes.includes(c.mode) || p.class === "training") return false;
  if (p.class === "humanAction") return c.mode !== "mysteryMatch";
  if (c.mode === "houseRules" || c.mode === "mysteryMatch")
    return p.class === "participation" && p.customParticipation === true;
  if (
    c.modifiers.some(
      (m) => modifierImpact[m] !== "neutral" && !p.modifiers?.includes(m),
    )
  )
    return false;
  if (p.class === "competitive") {
    if (
      c.competitiveInvalidated ||
      c.mode !== "classic" ||
      ![2, 3.5, 5].includes(c.halfMinutes ?? 0)
    )
      return false;
  }
  if (p.class === "competitive" || p.class === "modeSpecific") {
    if (
      !p.humanOpponents &&
      (c.humanTeams.length !== 1 ||
        !c.aiTeams.some((t) => !c.humanTeams.includes(t)))
    )
      return false;
  }
  return true;
}
export function eligibilityIndicator(c: Context) {
  if (eligible(c, { class: "competitive" }))
    return {
      state: "enabled",
      label: "Challenges Enabled",
      reason: "This match contributes to competitive challenge progress.",
    };
  const custom = c.mode === "houseRules" || c.mode === "mysteryMatch";
  if (
    !custom &&
    ["modeSpecific", "environmental", "participation", "training"].some(
      (kind) => eligible(c, { class: kind as EligibilityClass }),
    )
  )
    return {
      state: "limited",
      label: "Limited challenges",
      reason:
        c.humanTeams.length > 1
          ? "Human versus human: environmental and participation challenges only."
          : "Only eligible mode, exploration or training challenges can be earned.",
    };
  return {
    state: "disabled",
    label: "Gameplay challenges disabled",
    reason: custom
      ? c.mode === "mysteryMatch"
        ? "Randomized modifiers. House Party participation still counts."
        : "Custom rules. House Party participation still counts."
      : "This match does not contribute to challenge progress.",
  };
}
export function invalidate(
  c: Context,
  change: { gameplayModifier?: string; debug?: boolean; humanTeams?: number[] },
) {
  if (change.gameplayModifier || change.debug) c.invalidated = true;
  if (
    change.humanTeams &&
    JSON.stringify([...new Set(change.humanTeams)].sort()) !==
      JSON.stringify([...c.humanTeams].sort())
  )
    c.invalidated = true;
}
