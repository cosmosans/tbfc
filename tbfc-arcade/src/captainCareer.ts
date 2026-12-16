import {recordCareerSleep, type SleepProgress} from './achievements/careerRoutine.ts';
import { syncTraining, type TrainingState } from "./captainTraining.ts";
import type { VibeState } from "./captainVibe.ts";
import { syncCaptainInbox, type CaptainInbox } from "./captainInbox.ts";
import {
  initializeSquadDevelopment,
  type SquadPlayerDevelopment,
} from "./squadDevelopment.ts";
import type { CaptainLineupDraft } from "./captainLineup.ts";
import { bios } from "./lineupRoles.ts";
import type { Career, Report } from "./careerSeason.ts";

export type CaptainState = {
  sleepProgress?: SleepProgress;
  version: 1;
  training?: TrainingState;
  vibes?: Record<string, VibeState>;
  vibeTrackingFrom?: {season:number;round:number};
  recognition?: import("./captainRecognition.ts").Recognition[];
  inbox?: CaptainInbox;
  development?: Record<string, SquadPlayerDevelopment>;
  lineupDraft?: CaptainLineupDraft;
  playerId: string;
  introductionSeen: boolean;
  leadershipXp: number;
  openingChat: { playerId: string; text: string }[];
  notifications: string[];
  rewardedEvents: string[];
};

export const captainTitles = [
  "Captain in Training",
  "The Organizer",
  "The Motivator",
  "The Encourager",
  "The Communicator",
  "The Playmaker",
  "The Tactician",
  "The Mentor",
  "The Believer",
  "The Developer",
  "The Professor",
  "The Connector",
  "The Glue",
  "The Guiding Light",
  "The Mastermind",
  "Captain Fantastic",
  "The Heart of the Club",
  "The Architect",
  "The Turf General",
  "The People’s Captain",
];
export const captainTitle = (xp: number) =>
  captainTitles[Math.min(19, Math.floor(Math.max(0, xp) / 100))];
// Initial tuning. Leadership rewards belong to the squad, regardless of play mode.
export const captainXpRules = {
  win: 20,
  draw: 8,
  teamGoal: 2,
  notch: 1,
  attributePoint: 4,
  playerImproved: 3,
};

export function awardCaptainMatch(c: Career, report: Report) {
  if (!c.captain) return;
  const key = `match:${c.season}:${c.round}`;
  if (c.captain.rewardedEvents.includes(key)) return;
  const [forUs, against] = report.pens ?? report.score;
  const entries = Object.values(report.squadGrowth ?? {});
  const changes = entries.flatMap((entry) => Object.values(entry.changes));
  const before = c.captain.leadershipXp;
  const breakdown = {
    result:
      forUs > against
        ? captainXpRules.win
        : forUs === against
          ? captainXpRules.draw
          : 0,
    teamGoals: report.score[0] * captainXpRules.teamGoal,
    notches:
      changes.reduce((sum, change) => sum + (change?.earned ?? 0), 0) *
      captainXpRules.notch,
    attributePoints:
      changes.reduce(
        (sum, change) => sum + (change ? change.after - change.before : 0),
        0,
      ) * captainXpRules.attributePoint,
    playersImproved:
      entries.filter((entry) =>
        Object.values(entry.changes).some(
          (change) => change && change.earned > 0,
        ),
      ).length * captainXpRules.playerImproved,
  };
  const earned = Object.values(breakdown).reduce(
    (sum, value) => sum + value,
    0,
  );
  report.captainExperience = { before, after: before + earned, ...breakdown };
  c.captain.leadershipXp += earned;
  c.captain.rewardedEvents.push(key);
  report.captainXpEarned = earned;
}

export const captainPlayerId = (name: string) => `tbfc:${bios[name]?.[0]}`;
export function captainEligible(name: string) {
  return Boolean(bios[name] && bios[name][1] !== "Goalkeeper");
}
export function captainName(c: Career): string {
  const name = Object.keys(bios).find(
    (name) => captainPlayerId(name) === c.captain?.playerId,
  );
  if (!name || !captainEligible(name))
    throw Error(
      "This captain is not supported. Version 1 requires an outfield Burner.",
    );
  return name;
}

export function initializeCaptain(c: Career, roster: string[]) {
  if (!captainEligible(c.player) || !roster.includes(c.player))
    throw Error("Choose an outfield Burner to captain the team.");
  c.captain = {
    version: 1,
    playerId: captainPlayerId(c.player),
    introductionSeen: false,
    leadershipXp: 0,
    rewardedEvents: [],
    openingChat: roster
      .filter((name) => name !== c.player)
      .slice(0, 3)
      .map((name, i) => ({
        playerId: captainPlayerId(name),
        text: [
          `Let's go, Captain ${c.player}! Burners are in good hands.`,
          "Ready for the next chapter with y’all. #TasteTheTurf",
          "Alright, Captain. Let’s make it a good season!",
        ][i],
      })),
    notifications: [
      "The Burners have chosen you. Your first week as captain starts here.",
    ],
  };
  c.day = -1; // Friday before the first scheduled fixture.
  initializeSquadDevelopment(c);
  protectCaptainAvailability(c);
}

/** The stable save ID is authoritative; `player` is the shared match-engine adapter. */
export function protectCaptainAvailability(c: Career) {
  if (c.careerType !== "captain") return;
  c.player = captainName(c);
  c.week.events = c.week.events.filter((event) => event.name !== c.player);
  c.week.events.unshift({
    name: c.player,
    day: -8,
    answer: "Yes",
    message: "",
  });
}

export function captainAvailability(c: Career, roster: string[]) {
  return roster.map((name) => ({
    name,
    answer:
      c.week.events
        .filter((event) => event.name === name && event.day <= c.day)
        .at(-1)?.answer ?? "Pending",
  }));
}

/** Advance one calendar day only; viewing or reloading the hub never processes a day. */
export function advanceCaptainDay(c: Career) {
  if (c.careerType !== "captain" || !c.captain)
    throw Error("Not a Captain Career.");
  if (c.day >= 5 || c.reports.length !== c.round)
    throw Error("Resolve matchday before going to sleep.");
  c.day++;
  recordCareerSleep(c);
  syncTraining(c);
  syncCaptainInbox(c);
  const arrivals = c.week.events.filter(
    (event) => event.day === c.day && event.name !== c.player,
  );
  c.captain.notifications = arrivals.length
    ? arrivals.map(
        (event) =>
          `${event.name}: ${event.answer === "Yes" ? "confirmed for the next match" : event.answer === "No" ? "unavailable for the next match" : event.answer === "Late" ? "running late on matchday" : "still checking availability"}.`,
      )
    : [
        c.day === 5
          ? "It’s matchday. Review the confirmed squad and choose how you’ll play."
          : "No new availability updates today. The next match is one day closer.",
      ];
}
