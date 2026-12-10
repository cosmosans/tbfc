import { createVibeReactionPlayer } from "./vibeReactions";
import { mountVibeFanfare } from "./vibeFanfare";
import { readRenderPreferences } from "./renderModes";
import { buildTrainingRecap } from "./trainingRecap.ts";
import { showTrainingRecap } from "./trainingRecapView.ts";
import { classicFormations } from "./lineupRoles";
import { captainNews } from "./captainNews";
import { captainXpSummary, animateCaptainXp } from "./captainXpPanel";
import { fitSquadGraph } from "./teamDevelopmentView.ts";
import { showRecognition as showRecognitionView } from "./captainRecognitionView.ts";
import { pendingRecognition } from "./captainRecognition.ts";
import { openBurnerProfile } from "./burnerProfile.ts";
import {
  syncTraining,
  queueTraining,
  startTraining,
  cancelTraining,
  trainingPromise,
  currentTraining,
  dueTraining,
  simulateTraining,
} from "./captainTraining.ts";
import { trainingView, trainingInspector, trainingSummary } from "./captainTrainingView.ts";
import {
  syncCaptainInbox,
  inboxUnread,
  markCaptainMessagesRead,
  respondToInbox,
} from "./captainInbox.ts";
import {
  captainInboxView,
  captainInboxPreview,
  commitmentSummary,
} from "./captainInboxView.ts";
import { rosterDevelopment } from "./teamDevelopmentView.ts";
import { captainLineup, saveCaptainLineup } from "./captainLineup.ts";
import {
  advanceCaptainDay,
  captainAvailability,
  captainEligible,
  captainName,
  captainPlayerId,
  captainTitle,
} from "./captainCareer.ts";
import captainCss from "./captainCareer.css?inline";
import burnerProfileCss from "./burnerProfile.css?inline";
import careerField from "./art/stadium-previews/grant-park-career.jpg?url";
import { escapeMarkup } from "./snapkickGraphic.ts";
import { ensureCaptainBrief } from "./captainBrief.ts";
import { divisionLabel } from "./difficulty.ts";
import { clearWeeklyChat } from "./careerSeason";
import { animateStandings } from "./standingsAnimation";
import { prepareSnapkickAssets } from "./snapkickAssets";
import { snapkickPost } from "./snapkickPost";
import { snapkickId } from "./snapkick.ts";
import snapkickCss from "./snapkick.css?inline";
import {
  hasCareerHighlights,
  watchCareerHighlights,
  clearCareerHighlights,
} from "./careerHighlightSession";
import { animateNotches } from "./notchAnimation";
import {
  animateXpFlames,
  animateXpLevelUp,
  xpFlameTemplate,
} from "./careerXpFlame";
import { careerReportTemplate } from "./careerReportTemplate";
import { careerPlayerHeaderTemplate } from "./careerPlayerHeaderTemplate";
import reportCss from "./careerReport.css?inline";
import { careerAudit } from "./careerAudit.ts";
import { isLocalChallengePreview } from "./achievements/ui";
import { careerBiography, careerArchetype } from "./careerBiographies.ts";
import {
  careerTimelineEntries,
  careerSeasonPlayerStats,
} from "./careerMatchEvents";
import { rivalHeadshot } from "./rivalHeadshots";
import jeremyTrophyLift from "./art/jeremy-trophy-lift.png?url";
import bjornGoalStand from "./art/bjorn-goal-stand.png?url";
import nelsonTrophyLift from "./art/nelson-trophy-lift.png?url";
import nadiaTrophyLift from "./art/nadia-trophy-lift.png?url";
import joseTrophyLift from "./art/jose-trophy-lift.png?url";
import stubbsTrophyLift from "./art/stubbs-trophy-lift.png?url";
import mandyTrophyLift from "./art/mandy-trophy-lift.png?url";
import stevenTrophyLift from "./art/steven-trophy-lift.png?url";
import meghanTrophyLift from "./art/meghan-trophy-lift.png?url";
import pamTrophyLift from "./art/pam-trophy-lift.png?url";
import danielTrophyLift from "./art/daniel-trophy-lift.png?url";
import chrisTrophyLift from "./art/chris-trophy-lift.png?url";
import meghan_new_goal_support from "./art/meghan-new-goal-support.png?url";
import nelson_goal_support from "./art/nelson-goal-support.png?url";
import mandy_new_goal_team from "./art/mandy-new-goal-team.png?url";
import chris_new_goal_stand from "./art/chris-new-goal-stand.png?url";
import seanGroup from "./art/sean-group.png?url";
import steven_new_goal_support from "./art/steven-new-goal-support.png?url";
import daniel_new_goal_support from "./art/daniel-new-goal-support.png?url";
import nadia_new_goal_support from "./art/nadia-new-goal-support.png?url";
import jan_new_goal_support from "./art/jan-new-goal-support.png?url";
import jeremy_new_goal_group from "./art/jeremy-new-goal-group.png?url";
import spider_jose_new_stand from "./art/spider-jose-new-stand.png?url";
import pam_support from "./art/pam-support.png?url";
import stubbs_new_goal_support from "./art/stubbs-new-goal-support.png?url";
import spencer_idle from "./art/spencer-idle.png?url";
import meghanRun from "./art/meghan-new-run.png?url";
import pamRun from "./art/pam-run.png?url";
import janRun from "./art/jan-new-run.png?url";
import mandyRun from "./art/mandy-new-run.png?url";
import jeremyRun from "./art/jeremy-new-run.png?url";
import chrisRun from "./art/chris-new-run.png?url";
import seanRun from "./art/sean-run.png?url";
import stubbsRun from "./art/stubbs-new-run.png?url";
import spencerRun from "./art/spencer-run.png?url";
import joseRun from "./art/jose-run.png?url";
import stevenRun from "./art/steven-new-run.png?url";
import danielRun from "./art/daniel-new-run.png?url";
import bjornRun from "./art/bjorn-run.png?url";
import nelsonRun from "./art/nelson-run.png?url";
import nadiaRun from "./art/nadia-new-run.png?url";
import { audio } from "./matchAudio";
import meghanHead from "./art/headshots/meghan.png?url";
import bjornHead from "./art/headshots/bjorn.png?url";
import felipeHead from "./art/headshots/felipe.png?url";
import felipeRunPreview from "./art/felipe-run-se-preview.png?url";
import felipeIdleFront from "./art/felipe-idle-front.png?url";
import nelsonHead from "./art/headshots/nelson.png?url";
import mandyHead from "./art/headshots/mandy.png?url";
import chrisHead from "./art/headshots/chris.png?url";
import seanHead from "./art/headshots/sean.png?url";
import stevenHead from "./art/headshots/steven.png?url";
import danielHead from "./art/headshots/daniel.png?url";
import nadiaHead from "./art/headshots/nadia.png?url";
import janHead from "./art/headshots/jan.png?url";
import jeremyHead from "./art/headshots/jeremy.png?url";
import joseHead from "./art/headshots/jose.png?url";
import pamHead from "./art/headshots/pam.png?url";
import stubbsHead from "./art/headshots/stubbs.png?url";
import spencerHead from "./art/headshots/spencer.png?url";
import { hint, menuBumper, padBadge } from "./screenUI";
import { scoreRow } from "./leagueBoard";
import {
  burners,
  careerClubs,
  clubAccent,
  careerPool,
  type Fixture,
} from "./opponentSquads";
import {
  bios,
  burnerEligibility,
  selectLineup,
  type Selection,
} from "./lineup";
import { lineupChemistry } from "./lineupChemistry";
import {
  careerRating,
  careerTitle,
  developmentThreshold,
  developmentConfig,
} from "./careerDevelopment";
import { playerRatings, ratingLabels } from "./playerRatings";
import { menuPad, menuDirection } from "./menuPad";
import { menuCursor } from "./menuCursor";
import {
  archivedMessages,
  restoreSnapkickPosts,
  kickoffTime,
  bookRound,
  createCareer,
  calendarTime,
  calendarDate,
  seasonName,
  finishRound,
  nextWeek,
  returnToCareerFriday,
  opponent,
  outcome,
  simulateMatch,
  stage,
  table,
  otherLeagueTable,
  tiers,
  type Career,
} from "./careerSeason";
import { deleteSlot, loadSlot, saveSlot } from "./careerStore";
import { halfDurationLabel, type MatchSettings } from "./matchSettings";
import css from "./career.css?inline";
import { careerCanvasCss } from "./careerCanvasCss";
import { lineupPreviewSprite } from "./lineupPreviewSprite";

const attributeHelp = {
  Passing: {
    effect:
      "Shapes pass speed and placement, and widens the timing window for a perfect pass.",
    growth:
      "Complete passes that move play forward. Well-timed passes, through balls, and chances created add more progress; accuracy helps every contribution count.",
  },
  Pace: {
    effect: "Makes your Burner faster while sprinting.",
    growth:
      "Sprint during attacks, runs to the ball, and defensive recoveries. Sprinting before your team regains possession can add a bonus.",
  },
  Tackling: {
    effect:
      "Improves your odds of winning a challenge. For a goalkeeper, it also helps with saves.",
    growth:
      "Win tackles while controlling your Burner. Recovering the ball and following it with a useful pass can boost the gain.",
  },
  Finishing: {
    effect: "Strengthens shots and your chance of beating the goalkeeper.",
    growth:
      "Score goals and put shots on target. Keep a high share of your shots on target so those attempts earn more progress.",
  },
  Dribbling: {
    effect:
      "Makes it harder for opponents to take the ball from you in a challenge.",
    growth:
      "Carry the ball through pressure and resist tackles while controlling your Burner. Successful escapes, rather than repeated attempts, build progress.",
  },
  Stamina: {
    effect: "Lets you sustain a sprint for longer before tiring.",
    growth:
      "Stay involved throughout a played match: move into attacks, support teammates near the ball, and track back on defense.",
  },
} satisfies Record<
  (typeof ratingLabels)[number],
  { effect: string; growth: string }
>;

const playerRunSheets: Record<string, string> = {
  Meghan: meghanRun,
  Pam: pamRun,
  Jan: janRun,
  Mandy: mandyRun,
  Jeremy: jeremyRun,
  Chris: chrisRun,
  Sean: seanRun,
  Stubbs: stubbsRun,
  Spencer: spencerRun,
  José: joseRun,
  Steven: stevenRun,
  Daniel: danielRun,
  Bjorn: bjornRun,
  Nelson: nelsonRun,
  Nadia: nadiaRun,
  Felipe: felipeRunPreview,
};

// Visible bounds across all eight frames of the preview's southeast run row.
// Normalize the figure, not the padded sprite cell; keep one scale for the whole cycle.
const playerRunBounds: Record<
  string,
  readonly [number, number, number, number, number]
> = {
  Meghan: [54, 17, 4, 49, 49],
  Pam: [68, 20, 9, 54, 60],
  Jan: [64, 23, 9, 54, 59],
  Mandy: [68, 25, 10, 56, 58],
  Jeremy: [60, 19, 4, 48, 45],
  Chris: [48, 13, 2, 45, 48],
  Sean: [68, 23, 10, 55, 58],
  Stubbs: [64, 15, 11, 44, 52],
  Spencer: [68, 23, 10, 56, 59],
  José: [48, 14, 3, 45, 48],
  Steven: [54, 17, 4, 47, 51],
  Daniel: [68, 21, 11, 55, 59],
  Bjorn: [68, 23, 10, 54, 56],
  Nelson: [48, 9, 4, 39, 48],
  Nadia: [68, 23, 10, 54, 58],
  Felipe: [72, 25, 9, 52, 61],
};
function playerRunStyle(name: string) {
  const [cell, left, top, right, bottom] = playerRunBounds[name];
  const scale = (0.75 * cell) / (bottom - top);
  const x = (0.5 - (left + right) / (2 * cell)) * scale * 100;
  const y = (0.5 - (top + bottom) / (2 * cell)) * scale * 100;
  return `background-image:url('${playerRunSheets[name]}');--run-scale:${scale};--run-x:${x}%;--run-y:${y}%`;
}

// Cell size includes transparent padding. Figure height is measured in the front-facing row.
const ceremonySheets: Partial<
  Record<
    string,
    [
      url: string,
      frames: number,
      rows: number,
      cellSize: number,
      figureHeight: number,
    ]
  >
> = {
  Meghan: [meghan_new_goal_support, 9, 8, 54, 46],
  Bjorn: [bjornGoalStand, 15, 8, 68, 44],
  Nelson: [nelson_goal_support, 15, 8, 48, 46],
  Mandy: [mandy_new_goal_team, 13, 8, 68, 45],
  Chris: [chris_new_goal_stand, 9, 8, 48, 46],
  Sean: [seanGroup, 15, 8, 68, 45],
  Steven: [steven_new_goal_support, 13, 8, 54, 45],
  Daniel: [daniel_new_goal_support, 17, 8, 68, 46],
  Nadia: [nadia_new_goal_support, 13, 8, 68, 44],
  Jan: [jan_new_goal_support, 15, 8, 64, 46],
  Jeremy: [jeremy_new_goal_group, 17, 8, 60, 41],
  José: [spider_jose_new_stand, 17, 8, 56, 40],
  Pam: [pam_support, 9, 1, 48, 44],
  Stubbs: [stubbs_new_goal_support, 15, 8, 64, 42],
  Spencer: [spencer_idle, 1, 1, 68, 47],
  Felipe: [felipeIdleFront, 1, 1, 56, 47],
};
const trophyLifts: Partial<
  Record<string, { url: string; figureHeight: number; frames: number }>
> = {
  Jeremy: { url: jeremyTrophyLift, figureHeight: 42, frames: 33 },
  Chris: { url: chrisTrophyLift, figureHeight: 47, frames: 33 },
  Daniel: { url: danielTrophyLift, figureHeight: 44, frames: 27 },
  José: { url: joseTrophyLift, figureHeight: 45, frames: 33 },
  Nadia: { url: nadiaTrophyLift, figureHeight: 47, frames: 33 },
  Stubbs: { url: stubbsTrophyLift, figureHeight: 43, frames: 14 },
  Mandy: { url: mandyTrophyLift, figureHeight: 47, frames: 25 },
  Steven: { url: stevenTrophyLift, figureHeight: 44, frames: 25 },
  Meghan: { url: meghanTrophyLift, figureHeight: 46, frames: 26 },
  Pam: { url: pamTrophyLift, figureHeight: 46, frames: 29 },
  Nelson: { url: nelsonTrophyLift, figureHeight: 44, frames: 33 },
};

function trophyCircle(player: string, roster: string[], trophy = true) {
  const mates = roster.filter(
    (name) => name !== player && ceremonySheets[name],
  );
  return (
    '<div class="cr-ceremony" role="img" aria-label="Turf Burners celebrating around ' +
    player +
    '">' +
    [...mates, player]
      .map((name, i) => {
        const center = name === player;
        const lift = trophy && center && trophyLifts[name];
        if (lift) {
          return `<span class="cr-party-player cr-trophy-lift" style="--cell-scale:${68 / lift.figureHeight};left:50%;top:48%;z-index:48"><i style="background-image:url('${lift.url}');background-size:${lift.frames * 100}% 100%;--frames:${lift.frames};--end:100%;--duration:${lift.frames * 200}ms"></i></span>`;
        }
        const angle = (2 * Math.PI * i) / mates.length;
        const sheet = ceremonySheets[name];
        if (!sheet) {
          const portrait = headshots[name];
          return portrait
            ? `<img class="cr-ceremony-portrait" src="${portrait}" alt="">`
            : "";
        }
        const [url, frames, rows, cellSize, figureHeight] = sheet;
        const x = center ? 50 : 50 + 40 * Math.sin(angle);
        const y = center ? 48 : 47 + 34 * Math.cos(angle);
        return `<span class="cr-party-player" style="--cell-scale:${cellSize / figureHeight};left:${x}%;top:${y}%;z-index:${Math.round(y)};--delay:-${i * 0.13}s"><i style="background-image:url('${url}');background-size:${name === "Spencer" ? 800 : frames * 100}% ${rows * 100}%;--frames:${Math.max(2, frames)};--end:${frames > 1 ? 100 : 0}%;--duration:${frames / 9}s"></i></span>`;
      })
      .join("") +
    "</div>"
  );
}
export const headshots: Partial<Record<string, string>> = {
  Meghan: meghanHead,
  Bjorn: bjornHead,
  Nelson: nelsonHead,
  Mandy: mandyHead,
  Chris: chrisHead,
  Sean: seanHead,
  Steven: stevenHead,
  Daniel: danielHead,
  Nadia: nadiaHead,
  Felipe: felipeHead,
  Jan: janHead,
  Jeremy: jeremyHead,
  José: joseHead,
  Pam: pamHead,
  Stubbs: stubbsHead,
  Spencer: spencerHead,
};

export type Ticket = {
  mode: "burner" | "team";
  career: Career;
  slot: number;
  lineup: Selection;
  fixture: Fixture;
};
export const careerRatings = (c: Career) =>
  careerClubs(c).map((team) => team.stars);
const division = (s: string) => divisionLabel(s);
const btn = (action: string, label: string, primary = false) =>
  `<button data-action="${action}" class="${primary ? "primary" : ""}">${label}</button>`;
const panel = (title: string, body: string, extraClass = "") =>
  `<section class="cr-panel${extraClass ? " " + extraClass : ""}"><h2>${title}</h2>${body}</section>`;
function nextDevelopmentBar(
  c: Career,
  label: (typeof ratingLabels)[number],
  report = c.reports.at(-1) ?? c.history.at(-1)?.reports.at(-1),
  showMatchGain = true,
  previewEarned = 0,
  changes = report?.individual?.changes,
  startBeforeMatch = false,
) {
  const value = c.attributes?.[label] ?? c.development?.start[label] ?? 0;
  const progress = c.development?.progress[label] ?? 0;
  const fraction =
    value === 99 ? 1 : Math.min(1, progress / developmentThreshold(value));
  const change = changes?.[label];
  const segments = developmentConfig.pacing.notchesPerPoint;
  const count = previewEarned
    ? 1 + previewEarned
    : Math.min(segments, Math.round(fraction * segments));
  const before = previewEarned
    ? 1
    : Math.min(
        segments,
        Math.round(
          ((change?.progressBefore ?? progress) /
            (change?.thresholdBefore ?? developmentThreshold(value))) *
            segments,
        ),
      );
  const earned = previewEarned || (change?.earned ?? 0);
  const award = showMatchGain ? earned : count;
  const initialCount = startBeforeMatch && earned > 0 ? before : count;
  const bricks = Array.from(
    { length: segments },
    (_, index) =>
      `<span class="cr-notch-slot"><span class="cr-notch-brick" style="opacity:${index < initialCount ? 1 : 0}"></span></span>`,
  ).join("");
  return `<div class="cr-next-development" data-notch-count="${count}" data-notch-before="${before}" data-notch-earned="${earned}" data-notch-upgrades="${Math.max(0, (change?.after ?? value) - (change?.before ?? value))}" data-notch-segments="${segments}" data-notch-mode="${showMatchGain ? "match" : "total"}" data-notch-max="${value === 99}"><div class="cr-next-progress cr-notch-track" role="progressbar" aria-label="${label} progress to ${value === 99 ? "maximum" : value + 1}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(fraction * 100)}" style="--segments:${segments}">${bricks}</div>${value === 99 ? "<small>MAX</small>" : award > 0 ? `<small class="cr-notch-award" aria-label="${award} ${showMatchGain ? "Notches earned this match" : "Notches toward next upgrade"}"><span class="cr-notch-plus" aria-hidden="true"></span><span aria-hidden="true">${award}</span></small>` : ""}</div>`;
}
function scores(c: Career, week: number) {
  return c.schedule[week].map((_, i) => fixtureRow(c, week, i)).join("");
}
function fixtureRow(
  c: Career,
  week: number,
  index: number,
  includeStage = true,
) {
  const g = c.schedule[week][index],
    label = includeStage && week >= 6 ? stage(week, index) : "";
  if (g.score)
    return scoreRow(
      g.a,
      g.b,
      g.score,
      g.pens ? "FINAL · " + g.pens.join("–") + " PENS" : "FINAL",
      label,
      "vs",
      careerClubs(c),
    );
  return scoreRow(
    g.a,
    g.b,
    null,
    calendarDate({ ...c, round: week }, 5),
    label,
    kickoffTime(g.kickoff!),
    careerClubs(c),
  );
}
function ordinal(n: number) {
  const mod = n % 100;
  return `${n}${mod >= 11 && mod <= 13 ? "th" : (({ 1: "st", 2: "nd", 3: "rd" } as Record<number, string>)[n % 10] ?? "th")}`;
}
const weekDays = ["Fri", "Sat", "Sun", "Mon", "Tue", "Wed", "Thu"];
function weekStrip(c: Career, advancing = false, targetDay = 5) {
  const current = (new Date(calendarTime(c)).getUTCDay() + 2) % 7;
  const cells = weekDays
    .map((day, i) => {
      const offset = c.day - current + i,
        date = new Date(calendarTime(c, offset));
      const label = date.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        timeZone: "UTC",
      });
      const selectable =
        c.careerType !== "captain" &&
        !advancing &&
        c.reports.length === c.round &&
        offset > c.day &&
        offset <= 5;
      return `<li ${i === current ? 'aria-current="date"' : ""}><b>${day}</b><span>${label}</span>${advancing && offset === targetDay ? '<small class="cr-advancing-label" role="status">Advancing Week…</small>' : offset === 5 ? "<small>Matchday</small>" : ""}${selectable ? `<button class="cr-calendar-day" data-action="advance-day-${offset}" aria-label="Advance to ${day}, ${label}${offset === 5 ? ", Matchday" : ""}"></button>` : ""}</li>`;
    })
    .join("");
  return `<ol class="cr-week" aria-label="Career week" style="--day:${current}">${cells}</ol>`;
}
function leagueTableVersion(c: Career) {
  return JSON.stringify([
    c.season,
    table(c),
    ...Object.entries(c.otherLeagues ?? {})
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([tier, league]) => [tier, otherLeagueTable(league!)]),
  ]);
}
function leagueTableUnread(c: Career) {
  return (
    !!c.captain &&
    (c.reports.length > 0 || c.season > 1) &&
    c.leagueTableSeen !== leagueTableVersion(c)
  );
}
function standings(c: Career) {
  const previous = table(c, Math.max(0, Math.min(6, c.reports.length) - 1));
  const movement = (club: number, index: number) => {
    const delta = c.reports.length
      ? previous.findIndex((row) => row.club === club) - index
      : 0;
    return delta
      ? `<span class="cr-table-movement ${delta > 0 ? "up" : "down"}" aria-label="${delta > 0 ? "Up" : "Down"} ${Math.abs(delta)} places">${delta > 0 ? "▲" : "▼"}</span>`
      : "";
  };
  return (
    '<table class="cr-standings"><thead><tr><th>#</th><th class="team">Club</th><th>P</th><th>W</th><th>D</th><th>L</th><th>GD</th><th>Pts</th></tr></thead><tbody>' +
    table(c)
      .map(
        (r, i) =>
          `<tr data-club="${r.club}" class="cr-standings-row ${r.club === 0 ? "tb" : ""}"><td class="position"><strong>${i + 1}</strong></td><td class="team"><img class="cr-crest" src="${careerClubs(c)[r.club].crest}" alt="">${movement(r.club, i)}${careerClubs(c)[r.club].name}</td><td>${r.p}</td><td>${r.w}</td><td>${r.d}</td><td>${r.l}</td><td>${r.gf - r.ga}</td><td>${r.pts}</td></tr>`,
      )
      .join("") +
    "</tbody></table>"
  );
}
function championshipBracket(c: Career) {
  const seeds = table(c, Math.min(6, c.reports.length))
    .slice(0, 4)
    .map((row) => row.club);
  const semifinals = c.schedule[6]?.slice(0, 2) ?? [
    { a: seeds[0], b: seeds[3] },
    { a: seeds[1], b: seeds[2] },
  ];
  const final = c.schedule[7]?.[0];
  const entrant = (club: number | undefined, score?: number, winner = false) =>
    `<div class="cr-bracket-entrant ${winner ? "cr-bracket-winner" : ""}">${club === undefined ? '<span class="cr-bracket-empty">TBD</span>' : `<img src="${careerClubs(c)[club].crest}" alt=""><span>${careerClubs(c)[club].name}</span>`}${score === undefined ? "" : `<b>${score}</b>`}</div>`;
  const match = (
    game:
      | {
          a: number | undefined;
          b: number | undefined;
          score?: [number, number];
          pens?: [number, number];
        }
      | undefined,
    label: string,
    a?: number,
    b?: number,
  ) => {
    const first = game?.a ?? a,
      second = game?.b ?? b;
    const decided = !!game?.score;
    const win = decided
      ? outcome(game as NonNullable<typeof final>)[0]
      : undefined;
    return `<div class="cr-bracket-match"><h3>${label}</h3>${entrant(first, game?.score?.[0], win === first)}${entrant(second, game?.score?.[1], win === second)}${game?.pens ? `<small>Penalties ${game.pens[0]}–${game.pens[1]}</small>` : ""}</div>`;
  };
  const finalistA = semifinals[0]?.score
    ? outcome(semifinals[0])[0]
    : undefined;
  const finalistB = semifinals[1]?.score
    ? outcome(semifinals[1])[0]
    : undefined;
  return `<div class="cr-bracket"><div class="cr-bracket-semis">${match(semifinals[0], "Semifinal 1")}${match(semifinals[1], "Semifinal 2")}</div><div class="cr-bracket-final">${match(final, "Championship Final", finalistA, finalistB)}</div></div>${c.round === 5 ? '<p class="cr-bracket-note">Projected seeds. Final bracket locks after Week 6.</p>' : ""}`;
}
export async function careerHub(
  portraits: Record<string, string>,
  fallSheets: Record<string, string | undefined>,
  settings: MatchSettings,
  resume?: number,
): Promise<Ticket | null> {
  await prepareSnapkickAssets();
  const roster = Object.keys(portraits);
  const root = document.createElement("div");
  root.id = "career";
  const style = document.createElement("style");
  style.textContent =
    careerCanvasCss(
      css +
        "\n" +
        reportCss +
        "\n" +
        snapkickCss +
        "\n" +
        captainCss +
        "\n" +
        burnerProfileCss,
    ) +
    `
    #career {
      --career-pixel: min(0.0260416667vw, 0.0462962963dvh);
      --menu-scale: 2.4;
      --career-header-scale: 2.4;
      inset: 0;
      margin: auto;
      width: min(100vw, 177.7777778dvh);
      height: min(56.25vw, 100dvh);
    }
  `;
  root.append(style);
  const shell = document.createElement("div");
  shell.className = "cr-shell";
  shell.tabIndex = -1;
  root.append(shell);
  document.body.append(root);
  const canvasSize = new ResizeObserver(() => {
    root.style.setProperty(
      "--career-canvas-scale",
      String(root.clientWidth / 3840),
    );
  });
  canvasSize.observe(root);
  const main = document.querySelector("main")!;
  main.inert = true;
  let slot = resume ?? 0,
    c: Career | null = null,
    screen: "slots" | "path" | "setup" | "election" | "hub" | "mode" = "slots",
    fixtureMode: "burner" | "team" | "sim" = "team",
    selectedPlayMode: "burner" | "team" | "sim" | undefined,
    tab = "My Career",
    frame = 0;
  let advancingWeek = false;
  let advanceTargetDay = 5;
  const seenChatMessages = new Set<string>();
  let chatEntranceEndsAt = 0;
  let pollSeen = new Set<string>();
  let pollWeek = "";
  let cursor: ReturnType<typeof menuCursor> | undefined;
  const showRecognition = (...args: Parameters<typeof showRecognitionView>) =>
    showRecognitionView(
      args[0],
      args[1],
      args[2],
      args[3],
      args[4],
      (name) => portraits[name],
    );
  const face = (n: string) =>
    headshots[n]
      ? `<img class="cr-face cr-headshot" src="${headshots[n]}" alt="">`
      : `<span class="cr-face" style="background-image:url('${portraits[n]}')"></span>`;
  function chatRow(
    name: string,
    text: string,
    date: string,
    answer?: string,
    separator = "·",
  ) {
    const tag =
      answer === "No"
        ? '<span class="cr-rsvp no">✕ NO</span>'
        : answer === "Yes" || answer === "Late"
          ? '<span class="cr-rsvp">✓ YES</span>'
          : "";
    return `<div class="msg">${portraits[name] ? face(name) : ""}<div><small>${name} ${separator} ${date}</small><p>${text}${tag}</p></div></div>`;
  }
  function reactionRow(line: string, date: string): string {
    if (line.includes("\n"))
      return line
        .split("\n")
        .map((message) => reactionRow(message, date))
        .join("");
    const separator = line.indexOf(" · ");
    return separator < 0
      ? chatRow("Full Time", line, date)
      : chatRow(line.slice(0, separator), line.slice(separator + 3), date);
  }
  const defaults = () => ({
    careerType: "Player Career",
    player: roster.find(captainEligible)!,
    division: "terminusPremier",
    chaos: "Authentic",
    speed: "10",
  });
  const seasonStatColumns = [
    ["player", "Player"],
    ["appearances", "Appearances"],
    ["goals", "Goals"],
    ["assists", "Assists"],
    ["yellow", "Yellow Cards"],
  ] as const;
  type SeasonStatColumn = (typeof seasonStatColumns)[number][0];
  let seasonStatSort:
    | { column: SeasonStatColumn; ascending: boolean }
    | undefined;
  let viewingUnread = 0;
  let setup = defaults();
  let tabs = ["My Career", "Development", "Team Chat", "League table"];
  return new Promise((resolve) => {
    let disposeElection = () => {};
    let electionSoundPending = false;
    let disposeLineupLab: (() => void) | undefined;
    function leave(ticket: Ticket | null) {
      disposePractice();
      disposeElection();
      disposeLineupLab?.();
      leagueAnimation?.abort();
      cancelAnimationFrame(frame);
      cursor?.destroy();
      canvasSize.disconnect();
      root.remove();
      main.inert = false;
      resolve(ticket);
    }
    async function revealWeek(targetDay = 5) {
      if (!c || advancingWeek) return;
      advancingWeek = true;
      advanceTargetDay = targetDay;
      const career = c;
      draw();
      try {
        while (career.day < targetDay && root.isConnected && c === career) {
          await new Promise((resolve) =>
            setTimeout(
              resolve,
              Math.max(850, chatEntranceEndsAt - performance.now()),
            ),
          );
          if (!root.isConnected || c !== career) return;
          career.day++;
          save();
          // Clear loading in the destination render itself. A second render here
          // would replace the new message nodes and cancel their entrance animations.
          if (career.day >= targetDay) advancingWeek = false;
          draw();
          const chatLog = shell.querySelector<HTMLElement>(".cr-chat-log");
          if (chatLog) chatLog.scrollTop = chatLog.scrollHeight;
        }
      } finally {
        const needsLoadingReset = advancingWeek;
        advancingWeek = false;
        if (needsLoadingReset && root.isConnected && c === career) draw();
      }
    }
    function save() {
      bookRound(c!, careerRatings(c!));
      saveSlot(slot, c!);
    }
    function error(e: unknown) {
      shell.innerHTML = panel(
        "Career save",
        `<p class="cr-error"></p><div class="menu-legend controller-legend">${btn("back", hint("Esc", "B") + " Back to Main Menu")}</div>`,
      );
      shell.querySelector("p")!.textContent = String(e);
    }
    function canSleep() {
      return Boolean(
        c?.captain &&
        screen === "hub" &&
        tab === "My Career" &&
        c.day < 5 &&
        c.reports.length === c.round,
      );
    }
    function lineupReady(career = c) {
      return (
        !career?.captain ||
        captainLineup(career, roster).starters.every(Boolean)
      );
    }
    function canStartMatchday() {
      return (
        screen === "hub" &&
        tab === "My Career" &&
        !advancingWeek &&
        c?.day === 5 &&
        c.reports.length === c.round
      );
    }
    function scrollArea() {
      return (
        shell.querySelector<HTMLElement>(
          ".cc-growth-dialog[open] article, .cc-recognition-dialog[open] article, .cr-timeline-scroll",
        ) ??
        shell.querySelector<HTMLElement>(".cc-inbox-thread") ??
        shell.querySelector<HTMLElement>(
          ".cr-league-content, .cr-dashboard-content, .cr-hub-content",
        ) ??
        root
      );
    }
    function matchTimeline(s: Career, report: Career["reports"][number]) {
      const clubs = careerClubs(s);
      const escape = (value: string) =>
        value.replace(
          /[&<>"']/g,
          (char) =>
            ({
              "&": "&amp;",
              "<": "&lt;",
              ">": "&gt;",
              '"': "&quot;",
              "'": "&#39;",
            })[char]!,
        );
      const player = (name: string, club: number, assisted = false) => {
        const portrait =
          club === 0 ? headshots[name] : rivalHeadshot(clubs[club], name);
        return `<span class="cr-event-person">${portrait ? `<img src="${portrait}" alt="">` : '<span class="cr-event-head-placeholder" aria-hidden="true"></span>'}<span>${assisted ? "Assisted by " : ""}<b>${escape(name)}</b></span></span>`;
      };
      const labels = {
        goal: "Goal",
        yellow: "Yellow card",
        substitution: "Substitution",
      };
      const rows = careerTimelineEntries(report)
        .map((event) => {
          if (event.kind === "divider") {
            const time = `${Math.floor(event.minute)}′`;
            return `<li class="cr-timeline-divider"><strong>${event.label}</strong><time>${time}</time></li>`;
          }
          const details = `<div class="cr-event-detail">${player(event.player, event.club)}${event.kind === "substitution" ? `<small>OFF</small>${event.incoming ? player(event.incoming, event.club) + "<small>ON</small>" : ""}` : ""}</div>`;
          const assist =
            event.kind === "goal" && event.assist
              ? `<div class="cr-event-assister">${player(event.assist, event.club, true)}</div>`
              : "";
          return `<li class="cr-event ${event.club === 0 ? "cr-event-home" : "cr-event-away"}" aria-label="${escape(clubs[event.club]?.name ?? "")} · ${labels[event.kind]} · ${event.minute} minutes"><div class="cr-event-marker"><span class="cr-event-icon cr-event-icon-${event.kind}" role="img" aria-label="${labels[event.kind]}"></span><time>${event.minute}′</time></div>${details}${assist}</li>`;
        })
        .join("");
      return rows
        ? `<ol class="cr-event-timeline" aria-label="Match timeline">${rows}</ol>`
        : '<p class="cr-muted">No recorded match events.</p>';
    }
    function animateAttributes(
      scope: ParentNode = shell,
      report = c?.reports.at(-1) ?? c?.history.at(-1)?.reports.at(-1),
    ) {
      const tiles = Array.from(
        scope.querySelectorAll<HTMLElement>("[data-growth-before]"),
      );
      const notchesFinished =
        screen === "hub" && tab === "Squad Growth"
          ? animateNotches(
              scope,
              false,
              false,
              ".cc-growth-roster [data-notch-count]",
              false,
              true,
              100,
            )
          : animateNotches(scope);
      if (!tiles.length || !c) return notchesFinished;
      if (!report || report.growthPresented) return notchesFinished;
      report.growthPresented = true;
      save(); // Persist presentation state before any animation can be interrupted.
      if (matchMedia("(prefers-reduced-motion: reduce)").matches)
        return notchesFinished;
      const start = performance.now();
      const tick = (now: number) => {
        if (!tiles[0].isConnected) return;
        const t = Math.min(1, (now - start) / 1250),
          ease = 1 - Math.pow(1 - t, 4);
        for (const tile of tiles) {
          // Full rating upgrades are revealed at the notch explosion, not by
          // this independent easing animation.
          if (
            Number(
              tile.querySelector<HTMLElement>("[data-notch-upgrades]")?.dataset
                .notchUpgrades,
            ) > 0
          )
            continue;
          const before = Number(tile.dataset.growthBefore),
            after = Number(tile.dataset.growthAfter),
            careerStart = Number(tile.dataset.growthStart);
          const value = before + (after - before) * ease;
          const current = Math.round(value);
          tile.querySelector("b")!.textContent = String(current);
          const ratingFill = tile.querySelector<HTMLElement>(
            ".cr-attribute-rating-track i",
          );
          if (ratingFill) ratingFill.style.transform = `scaleX(${value / 100})`;
          const growthCurrent =
            tile.querySelector<HTMLElement>(".cr-growth-current");
          const growthDelta =
            tile.querySelector<HTMLElement>(".cr-growth-delta");
          if (growthCurrent) {
            growthCurrent.textContent = String(current);
            growthCurrent.classList.toggle("has-grown", current > careerStart);
          }
          if (growthDelta)
            growthDelta.textContent = `+${Math.max(0, current - careerStart)}`;
        }
        if (t < 1) requestAnimationFrame(tick);
      };
      tick(start);
      return notchesFinished;
    }
    let leagueAnimation: AbortController | undefined;
    let practiceSelection = "";
    let disposePractice = () => {};
    const practiceReactions = new Set<string>();
    function mountPractice() {
      disposePractice();
      const stage = shell.querySelector<HTMLElement>('.cc-planner-stage');
      if (!stage) return;
      const preferences = readRenderPreferences();
      const reduced = preferences.reducedMotion || matchMedia('(prefers-reduced-motion: reduce)').matches;
      const key = `${c?.season}:${c?.round}:${stage.dataset.player}:${stage.dataset.score}`;
      const reaction = createVibeReactionPlayer(stage.querySelector<HTMLElement>('.cc-planner-sprite')!, stage.dataset.player!, {reduced: reduced || practiceReactions.has(key)});
      const atmosphere = mountVibeFanfare(stage, {reduced, reducedFlashing: preferences.reducedFlashing});
      reaction.play(Number(stage.dataset.score));
      atmosphere.update(Number(stage.dataset.score));
      practiceReactions.add(key);
      disposePractice = () => {reaction.dispose(); atmosphere.dispose();};
    }
    function inspectPractice(target: EventTarget | null) {
      if (tab !== 'Practice' || screen !== 'hub' || !c?.captain || !(target instanceof Element)) return;
      const button = target.closest<HTMLElement>('[data-action^="training-inspect-"]');
      if (!button) return;
      const id = button.dataset.action!.slice('training-inspect-'.length);
      if (shell.querySelector<HTMLElement>('.cc-planner-inspector')?.dataset.inspection === id) return;
      practiceSelection = id;
      disposePractice();
      const template = document.createElement('template');
      template.innerHTML = trainingInspector(c, id, face, portraits);
      shell.querySelector('.cc-planner-inspector')?.replaceWith(template.content);
      shell.querySelectorAll<HTMLElement>('.cc-planner-opportunity').forEach(el => el.setAttribute('aria-pressed', String(el.dataset.action === `training-inspect-${id}`)));
      mountPractice();
    }
    let growthStat = 0;
    let inboxPlayer = "";
    let previousDrawTab = "";
    function draw(focus = "") {
      disposePractice();
      disposeElection();
      disposeElection = () => {};
      const enteringSquadGrowth =
        screen === "hub" &&
        tab === "Squad Growth" &&
        previousDrawTab !== "Squad Growth";
      previousDrawTab = screen === "hub" ? tab : "";
      disposeLineupLab?.();
      disposeLineupLab = undefined;
      tabs = c?.captain
        ? [
            "My Career",
            "Squad Growth",
            "Messages",
            "Practice",
            "Lineup Lab",
            "League table",
          ]
        : ["My Career", "Development", "Team Chat", "League table"];
      if (!tabs.includes(tab))
        tab = c?.captain && tab === "Team Chat" ? "Messages" : "My Career";
      leagueAnimation?.abort();
      if (
        screen === "hub" &&
        c &&
        returnToCareerFriday(c, roster, burnerEligibility)
      )
        save();
      if (c?.captain) {
        const messagesChanged = syncCaptainInbox(c);
        const trainingChanged = syncTraining(c);
        if (messagesChanged || trainingChanged) save();
      }
      const weekKey = c ? `${slot}:${c.season}:${c.round}` : "";
      if (weekKey !== pollWeek) {
        pollSeen.clear();
        pollWeek = weekKey;
      }
      const previousScroll = scrollArea().scrollTop;
      const state = c;
      let content = "";
      let navigation = "";
      let modeDialog = "";
      if (screen === "slots") {
        content = panel(
          "Career",
          '<div class="cr-saves">' +
            [0, 1, 2]
              .map((i) => {
                try {
                  const s = loadSlot(i);
                  return btn(
                    "slot" + i,
                    s
                      ? `<span class="cr-save-figure"><div style="display: flex; flex-direction: column; margin-top: -40px;"><strong>${s.player}</strong><small style="margin-top: -.25vw;">${s.careerType === "captain" ? "Captain Career" : "Player Career"}</small><span class="cr-save-sprite" style="${playerRunStyle(s.player).replace("background-image:", "--save-run:")}"></span></div></span><span style="margin-top: -.5vw; color: var(--burner-orange);">Season ${s.season}</span><small style="margin-top: -.5vw;">${division(s.division)}</small>`
                      : `<strong>New Career</strong><small>Slot ${i + 1}</small>`,
                  );
                } catch {
                  return "<p>Slot " + (i + 1) + " · Unable to read save</p>";
                }
              })
              .join("") +
            "</div>",
        );
      } else if (screen === "path") {
        const tile = (
          kind: string,
          title: string,
          description: string,
          art: string,
        ) =>
          `<button class="cc-path-tile" data-action="path-${kind}"><span class="cc-path-art" style="--career-field:url('${careerField}')" aria-hidden="true">${art}</span><span class="cc-path-copy"><strong>${title}</strong><span>${description}</span></span></button>`;
        content = `<header class="cc-path-heading"><h1>CHOOSE YOUR PATH</h1></header><div class="cc-paths">${tile("player", "PLAYER CAREER", "Choose your Burner. Develop your skills, earn your place, rise through the divisions and become a club legend.", `<span class="cc-solo cr-mode-sprite" style="background-image:url('${portraits[setup.player]}')"></span>`)}${tile("captain", "CAPTAIN CAREER", "Become the captain. Develop your teammates, build chemistry, bring the squad together and lead the Burners to glory.", trophyCircle("Pam", roster, false))}</div>`;
      } else if (screen === "election" && state?.captain) {
        content = `<section class="cc-election"><div class="cr-election-modal"><h1>It's ${escapeMarkup(captainName(state))}!</h1><section class="cc-award-stage cc-election-stage"><div class="cc-award-character"><span class="cc-award-sprite" role="img" aria-label="${escapeMarkup(state.player)}" style="background-image:url('${portraits[state.player]}')"></span></div></section><div class="cc-welcome">${state.captain.openingChat.map((message) => chatRow(roster.find((name) => captainPlayerId(name) === message.playerId) ?? "The Burners", escapeMarkup(message.text), "JUST NOW", undefined, "•")).join("")}</div></div></section>`;
      } else if (screen === "setup") {
        const choices = (
          key: keyof typeof setup,
          label: string,
          options: readonly string[],
        ) =>
          `<fieldset><legend>${label}</legend><div class="cr-options">${options.map((v, i) => `<button data-action="pick-${key}-${i}" data-field="${key}" value="${v}" aria-pressed="${setup[key] === v}">${key === "division" ? division(v) : key === "speed" ? halfDurationLabel(Number(v) as MatchSettings["speed"]) : v}</button>`).join("")}</div></fieldset>`;
        const [number, position] = bios[setup.player];
        const grid = roster
          .filter((n) => captainEligible(n))
          .map(
            (n, i) =>
              `<button data-action="pick-player-${i}" data-field="player" value="${n}" aria-pressed="${setup.player === n}">${face(n)}${n}</button>`,
          )
          .join("");
        const playerCareer = setup.careerType === "Player Career";
        const careerDescription = `<div class="cr-career-description"><p class="${playerCareer ? "is-selected" : ""}" aria-hidden="${!playerCareer}">Choose your Burner and build their legacy. Develop their attributes through performances, track individual career statistics, and choose to play as your Burner, control the entire team, or simulate each match.</p><p class="${playerCareer ? "" : "is-selected"}" aria-hidden="${playerCareer}">Become the elected captain. Prepare for each match one day at a time, select your squad, and choose to play as Captain, play as the team, or simulate.</p></div>`;
        const settings =
          careerDescription +
          (playerCareer
            ? ""
            : choices("division", "Starting Division", tiers)) +
          choices("chaos", "Team Availability", ["Authentic", "Chaos"]) +
          `<div class="cr-career-description cr-availability-description"><p style="margin-top: 5px;" class="${setup.chaos === "Authentic" ? "is-selected" : ""}" aria-hidden="${setup.chaos !== "Authentic"}"><strong>Authentic:</strong> You'll have the usual weekly mix of team attendance with random players missing certain matches.</p><p style="margin-top: 5px;" class="${setup.chaos === "Chaos" ? "is-selected" : ""}" aria-hidden="${setup.chaos !== "Chaos"}"><strong>Chaos:</strong> Maybes and absences increase, making lineup planning a little messier. Work runs over, bedtime runs long, and someone is still “five minutes away.”</p></div>` +
          choices("speed", "Half Length", ["20", "10", "5"]);
        content =
          '<div class="cr-setup">' +
          panel(
            playerCareer
              ? "Choose your Burner"
              : "Who will lead Turf Burners FC?",
            `<p style="text-align:center;">${playerCareer ? "Choose the Burner whose rec-league legacy you’ll define." : "Choose the Burner who will guide the team on their rec-league journey."}</p><div class="cr-roster">${grid}</div>`,
            "cr-select-panel",
          ) +
          '<div class="cr-setup-details">' +
          panel(
            "Player Info",
            `<div class="cr-player-info-grid"><div class="cr-player-identity"><div class="cr-hero" data-player="${setup.player}" role="img" aria-label="${setup.player} running" style="${playerRunStyle(setup.player)}"></div><h3>${setup.player}</h3><small>#${number} · ${position}</small><div class="cr-player-archetype">${careerArchetype(setup.player)}</div></div><div class="cr-bars">${`<p>${careerBiography(setup.player).text}</p><ul class="cr-player-traits">${careerBiography(
              setup.player,
            )
              .tags.map((tag) => `<li>${tag}</li>`)
              .join("")}</ul>`}</div></div>`,
            "cr-player-info",
          ) +
          panel("Career Settings", settings, "cr-season-settings") +
          '<button class="cr-start-career" data-action="create">START CAREER</button>' +
          "</div></div>";
      }
      if (screen === "mode" && state) {
        const playerCareer =
          state.careerType === "player" || state.careerType === "captain";
        const candidates = roster.filter(
          (name) => bios[name]?.[1] !== "Goalkeeper",
        );
        const pick = (names: string[]) =>
          names[Math.floor(Math.random() * names.length)];
        const supporting = candidates.filter(
          (name) => !playerCareer || name !== state.player,
        );
        const female = pick(
          supporting.filter((name) => burnerEligibility.has(name)),
        );
        const male = pick(
          supporting.filter((name) => !burnerEligibility.has(name)),
        );
        const third = pick(
          candidates.filter((name) => name !== female && name !== male),
        );
        const trio = [female, male, third];
        const leadIndex = Math.floor(Math.random() * trio.length);
        const lead = playerCareer ? state.player : trio.splice(leadIndex, 1)[0];
        const teammates = playerCareer ? [female, male] : trio;
        const simulatedBurner = playerCareer ? state.player : pick(candidates);
        const sprite = (name: string, pose: string) =>
          `<span class="cr-mode-sprite ${pose}" style="background-image:url('${portraits[name]}')"></span>`;
        modeDialog = `<dialog class="cr-play-dialog" data-mode-count="${playerCareer ? 3 : 2}" tabindex="-1" aria-labelledby="cr-play-title"><section class="cr-mode"><h1 id="cr-play-title" style="color: var(--burner-orange);">How will you play?</h1><div class="cr-mode-options" style="--mode-count:${playerCareer ? 3 : 2}">${playerCareer ? `<button data-action="mode-burner" aria-pressed="${selectedPlayMode === "burner"}"><span class="cr-mode-art" aria-hidden="true">${sprite(state.player, "cr-mode-lead")}</span><span><b>${state.careerType === "captain" ? "PLAY AS CAPTAIN" : "PLAY AS BURNER"}</b><small>Control ${state.player} exclusively</small></span></button>` : ""}<button data-action="mode-team" aria-pressed="${selectedPlayMode === "team"}"><span class="cr-mode-art cr-mode-team-art" aria-hidden="true">${teammates.map((name, i) => sprite(name, `cr-mode-wing cr-mode-wing-${i}`)).join("")}${sprite(lead, "cr-mode-lead")}</span><span><b>PLAY AS TEAM</b><small>Control the entire squad</small></span></button><button data-action="mode-sim" aria-pressed="${selectedPlayMode === "sim"}"><span class="cr-mode-art cr-mode-sim-art" aria-hidden="true">${sprite(simulatedBurner, "cr-mode-lead cr-mode-digital")}</span><span><b>SIMULATE MATCH</b><small>Advance to the final result</small></span></button></div></section><div class="cr-help menu-legend controller-legend"><span>${hint("Arrows", "LS")} Cursor</span><span>${hint("Enter", "A")} Select</span>${tab === "Team Chat" ? `<span>${hint("PgUp/PgDn", "RS")} Scroll</span>` : ""}<button data-action="menu-back">${hint("Esc", "B")} Back</button><button data-action="continue-mode" ${selectedPlayMode ? "" : "disabled"}>${padBadge("Menu")} Continue to Lineup</button></div></dialog>`;
        if (state.captain) {
          const saved = captainLineup(state, roster);
          const rows = [
            ...classicFormations[saved.shape as keyof typeof classicFormations],
            ["GK"],
          ];
          let index = 0;
          const pitch = `<div class="cc-mode-lineup" aria-label="Saved Lineup Lab formation ${saved.shape}">${rows
            .map(
              (row, r) =>
                `<div class="cc-mode-lineup-row" style="top:${12 + (r * 76) / (rows.length - 1)}%">${row
                  .map((role) => {
                    const name = saved.starters[index++];
                    return `<div class="cc-mode-lineup-player" data-preview-player="${escapeMarkup(name)}"><small>${role}</small>${sprite(name, "")}<b>${escapeMarkup(name)}</b></div>`;
                  })
                  .join("")}</div>`,
            )
            .join("")}</div>`;
          modeDialog = modeDialog
            .replace(
              'class="cr-play-dialog"',
              'class="cr-play-dialog cc-captain-mode"',
            )
            .replace(
              '<div class="cr-mode-options"',
              `${pitch}<div class="cr-mode-options"`,
            )
            .replace("Continue to Lineup", "Start Matchday");
        }
      }
      if (state && (screen === "hub" || screen === "mode")) {
        const s = state,
          done = s.reports.length > s.round,
          gameIndex = s.schedule[s.round].findIndex((g) => !g.a || !g.b);
        const visible = s.week.events.filter((e) => e.day <= s.day);
        const report = s.reports[s.round];
        const archived = archivedMessages(s);
        const total =
          archived +
          visible.filter((e) => e.message).length +
          (done ? s.reaction.split("\n").filter(Boolean).length : 0);
        const incoming = Math.max(0, total - (s.chatReadCount ?? archived));
        if (tab === "Team Chat" && s.chatReadCount !== total) {
          viewingUnread += incoming;
          s.chatReadCount = total;
          saveSlot(slot, s);
        }
        if (tab !== "Team Chat") viewingUnread = 0;
        const unread = tab === "Team Chat" ? viewingUnread : incoming;
        navigation = `<nav class="cr-sections" aria-label="Career sections">${menuBumper("previous", "Previous career section", 'data-action="previous-tab"')}${tabs.map((t, i) => `<button data-action="tab${i}" aria-current="${t === tab ? "page" : "false"}">${t === "Development" ? (s.careerType === "captain" ? "Team Development" : s.careerType === "team" ? "Team Development" : "Player Development") : t}${t === "Lineup Lab" && s.day === 5 && s.reports.length === s.round && !lineupReady(s) ? ' <span class="cr-unread" aria-label="Lineup incomplete">!</span>' : ""}${t === "League table" && leagueTableUnread(s) ? ' <span class="cr-unread cr-league-notification" aria-label="Updated league standings">!</span>' : ""}${t === "Messages" && inboxUnread(s) ? ` <span class="cr-unread">${inboxUnread(s)}</span>` : ""}${t === "Team Chat" && unread ? ` <span class="cr-unread" aria-label="${unread} unread messages">${unread}</span>` : ""}</button>`).join("")}${menuBumper("next", "Next career section", 'data-action="next-tab"')}</nav>`;
        if (tab === "My Career") {
          content += weekStrip(s, advancingWeek, advanceTargetDay);
          const title = !done
            ? "Next Match"
            : stage(s.round, gameIndex).replace(
                /^League/,
                done ? "Last Match" : "Next Match",
              );
          let actions = "",
            summary = "";
          if (done) {
            if (s.round === 7) {
              const place = s.schedule[7].flatMap(outcome).indexOf(0) + 1;
              summary +=
                "<h2>" +
                (place === 1
                  ? division(s.division) + " champions!"
                  : place === 5
                    ? "Fifth place"
                    : "Season complete · Place " + place) +
                "</h2>";
              actions =
                btn("match-timeline", "Match Timeline") +
                btn("season-wrap", "Season wrap-up", true);
            } else
              actions =
                btn("match-timeline", "Match Timeline") +
                btn("next", "Advance Week", true);
          } else
            actions = advancingWeek
              ? '<button class="primary cr-advancing-label" disabled aria-busy="true">Advancing Week…</button>'
              : s.day < 5
                ? btn("advance-week", "Advance Week", true)
                : btn("choose-mode", "Start Matchday", true);
          const buckets: Record<"Yes" | "No", string[]> = { Yes: [], No: [] };
          for (const name of roster) {
            const answer = visible
              .filter((event) => event.name === name)
              .at(-1)?.answer;
            if (answer === "Yes" || answer === "No" || answer === "Late") {
              const pollKey = `${name}:${answer === "No" ? "No" : "Yes"}`;
              const entering = !pollSeen.has(pollKey);
              if (tab === "My Career") pollSeen.add(pollKey);
              buckets[answer === "No" ? "No" : "Yes"].push(
                `<span class="${entering ? "cr-poll-enter" : ""}" role="img" aria-label="${name}" title="${name}">${face(name)}</span>`,
              );
            }
          }
          const poll = Object.entries(buckets)
            .map(
              ([answer, heads]) =>
                `<div class="cr-vote-group"><b>${answer}</b><div>${heads.join("")}</div></div>`,
            )
            .join("");
          const base = playerRatings[bios[s.player][0]]!;
          const captainPlayer = s.captain?.development?.[s.captain.playerId];
          const choices = ratingLabels
            .map((stat, i) => {
              const value =
                captainPlayer?.attributes[stat] ??
                careerRating(s, s.player, stat, base[i]);
              const latestReport =
                s.reports.at(-1) ?? s.history.at(-1)?.reports.at(-1);
              const latestChange = captainPlayer
                ? latestReport?.squadGrowth?.[s.player]?.changes?.[stat]
                : latestReport?.individual?.changes?.[stat];
              const ratingText =
                latestChange &&
                latestChange.after > latestChange.before &&
                latestChange.after === value
                  ? `${latestChange.before} <i class="upgrade-arrow">→</i> ${latestChange.after}`
                  : `${value}`;
              const segments = developmentConfig.pacing.notchesPerPoint;
              const progress =
                captainPlayer?.development.progress[stat] ??
                s.development?.progress[stat] ??
                0;
              const count =
                value === 99
                  ? segments
                  : Math.min(
                      segments,
                      Math.floor(
                        (progress / developmentThreshold(value)) * segments +
                          1e-9,
                      ),
                    );
              const notches = Array.from(
                { length: segments },
                (_, index) =>
                  `<i class="${index < count ? "is-filled" : ""}"></i>`,
              ).join("");
              return `<div class="cr-attribute-summary"><span style="display: flex; align-items: center;">${stat}</span><b>${ratingText}</b><span class="cr-track" aria-hidden="true"><i style="transform:scaleX(${value / 100})"></i></span><span class="cr-summary-notches" role="progressbar" aria-label="${stat}: ${value === 99 ? "maximum rating" : `${count} of ${segments} Notches toward ${value + 1}`}" aria-valuemin="0" aria-valuemax="${segments}" aria-valuenow="${count}" style="--notches:${segments}">${notches}</span></div>`;
            })
            .join("");
          const training = panel(
            "Player development",
            `<button class="cr-development-link" data-action="tab1" aria-label="Open Player Development"></button><div inert><div class="cr-dev-profile"><span class="cr-dashboard-dev-avatar">${xpFlameTemplate(s.xp % 100, s.player, 2 + Math.floor(s.xp / 100))}<span class="cr-dev-sprite" aria-hidden="true" style="background-image:url('${portraits[s.player]}')"></span></span><div><div class="cr-dashboard-player-identity"><div class="player-card-level-number"><span>${1 + Math.floor(s.xp / 100)}</span></div><h3>${escapeMarkup(s.player)}<small>#${bios[s.player][0]} · ${careerTitle(s.xp)} ${bios[s.player][1]}</small></h3></div><div class="cr-rating"><b>${s.xp} XP</b><div class="cr-track"><i style="transform:scaleX(${(s.xp % 100) / 100})"></i></div></div><small>${100 - (s.xp % 100)} XP to next level</small></div></div><div class="cr-training">${choices}</div></div>`,
            "cr-development-preview",
          );
          const previewMessages = [
            ...s.chat.map((e) =>
              e.name === "Full Time"
                ? reactionRow(e.text, e.date)
                : chatRow(e.name, e.text, e.date, e.answer),
            ),
            ...visible
              .filter((e) => e.message)
              .sort((a, b) => a.day - b.day)
              .map((e) =>
                chatRow(e.name, e.message, calendarDate(s, e.day), e.answer),
              ),
            ...(done && s.reaction
              ? s.reaction
                  .split("\n")
                  .filter(Boolean)
                  .map((line) => reactionRow(line, calendarDate(s, 5)))
              : []),
          ]
            .flatMap((markup) =>
              markup.split(/(?=<div class="msg">)/).filter(Boolean),
            )
            .slice(-8);
          const preview = previewMessages
            .join("")
            .replace(/<div/g, "<span")
            .replace(/<\/div>/g, "</span>")
            .replace(/<p>/g, '<span class="cr-chat-preview-text">')
            .replace(/<\/p>/g, "</span>");
          const chatPreview = `<button class="cr-panel cr-chat-preview" data-action="tab2" aria-label="Open Team Chat"><span class="cr-chat-preview-title">Team Chat</span><span class="cr-chat-preview-messages">${preview || "No messages yet."}</span></button>`;
          if (ensureCaptainBrief(s)) saveSlot(slot, s);
          const brief =
            !done &&
            s.day === 5 &&
            s.careerType === "player" &&
            s.captainBrief?.fixtureId === `${s.id}:${s.season}:${s.round}`
              ? `<section class="cr-captain-brief" aria-label="Captain's Match Brief"><div class="cr-captain-identity">${face(s.captainBrief.captain)}<span><strong>${escapeMarkup(s.captainBrief.captain)}</strong><small>CAPTAIN · ${escapeMarkup(s.captainBrief.date)}</small></span></div><p>${escapeMarkup(s.captainBrief.text)}</p></section>`
              : "";
          const dashboard = `<div class="cr-grid cr-dashboard"><aside>${panel(title, `${fixtureRow(s, s.round, gameIndex, false)}${summary}${brief}<div class="cr-actions">${actions}</div>`, "cr-match-card")}${training}</aside><div class="cr-dashboard-middle">${panel("Matchday Poll", poll)}${chatPreview}${done ? panel("Around the league", scores(s, s.round)) : ""}</div><div class="cr-dashboard-league">${s.round >= 5 ? panel("Championship Bracket", championshipBracket(s)) : ""}${panel(division(s.division), `<button class="cr-league-link" data-action="tab${tabs.indexOf("League table")}" aria-label="Open League Table"></button><div inert>${standings(s)}</div>`, "cr-league-card cr-league-preview")}</div></div>`;
          content += dashboard;
          content += btn("delete", "Delete career");
          if (s.captain) {
            const captainXp = s.captain.leadershipXp;
            const captainLevel = Math.min(20, 1 + Math.floor(captainXp / 100));
            const captainDevelopment = panel(
              "Captain Development",
              `<div class="cr-dev-profile cc-captain-profile"><div class="cc-captain-avatar">${xpFlameTemplate(captainXp % 100, s.player, 2 + Math.floor(captainXp / 100))}<span class="cr-dev-sprite" style="background-image:url('${portraits[s.player]}')" aria-hidden="true"></span></div><div><div class="cr-dashboard-player-identity"><div class="player-card-level-number"><span>${captainLevel}</span></div><h3>${escapeMarkup(s.player)}<small>${captainTitle(captainXp)}</small></h3></div><div class="cr-rating"><b>${captainXp} XP</b></div><small>${captainLevel === 20 ? "Maximum captain level" : `${100 - (captainXp % 100)} XP to next level`}</small></div></div><div class="cr-training">${choices}</div>`,
              "cc-captain-record",
            );
            content =
              weekStrip(s) +
              `<div class="cc-overview"><div class="cc-command-column"><section class="cc-command cr-panel"><h2>NEXT MATCH</h2>${fixtureRow(s, s.round, gameIndex, false)}<div class="cr-actions">${done ? actions : s.day < 5 ? btn("captain-sleep", "Go to Sleep", true) : btn("choose-mode", "Start Matchday", true)}</div></section>${captainDevelopment}${trainingSummary(s)}</div><div class="cc-news-column"><section class="cr-panel cc-day-updates"><h2>SQUAD NEWS</h2><ul>${
                captainNews(s)
                  .map(
                    (item) =>
                      `<li class="cc-news-item">${face(item.name)}<span>${escapeMarkup(item.name)}</span>${item.answer ? `<span class="cr-rsvp${item.answer === "No" ? " no" : item.answer === "Yes" ? "" : " cc-rsvp-other"}">${item.answer === "Yes" ? "✓ YES" : item.answer === "No" ? "✕ NO" : escapeMarkup(item.answer.toUpperCase())}</span>` : `<span>${item.key.startsWith("vibe:") ? `<strong class="cc-news-vibe ${item.text.startsWith("+") ? "is-positive" : "is-negative"}">${escapeMarkup(item.text)}</strong>` : item.key.startsWith("award:") ? `named <span class="cc-news-award-star" aria-hidden="true">★</span> <strong style="color:#ffd17a;">Player of the Match</strong>` : escapeMarkup(item.text)}</span>`}</li>`,
                  )
                  .join("") || "<li>No squad updates yet.</li>"
              }</ul></section>${captainInboxPreview(s, face)}</div>${panel("Latest Captain XP", captainXpSummary(s.reports.at(-1) ?? s.history.at(-1)?.reports.at(-1)), "cc-latest-xp")}</div><div class="cc-footer-actions">${btn("delete", "Delete career")}</div>`;
          }
        } else if (tab === "Messages" && s.captain) {
          content = captainInboxView(s, inboxPlayer, face);
        } else if (tab === "Lineup Lab" && s.captain) {
          content = `${commitmentSummary(s)}<div class="cc-lineup-host"></div>`;
        } else if (tab === "Development" || tab === "Squad Growth") {
          const manager = s.careerType === "team" || s.careerType === "captain";
          const names = manager ? roster : [s.player];
          const statRows = names.map((name) => ({
            name,
            stats: careerSeasonPlayerStats(s.reports, name),
          }));
          if (seasonStatSort) {
            const { column, ascending } = seasonStatSort;
            statRows.sort((a, b) => {
              const difference =
                column === "player"
                  ? a.name.localeCompare(b.name)
                  : a.stats[column] - b.stats[column];
              return (
                difference * (ascending ? 1 : -1) ||
                a.name.localeCompare(b.name)
              );
            });
          }
          const rows = statRows
            .map(
              ({ name, stats }) =>
                `<tr><th scope="row"><span class="cr-dev-table-player">${face(name)}${name}</span></th><td>${stats.appearances}</td><td>${stats.goals}</td><td>${stats.assists}</td><td>${stats.yellow}</td></tr>`,
            )
            .join("");
          const headers = seasonStatColumns
            .map(([column, label]) => {
              const active = seasonStatSort?.column === column;
              const direction =
                active && seasonStatSort.ascending ? "ascending" : "descending";
              return `<th scope="col" aria-sort="${active ? direction : "none"}"><button class="cr-stat-sort" data-action="season-sort-${column}" aria-label="Sort by ${label}, ${(active && !seasonStatSort.ascending) || (!active && column === "player") ? "ascending" : "descending"}">${label}<span aria-hidden="true">${active ? (seasonStatSort.ascending ? " ▲" : " ▼") : " ↕"}</span></button></th>`;
            })
            .join("");
          const seasonStats = `<div class="cr-development-table-wrap"><table class="cr-development-table"><thead><tr>${headers}</tr></thead><tbody>${rows}</tbody></table></div>`;
          let attributes = "";
          if (!manager) {
            const base = playerRatings[bios[s.player][0]]!;
            attributes = panel(
              "Season Growth",
              `${careerPlayerHeaderTemplate(s, portraits[s.player])}
              <div class="cr-attribute-tiles">${ratingLabels
                .map((label, i) => {
                  const value = careerRating(s, s.player, label, base[i]);
                  const start = s.development?.start[label] ?? value;
                  const delta = Math.max(0, value - start);
                  return `<div class="cr-attribute-tile cr-attribute-info" tabindex="0" role="group" data-cursor-action aria-label="${label}: ${value}, up ${delta} from ${start} at career start" aria-describedby="cr-attribute-tip-${i}" ${s.reports.at(-1)?.growthPresented !== true && s.reports.at(-1)?.individual?.changes?.[label]?.after !== s.reports.at(-1)?.individual?.changes?.[label]?.before ? `data-growth-before="${s.reports.at(-1)?.individual?.changes?.[label]?.before ?? value}" data-growth-after="${value}" data-growth-start="${start}"` : ""}><span>${label}</span><b>${value}</b><small class="cr-attribute-growth"><span class="cr-growth-rating">${start} <span aria-hidden="true">→</span> <span class="cr-growth-current${value > start ? " has-grown" : ""}">${value}</span></span></small>${nextDevelopmentBar(s, label).replace('<div class="cr-next-progress', `<div class="cr-attribute-rating-track" aria-hidden="true"><i style="transform:scaleX(${value / 100})"></i></div><div class="cr-next-progress`)}<div class="cr-attribute-tooltip" id="cr-attribute-tip-${i}" role="tooltip"><strong>${label}</strong><p><b>In the match</b>${attributeHelp[label].effect}</p><p><b>Build it</b>${attributeHelp[label].growth}</p></div></div>`;
                })
                .join("")}</div>`,
            );
          }
          const latest = s.reports.at(-1) ?? s.history.at(-1)?.reports.at(-1);
          const reportSeason = s.reports.length ? s : s.history.at(-1);
          const reportGame = reportSeason?.schedule[
            reportSeason.reports.length - 1
          ]?.find((game) => game.a === 0 || game.b === 0);
          const resultDisplay =
            reportGame?.score && reportSeason
              ? scoreRow(
                  reportGame.a,
                  reportGame.b,
                  reportGame.score,
                  reportGame.pens
                    ? "FINAL · " + reportGame.pens.join("–") + " PENS"
                    : "FINAL",
                  "",
                  "vs",
                  careerClubs(reportSeason),
                )
              : "";
          const details = manager
            ? ""
            : careerReportTemplate(
                latest,
                s.player,
                resultDisplay,
                hasCareerHighlights(s),
              );
          content = `<div class="cr-development">${attributes}${details}${manager ? panel("Season Stats", seasonStats) : ""}${!manager && isLocalChallengePreview() ? btn("export-career-audit", "Export Career Audit") : ""}</div>`;
          if (s.captain)
            content = `<div class="cr-development cc-team-development">${rosterDevelopment(s, face, (player, label) => nextDevelopmentBar({ ...s, attributes: player.attributes, development: player.development }, label, s.reports.at(-1), true, 0, s.reports.at(-1)?.squadGrowth?.[player.name]?.changes ?? {}, enteringSquadGrowth && !matchMedia("(prefers-reduced-motion: reduce)").matches).replace("data-notch-count=", !enteringSquadGrowth ? 'data-notch-animated="true" data-notch-count=' : "data-notch-count="), growthStat)}${panel("Season Stats", seasonStats)}</div>`;
        } else if (tab === "Team Chat") {
          const posts = Object.values(s.snapkickPosts ?? {});
          const postFor = (date: string, season?: number, round?: number) =>
            posts.find((p) =>
              season !== undefined && round !== undefined
                ? p.season === season && p.round === round
                : p.date === date,
            );
          function divider(date: string, season?: number, round?: number) {
            const post = postFor(date, season, round);
            return post ? snapkickPost(post, s.snapkickAssets) : "";
          }
          // Legacy saves may have discarded old chat rows. Recover their result posts
          // from retained season reports, without inventing the missing conversations.
          const recovered = posts
            .filter(
              (p) =>
                p.id !== snapkickId(s) &&
                !s.chat.some(
                  (e) =>
                    e.name === "Full Time" &&
                    postFor(e.date, e.season, e.round)?.id === p.id,
                ),
            )
            .sort((a, b) => a.season - b.season || a.round - b.round)
            .map((p) => snapkickPost(p, s.snapkickAssets))
            .join("");
          const history = s.chat
            .map((e) =>
              e.name === "Full Time"
                ? divider(e.date, e.season, e.round) +
                  reactionRow(e.text, e.date)
                : chatRow(e.name, e.text, e.date, e.answer),
            )
            .join("");
          const attendance = visible
            .filter((e) => e.message)
            .sort((a, b) => a.day - b.day)
            .map((e) =>
              chatRow(e.name, e.message, calendarDate(s, e.day), e.answer),
            )
            .join("");
          const fullTime = done
            ? divider("", s.season, s.round) +
              (s.reaction ? reactionRow(s.reaction, calendarDate(s, 5)) : "")
            : "";
          content += panel(
            "Team Chat",
            `<div class="cr-chat-log" tabindex="0" role="region" aria-label="Team Chat history">${(s.captain && s.season === 1 && s.round === 0 ? s.captain.openingChat.map((message) => chatRow(roster.find((name) => captainPlayerId(name) === message.playerId) ?? "The Burners", escapeMarkup(message.text), "Captain election")).join("") : "") + recovered + history + attendance + fullTime || "No messages yet."}</div>`,
          );
        } else if (tab === "League table") {
          for (const tier of [...tiers].reverse()) {
            if (tier === s.division) {
              content += panel(
                division(tier),
                standings(s).replace(
                  "<table class=",
                  `<table data-standings-tier="${tier}" class=`,
                ),
              );
              continue;
            }
            const league = s.otherLeagues?.[tier];
            const rows = league ? otherLeagueTable(league) : [];
            const completed =
              league?.schedule
                .slice(0, 6)
                .filter((round) => round.some((game) => game.score)).length ??
              0;
            const previousRows = league
              ? otherLeagueTable(league, Math.max(0, completed - 1))
              : [];
            const movement = (club: number, index: number) => {
              const delta = completed
                ? previousRows.findIndex((row) => row.club === club) - index
                : 0;
              return delta
                ? `<span class="cr-table-movement ${delta > 0 ? "up" : "down"}" aria-label="${delta > 0 ? "Up" : "Down"} ${Math.abs(delta)} places">${delta > 0 ? "▲" : "▼"}</span>`
                : "";
            };
            content += panel(
              division(tier),
              rows.length
                ? `<table data-standings-tier="${tier}" class="cr-standings"><thead><tr><th>#</th><th class="team">Club</th><th>P</th><th>W</th><th>D</th><th>L</th><th>GD</th><th>Pts</th></tr></thead><tbody>${rows.map((r, i) => `<tr data-club="${r.club}" class="cr-standings-row"><td class="position"><strong>${i + 1}</strong></td><td class="team"><img class="cr-crest" src="${careerPool[r.club].crest}" alt="">${movement(r.club, i)}${careerPool[r.club].name}</td><td>${r.p}</td><td>${r.w}</td><td>${r.d}</td><td>${r.l}</td><td>${r.gf - r.ga}</td><td>${r.pts}</td></tr>`).join("")}</tbody></table>`
                : "Awaiting teams",
            );
          }
        }
      }
      const personalCareer =
        state &&
        (state.careerType === "player" || state.careerType === "captain");
      const heading =
        screen === "slots"
          ? ""
          : `<div class="cr-heading cr-hub-heading"><img src="${personalCareer ? headshots[state.player] : burners.crest}" alt="${personalCareer ? escapeMarkup(state.player) : ""}"><div><small>${burners.name}</small><h1>${screen === "setup" ? setup.careerType : personalCareer ? escapeMarkup(state.player) : "Career Mode"}</h1></div>${(screen === "hub" || screen === "mode") && state ? `<span class="cr-season-context">${state.careerType === "captain" ? `CAPTAIN • ${state.day >= 5 ? "IT'S MATCHDAY!" : `${5 - state.day} ${5 - state.day === 1 ? "DAY" : "DAYS"} UNTIL MATCHDAY`}` : `${state.careerType === "team" ? "Team" : "Player"} • ${seasonName(state.season)} • ${division(state.division)}`}</span>` : ""}</div>`;
      if (screen === "hub" && tab === "Practice" && c?.captain)
        content =
          trainingView(c, face, practiceSelection, portraits) +
          (isLocalChallengePreview()
            ? btn("export-career-audit", "Export Career Audit")
            : "");
      shell.innerHTML = `${navigation ? `<header class="cr-hub-header">${heading}${navigation}</header><div class="cr-hub-content${tab === "Team Chat" ? " cr-chat-content" : tab === "League table" ? " cr-league-content" : tab === "My Career" ? " cr-dashboard-content" : ""}">${content}</div>` : screen === "setup" || screen === "mode" ? `<header class="cr-hub-header cr-setup-header">${heading}</header>${content}` : content}<div class="cr-help menu-legend controller-legend"><button data-action="menu-back">${hint("Esc", "B")} Back</button>${screen === "election" ? `<button data-action="accept-captain">${padBadge("Menu")} Start Week 1</button>` : `<span>${hint("Arrows", "LS")} Move</span>${screen === "hub" && tab !== "Practice" ? `<span>${hint("PgUp/PgDn", "RS")} Scroll</span>` : ""}<span>${hint("Enter", "A")} Select</span>`}${screen === "hub" && tab === "Squad Growth" ? `<span>${padBadge("LT")} / ${padBadge("RT")} Cycle Graphs</span>` : ""}${screen === "hub" && tab === "League table" ? `<button data-action="replay-standings">${hint("X", "X")} Replay Standings</button>` : ""}${screen === "hub" && tab === "Messages" && c?.captain ? `<button data-action="messages-mark-all-read">${hint("Y", "Y")} Mark All Read</button>` : ""}${screen === "hub" && c && pendingRecognition(c) ? `<button data-action="resume-recognition">Captain’s Shout-Out</button>` : ""}${canSleep() ? `<button data-action="captain-sleep">${hint("Y", "Y")} Go to Sleep</button>` : ""}${canStartMatchday() ? `<button data-action="choose-mode">${padBadge("Menu")} Start Matchday</button>` : ""}${screen === "setup" ? `<button data-action="create">${padBadge("Menu")} Start Career</button>` : ""}</div>`;
      if (!lineupReady()) {
        shell
          .querySelectorAll<HTMLButtonElement>('[data-action="choose-mode"]')
          .forEach((button) => {
            button.setAttribute("aria-disabled", "true");
            button.classList.add("cc-lineup-blocked");
            if (button.closest(".controller-legend")) return;
            const tooltip = document.createElement("span");
            tooltip.className = "cc-lineup-tooltip";
            tooltip.setAttribute("role", "tooltip");
            tooltip.textContent =
              "Your lineup is not set. Fill all 7 starting positions with confirmed players in Lineup Lab.";
            const wrapper = document.createElement("span");
            wrapper.className = "cc-lineup-blocked-wrap";
            button.replaceWith(wrapper);
            wrapper.append(button, tooltip);
          });
      }
      fitSquadGraph(shell);
      // Track messages across full hub redraws and tab switches so only new arrivals enter.
      let arrival = 0;
      shell.querySelectorAll<HTMLElement>(".msg").forEach((message) => {
        const key = `${slot}:${state?.season}:${message.dataset.inboxArrival ?? message.textContent}`;
        if (seenChatMessages.has(key)) return;
        seenChatMessages.add(key);
        if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        message.animate(
          [
            { opacity: 0, transform: "translateX(-18px)" },
            { opacity: 1, transform: "translateX(0)" },
          ],
          {
            duration: 320,
            delay: Math.min(arrival++ * 45, 180),
            easing: "cubic-bezier(.2,.8,.2,1)",
            fill: "backwards",
          },
        );
      });
      if (modeDialog) {
        shell.insertAdjacentHTML("beforeend", modeDialog);
        shell
          .querySelectorAll<HTMLElement>("[data-preview-player]")
          .forEach((player) => {
            const url = portraits[player.dataset.previewPlayer!];
            if (!url) return;
            void lineupPreviewSprite(url)
              .then((crop) => {
                const sprite =
                  player.querySelector<HTMLElement>(".cr-mode-sprite");
                if (!sprite || !player.isConnected) return;
                sprite.style.backgroundImage = `url('${crop}')`;
                sprite.style.backgroundSize = "auto 100%";
                sprite.style.backgroundPosition = "center bottom";
              })
              .catch(() => {}); // Retain the original sheet if an asset cannot be read.
          });
        const dialog =
          shell.querySelector<HTMLDialogElement>(".cr-play-dialog")!;
        dialog.oncancel = (event) => {
          event.preventDefault();
          back();
        };
        dialog.showModal();
      }
      if (!state?.reports.at(-1)?.recapPending) {
        const development =
          screen === "hub" && tab === "Development"
            ? shell.querySelector<HTMLElement>(".cr-development")
            : null;
        void animateAttributes();
        if (development) animateXpFlames(development);
        if (state?.captain && screen === "hub") animateXpFlames(shell);
      }
      const target = shell.querySelector<HTMLElement>(
        focus
          ? `[data-action="${focus}"]`
          : screen === "mode"
            ? '[data-action="mode-burner"]'
            : screen === "hub"
              ? '[aria-current="page"]'
              : "button,select",
      );
      root.classList.toggle("cr-hub-open", Boolean(navigation));
      root.classList.toggle("cc-practice-open", Boolean(navigation) && tab === "Practice");
      if (tab === "Practice") mountPractice();
      root.classList.toggle(
        "cc-messages-open",
        Boolean(navigation) && tab === "Messages",
      );
      root.classList.toggle(
        "cc-squad-growth-open",
        Boolean(navigation) && tab === "Squad Growth",
      );
      root.classList.toggle(
        "cr-development-open",
        screen === "hub" &&
          tab === "Development" &&
          state?.careerType !== "team" &&
          state?.careerType !== "captain",
      );
      root.classList.toggle(
        "cr-chat-open",
        Boolean(navigation) && tab === "Team Chat",
      );
      root.classList.toggle(
        "cr-league-open",
        Boolean(navigation) && tab === "League table",
      );
      root.classList.toggle(
        "cr-dashboard-open",
        Boolean(navigation) && tab === "My Career",
      );
      root.classList.toggle("cr-slots-open", screen === "slots");
      root.classList.toggle("cc-path-open", screen === "path");
      root.classList.toggle("cc-creation-open", screen === "setup");
      root.classList.toggle("cc-election-open", screen === "election");
      if (screen === "election" && state?.captain) {
        const preferences = readRenderPreferences();
        const reduced = preferences.reducedMotion || matchMedia("(prefers-reduced-motion: reduce)").matches;
        const stage = shell.querySelector<HTMLElement>(".cc-election-stage")!;
        stage.classList.toggle("is-reduced-motion", reduced);
        const reaction = createVibeReactionPlayer(stage.querySelector<HTMLElement>(".cc-award-sprite")!, state.player, { reduced });
        const fanfare = mountVibeFanfare(stage.querySelector<HTMLElement>(".cc-award-character")!, { reduced, reducedFlashing: preferences.reducedFlashing, rays: true });
        reaction.play(10);
        fanfare.update(10);
        disposeElection = () => { reaction.dispose(); fanfare.dispose(); };
        if (electionSoundPending) {
          electionSoundPending = false;
          const stopCelebration = audio.menuGoalCelebration();
          const disposeVisuals = disposeElection;
          disposeElection = () => { stopCelebration(); disposeVisuals(); };
        }
      }

      root.classList.toggle(
        "cc-hub-open",
        Boolean(state?.captain) && (screen === "hub" || screen === "mode"),
      );

      scrollArea().scrollTop = previousScroll;
      // Keep keyboard events inside the screen without preselecting a save
      // underneath the independently positioned controller pointer.
      (screen === "mode"
        ? shell.querySelector<HTMLDialogElement>(".cr-play-dialog")
        : screen === "slots" && !focus
          ? shell
          : target
      )?.focus({
        preventScroll: true,
      });
      root.classList.toggle(
        "cc-lineup-open",
        screen === "hub" && tab === "Lineup Lab",
      );
      if (screen === "hub" && tab === "Lineup Lab" && state?.captain) {
        const host = shell.querySelector<HTMLElement>(".cc-lineup-host")!;
        const confirmed = captainAvailability(state, roster).filter(
          (p) => p.answer === "Yes",
        );
        void selectLineup(
          Object.fromEntries(confirmed.map((p) => [p.name, portraits[p.name]])),
          { home: burners, away: careerClubs(state)[opponent(state)] },
          undefined,
          settings,
          captainLineup(state, roster),
          state.bonds,
          state,
          undefined,
          undefined,
          undefined,
          false,
          {
            host,
            headshots,
            onSave: (draft) => {
              saveCaptainLineup(state, roster, draft);
              save();
            },
            onClose: () => {
              tab = "My Career";
              draw("tab0");
            },
            onReady: (dispose) => {
              disposeLineupLab = dispose;
            },
          },
        ).catch(error);
      }
      if (!cursor) cursor = menuCursor(root);
      if (screen === "hub" && state) showRecap(state);
      if (
        screen === "hub" &&
        tab === "League table" &&
        c &&
        leagueTableUnread(c)
      )
        requestAnimationFrame(() => {
          if (
            !c ||
            tab !== "League table" ||
            shell.querySelector("dialog[open]")
          )
            return;
          c.leagueTableSeen = leagueTableVersion(c);
          save();
          shell.querySelector(".cr-league-notification")?.remove();
          void playLeagueStandings();
        });
      if (screen === "hub" && tab === "My Career")
        requestAnimationFrame(() => {
          presentCaptainXp();
          playStandings();
        });
    }
    async function playLeagueStandings() {
      if (
        !c ||
        screen !== "hub" ||
        tab !== "League table" ||
        shell.querySelector("dialog[open]")
      )
        return;
      leagueAnimation?.abort();
      const run = (leagueAnimation = new AbortController());
      for (const board of shell.querySelectorAll<HTMLElement>(
        "[data-standings-tier]",
      )) {
        if (run.signal.aborted || !board.isConnected) return;
        const tier = board.dataset.standingsTier as Career["division"];
        const own = tier === c.division;
        const league = c.otherLeagues?.[tier];
        if (!own && !league) continue;
        const completed = own
          ? Math.min(6, c.reports.length)
          : league!.schedule
              .slice(0, 6)
              .filter((round) => round.some((game) => game.score)).length;
        const previous = own
          ? table(c, Math.max(0, completed - 1))
          : otherLeagueTable(league!, Math.max(0, completed - 1));
        const clubs = own ? careerClubs(c) : careerPool;
        await animateStandings(
          board.parentElement!,
          previous.map((row) => row.club),
          new Map(clubs.map((club, index) => [index, clubAccent(club)])),
          run.signal,
        );
      }
    }
    function presentCaptainXp() {
      if (
        !c?.captain ||
        screen !== "hub" ||
        tab !== "My Career" ||
        shell.querySelector("dialog[open]")
      )
        return;
      const report = c.reports.at(-1) ?? c.history.at(-1)?.reports.at(-1);
      const panel = shell.querySelector<HTMLElement>(".cc-xp-reward");
      if (!report || !panel || panel.dataset.presented) return;
      panel.dataset.presented = "true";
      animateCaptainXp(panel);
    }
    function playStandings(preview = false) {
      if (
        !c ||
        screen !== "hub" ||
        tab !== "My Career" ||
        shell.querySelector("dialog[open]")
      )
        return;
      const board = shell.querySelector<HTMLElement>(".cr-league-preview");
      if (!board) return;
      const report = c.reports.at(-1);
      if (
        !preview &&
        (!report || report.standingsPresented || c.reports.length > 6)
      )
        return;
      const current = table(c).map((row) => row.club);
      let previous = table(c, Math.max(0, c.reports.length - 1)).map(
        (row) => row.club,
      );
      if (preview && previous.every((club, index) => club === current[index])) {
        previous = [...current];
        const index = previous.indexOf(0);
        previous.splice(index, 1);
        previous.splice(index === 0 ? Math.min(2, previous.length) : 0, 0, 0);
      }
      if (!preview && report) {
        report.standingsPresented = true;
        save();
      }
      animateStandings(
        board,
        previous,
        new Map(careerClubs(c).map((club, index) => [index, clubAccent(club)])),
      );
    }
    function showRecap(s: Career, preview = false) {
      if (preview) {
        s = structuredClone(s);
        s.xp = (Math.floor(s.xp / 100) + 1) * 100 + 25;
      }
      const reportRound = s.reports.length - 1;
      const report: Career["reports"][number] = preview
        ? {
            recapPending: true,
            xpEarned: 50,
            score: [2, 1],
            goals: [],
            shots: [5, 3],
            played: [s.player],
            simulated: false,
          }
        : s.reports[reportRound];
      if (!report?.recapPending) {
        if (!preview)
          showRecognition(
            s,
            shell,
            face,
            () => saveSlot(slot, s),
            () => {
              tab = "My Career";
              draw();
            },
          );
        return;
      }
      const dialog = document.createElement("dialog");
      dialog.className = `cr-recap${s.captain ? " cc-captain-recap" : ""}`;
      dialog.setAttribute("aria-labelledby", "cr-recap-title");
      const game = s.schedule[
        preview ? Math.min(s.round, s.schedule.length - 1) : reportRound
      ].find((g) => g.a === 0 || g.b === 0)!;
      const teams = careerClubs(s);
      const mode =
        report.simulatedFrom !== undefined
          ? "Simulated from " + Math.floor(report.simulatedFrom) + `'`
          : report.simulated
            ? "Simulated Match"
            : "Played Match";
      dialog.innerHTML = `<article><header class="cr-recap-header"><h1 style="text-align: center;" id="cr-recap-title">Match Performance</h1><p class="cr-recap-status" style="text-align: center;"><span>Full Time</span><span>${mode}</span></p></header>
        ${preview ? '<p class="cr-muted" style="text-align:center">Animation preview · Save unchanged</p>' : ""}
        ${scoreRow(game.a, game.b, preview ? [2, 1] : game.score!, game.pens ? "FINAL · " + game.pens.join("–") + " PENS" : "FINAL", "", "vs", teams)}
        ${
          s.careerType !== "team" &&
          s.careerType !== "captain" &&
          (preview || report.individual?.changes)
            ? `<section class="cr-recap-development"><div>${ratingLabels
                .map((label, i) => {
                  const change = report.individual?.changes?.[label];
                  return `<div><strong>${label} · ${change && change.after > change.before ? `${change.before} → ${change.after}` : (change?.after ?? s.attributes?.[label])}</strong>${nextDevelopmentBar(s, label, report, true, preview ? 1 + (i % 3) : 0)}</div>`;
                })
                .join("")}</div></section>`
            : ""
        }
        ${s.captain ? "" : `<div class="cr-recap-xp"><b>+${s.captain ? (report.captainXpEarned ?? 0) : (report.xpEarned ?? 0)} ${s.captain ? "Captain XP · Team success" : "XP"}</b>${s.careerType === "team" ? `<span>${careerTitle(s.xp)} · Level ${1 + Math.floor(s.xp / 100)} · ${s.xp} Total XP</span><progress max="100" value="${s.xp % 100}" aria-label="Level progress"></progress><strong>${100 - (s.xp % 100)} XP to next level</strong>` : ""}</div>`}
        ${s.captain ? `<div class="cc-recap-summary"><div class="cr-recap-player">${careerPlayerHeaderTemplate({ ...s, xp: s.captain.leadershipXp }, portraits[s.player], { title: captainTitle(s.captain.leadershipXp), maxLevel: 20 })}</div><section class="cc-latest-xp">${captainXpSummary(report)}</section></div>` : ""}
        ${s.careerType !== "team" && s.careerType !== "captain" ? `<div class="cr-recap-player">${careerPlayerHeaderTemplate(s, portraits[s.player])}</div>` : ""}
        </article><div class="cr-recap-legend menu-legend controller-legend">${btn("dismiss-recap", hint("Esc", "B") + " Back")}</div>`;
      // Keep the match award beside the career total in the player identity card.
      const playerXpRow = dialog.querySelector(
        ".cr-recap-player .cr-profile-xp",
      );
      const matchXp = dialog.querySelector(".cr-recap-xp");
      if (playerXpRow && matchXp) playerXpRow.append(matchXp);
      shell.append(dialog);
      dialog.onclose = () => {
        report.recapPending = false;
        try {
          if (!preview) saveSlot(slot, s);
        } catch (e) {
          error(e);
          return;
        }
        dialog.remove();
        const development = shell.querySelector<HTMLElement>(".cr-development");
        if (development) {
          void animateAttributes(development);
          animateXpFlames(development, true);
        }
        if (!preview)
          requestAnimationFrame(() => {
            if (pendingRecognition(s))
              showRecognition(
                s,
                shell,
                face,
                () => saveSlot(slot, s),
                () => {
                  tab = "My Career";
                  draw();
                },
              );
            else {
              presentCaptainXp();
              playStandings();
            }
          });
        shell
          .querySelector<HTMLElement>('[aria-current="page"]')
          ?.focus({ preventScroll: true });
      };
      dialog.showModal();
      dialog.querySelector("button")!.focus({ preventScroll: true });
      if (s.captain) {
        const before =
          report.captainExperience?.before ??
          s.captain.leadershipXp - (report.captainXpEarned ?? 0);
        const reward = dialog.querySelector<HTMLElement>(".cc-xp-reward");
        if (reward) animateCaptainXp(reward);
        if (!report.xpPresented) {
          report.xpPresented = true;
          saveSlot(slot, s);
          if (
            Math.floor(before / 100) < Math.floor(s.captain.leadershipXp / 100)
          )
            animateXpLevelUp(dialog, false, before);
          else animateXpFlames(dialog, true);
        } else animateXpFlames(dialog, true);
        return;
      }
      if (!report.xpPresented) {
        dialog
          .querySelectorAll<HTMLElement>(".cr-xp-flame-pixel")
          .forEach((cell) => cell.classList.remove("is-filled"));
        dialog.querySelector<HTMLElement>(".cr-recap-xp > b")!.textContent =
          "+0 XP";
      }
      void animateNotches(dialog, preview);
      if (!report.xpPresented) {
        report.xpPresented = true;
        const beforeXp =
          report.experience?.before ?? s.xp - (report.xpEarned ?? 0);
        const leveledUp = Math.floor(s.xp / 100) > Math.floor(beforeXp / 100);
        if (leveledUp) report.levelUpFlamePresented = true;
        if (!preview) saveSlot(slot, s);
        if (leveledUp) animateXpLevelUp(dialog, false, beforeXp);
        else animateXpFlames(dialog, true);
      } else {
        // Reopening a recap still reveals the flame, without repeating its level-up award.
        animateXpFlames(dialog, true);
      }
      const earned = report.xpEarned ?? 0;
      const xp = dialog.querySelector<HTMLElement>(".cr-recap-xp")!;
      const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
      const flame = dialog.querySelector<HTMLElement>(".cr-xp-flame");
      const cells = Number(flame?.dataset.flameCount ?? 0);
      // Same quadratic ease-out and reveal window as the flame's pixel arrivals.
      const duration = Math.min(1800, Math.max(0, cells - 1) * 55) || 1800;
      const started = performance.now();
      const tick = (now: number) => {
        if (!dialog.isConnected) return;
        const t = reduced ? 1 : Math.min(1, (now - started) / duration);
        const gain = Math.round(earned * (1 - (1 - t) ** 2));
        xp.querySelector("b")!.textContent = `+${gain} XP`;
        if (s.careerType === "team") {
          const total = s.xp - earned + gain;
          xp.querySelector("span")!.textContent =
            `${careerTitle(total)} · Level ${1 + Math.floor(total / 100)} · ${total} Total XP`;
          xp.querySelector("progress")!.value = total % 100;
          xp.querySelector("strong")!.textContent =
            `${100 - (total % 100)} XP to next level`;
        }
        if (t < 1) requestAnimationFrame(tick);
      };
      tick(started);
    }

    function showSeasonWrap(s: Career) {
      const place = s.schedule[7].flatMap(outcome).indexOf(0) + 1;
      const winner = place === 1;
      const tier = tiers.indexOf(s.division);
      const higher = tiers[tier + 1];
      const relegatedTo =
        place === s.schedule[7].length * 2 ? tiers[tier - 1] : undefined;
      const dialog = document.createElement("dialog");
      dialog.className = "cr-recap cr-season-wrap";
      dialog.setAttribute("aria-labelledby", "cr-season-result");
      const finish = ["1st", "2nd", "3rd", "4th", "5th", "6th"][place - 1];
      const points = table(s).find((row) => row.club === 0)!.pts;
      const fall = relegatedTo && fallSheets[s.player];
      const relegationScene = fall
        ? `<div class="cr-relegation-pitch" role="img" aria-label="${s.player} lying on the field"><div class="cr-relegation-turf"></div><span><img src="${fall}" alt=""></span></div>`
        : "";
      dialog.innerHTML = `<article><h1 id="cr-season-result" style="text-align: center; font-size: 2vw;">${relegatedTo ? "Relegated from " + division(s.division) : division(s.division) + (winner ? " champions!" : " league finish")}</h1>
        ${winner ? trophyCircle(s.player, roster) : relegationScene}
        ${winner && higher ? `<p style="font-size: 22px; text-align: center;"><strong>You’ve earned promotion to ${division(higher)}.</strong> If you stay in ${division(s.division)}, the runner-up will be promoted.</p>` : relegatedTo ? `<p>You’ll play in ${division(relegatedTo)} next season.</p>` : ""}
        <div class="cr-actions">${winner && higher ? btn("next", "Stay in " + division(s.division)) + btn("promote", "Move up to " + division(higher), true) : btn("next", "Start next season", true)}</div></article>`;
      shell.append(dialog);
      dialog.onclose = () => {
        dialog.remove();
        shell
          .querySelector<HTMLElement>('[data-action="season-wrap"]')
          ?.focus();
      };
      dialog.showModal();
      dialog.querySelector("button")!.focus({ preventScroll: true });
      if (winner) audio.goalFire();
      const sprite = dialog.querySelector<HTMLImageElement>(
        ".cr-relegation-pitch img",
      );
      if (sprite) {
        const playFall = () => {
          const frames = Math.round(
            sprite.naturalWidth / (sprite.naturalHeight / 8),
          );
          if (!frames) return;
          const last = `translateX(-${(100 * (frames - 1)) / frames}%)`;
          sprite.style.transform = last;
          sprite.style.visibility = "visible";
          if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
            sprite.animate(
              [{ transform: "translateX(0)" }, { transform: last }],
              {
                duration: frames * 125,
                easing: `steps(${frames}, jump-none)`,
              },
            );
        };
        if (sprite.complete) playFall();
        else sprite.addEventListener("load", playFall, { once: true });
      }
    }
    function trainingRecap(reopen = false) {
      if (!c) return;
      const week = currentTraining(c);
      if (week?.started && !dueTraining(c).length) {
        week.recap = buildTrainingRecap(c, week);
        week.started = false;
        save();
      }
      if (week?.recap?.players.some((p) => !p.sessionDetails)) {
        week.recap = {
          ...buildTrainingRecap(c, week),
          dismissed: week.recap.dismissed,
        };
        save();
      }
      const report = week?.recap;
      if (!report || (report.dismissed && !reopen)) return;
      showTrainingRecap(
        report,
        shell,
        (name) => portraits[name],
        () => {
          report.dismissed = true;
          save();
          tab = "Practice";
          draw();
        },
      );
    }
    async function action(a: string) {
      if (a.startsWith("season-sort-")) {
        const column = seasonStatColumns.find(
          ([key]) => a === `season-sort-${key}`,
        )?.[0];
        if (!column) return;
        seasonStatSort = {
          column,
          ascending:
            seasonStatSort?.column === column
              ? !seasonStatSort.ascending
              : column === "player",
        };
        draw(a);
        return;
      }
      if (a.startsWith("training-") && c?.captain) {
        const command = a.split("-")[1],
          id = a.slice(`training-${command}-`.length);
        if (command === "inspect") {
          inspectPractice(shell.querySelector(`[data-action="${a}"]`));
          return;
        }
        if (command === "report") {
          trainingRecap(true);
          return;
        }
        if (command === "start") {
          if (!startTraining(c)) return;
          // Delegation uses the same saved result pipeline and needs no stadium loading screen.
          for (const session of dueTraining(c).filter(
            (s) => s.mode === "delegate",
          ))
            simulateTraining(c, session.opportunityId);
          save();
          if (dueTraining(c).some((s) => s.mode === "lead")) {
            history.replaceState(
              {
                ...history.state,
                arcadeCareer: undefined,
                practiceMenu: true,
                captainPractice: {
                  slot,
                  careerId: c.id,
                  week: `${c.season}:${c.round}`,
                },
              },
              "",
            );
            location.reload();
          } else {
            const week = currentTraining(c)!;
            week.recap = buildTrainingRecap(c, week);
            week.started = false;
            save();
            draw();
            trainingRecap();
          }
        } else {
          let changed = false;
          if (command === "cancel") changed = cancelTraining(c, id);
          else if (command === "lead" || command === "delegate")
            changed = queueTraining(c, id, command);
          else if (
            command === "personal" ||
            command === "arrange" ||
            command === "renegotiate"
          )
            changed = trainingPromise(c, id, command);
          if (changed) {
            save();
            audio.menu("success");
            practiceSelection = id;
            draw(a);
            if (command === "lead" || command === "delegate") {
              const slot = Array.from(shell.querySelectorAll<HTMLElement>('[data-slot-opportunity]')).find(el => el.dataset.slotOpportunity === id);
              if (!readRenderPreferences().reducedMotion && !matchMedia('(prefers-reduced-motion: reduce)').matches)
                slot?.animate([{transform:'scale(.97)', filter:'brightness(1.7)'}, {transform:'scale(1)', filter:'brightness(1)'}], {duration:240});
            }
          }
        }
        return;
      }

      if (a.startsWith("inbox-player-") && c?.captain?.inbox) {
        inboxPlayer = "tbfc:" + a.split("-").at(-1);
        if (markCaptainMessagesRead(c, inboxPlayer)) save();
        draw(a);
        const thread = shell.querySelector<HTMLElement>(".cc-inbox-thread");
        if (thread) {
          thread.dataset.playerId = inboxPlayer;
          thread.scrollTop = thread.scrollHeight;
        }
        return;
      }
      if (
        a === "messages-mark-all-read" &&
        c?.captain &&
        screen === "hub" &&
        tab === "Messages"
      ) {
        if (markCaptainMessagesRead(c)) {
          save();
          audio.menu("success");
          draw("messages-mark-all-read");
        }
        return;
      }
      if (a.startsWith("inbox-reply-") && c?.captain?.inbox) {
        const [, , response, index] = a.split("-");
        const item = c.captain.inbox.items[Number(index)];
        if (
          item &&
          respondToInbox(
            c,
            item.id,
            response as "accept" | "decline" | "encourage" | "acknowledge",
          )
        ) {
          save();
          audio.menu("success");
          draw("inbox-player-" + item.playerId.split(":")[1]);
        }
        return;
      }

      if (a.startsWith("growth-stat-")) {
        growthStat = Math.max(
          0,
          Math.min(ratingLabels.length - 1, Number(a.split("-").at(-1))),
        );
        draw();
        return;
      }
      if (a === "resume-recognition" && c) {
        showRecognition(c, shell, face, save, () => {
          tab = "My Career";
          draw();
        });
        return;
      }
      if (a === "close-growth") {
        shell.querySelector<HTMLDialogElement>(".cc-growth-dialog")?.close();
        return;
      }
      if (a.startsWith("growth-player-") && c?.captain) {
        const player = c.captain.development?.[`tbfc:${a.split("-").at(-1)}`];
        if (!player) return;
        openBurnerProfile({
          career: c,
          player,
          shell,
          portrait: portraits[player.name],
          notches: (label) =>
            nextDevelopmentBar(
              {
                ...c!,
                attributes: player.attributes,
                development: player.development,
              },
              label,
              undefined,
              false,
            ),
          onClose: () =>
            shell
              .querySelector<HTMLElement>(`[data-action="${a}"]`)
              ?.focus({ preventScroll: true }),
          onNavigate: (destination, id) => {
            tab = destination;
            if (destination === "Messages") inboxPlayer = id;
            draw();
          },
        });
        return;
      }
      if (a === "replay-standings") {
        playLeagueStandings();
        return;
      }
      if (a === "watch-career-highlights" && c && hasCareerHighlights(c)) {
        cursor?.destroy();
        cursor = undefined;
        root.hidden = true;
        try {
          await watchCareerHighlights(c);
        } finally {
          root.hidden = false;
          main.inert = true;
          draw("watch-career-highlights");
        }
        return;
      }
      if (a === "export-career-audit" && c && isLocalChallengePreview()) {
        const data = JSON.stringify(careerAudit(c), null, 2);
        const url = URL.createObjectURL(
          new Blob([data], { type: "application/json" }),
        );
        const link = document.createElement("a");
        link.href = url;
        link.download = `tbfc-${c.captain ? "captain-" : ""}career-audit-${(c.captain?.playerId ?? c.development?.rosterId)?.replace(/[^a-z0-9-]/gi, "-") ?? "player"}-season-${c.season}.json`;
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        return;
      }
      if (
        advancingWeek &&
        !a.startsWith("tab") &&
        !["previous-tab", "next-tab", "menu-back", "back"].includes(a)
      )
        return;
      if (a === "close-timeline") {
        shell.querySelector<HTMLDialogElement>(".cr-timeline-dialog")?.close();
        return;
      }
      if (a === "match-timeline" && c?.reports[c.round]) {
        if (shell.querySelector(".cr-timeline-dialog")) return;
        const dialog = document.createElement("dialog");
        dialog.className = "cr-timeline-dialog";
        dialog.setAttribute("aria-labelledby", "cr-timeline-title");
        dialog.innerHTML = `<section class="cr-timeline-panel"><h2 id="cr-timeline-title">Match Timeline</h2><div class="cr-timeline-scroll" tabindex="0" aria-label="Scrollable match events">${matchTimeline(c, c.reports[c.round])}</div></section><div class="menu-legend controller-legend"><span>${padBadge("RS")} Scroll</span><button data-action="close-timeline">${hint("Esc", "B")} Back</button></div>`;
        dialog.onclose = () => {
          dialog.remove();
          shell
            .querySelector<HTMLButtonElement>('[data-action="match-timeline"]')
            ?.focus({ preventScroll: true });
        };
        shell.append(dialog);
        dialog.showModal();
        dialog.querySelector<HTMLElement>(".cr-timeline-scroll")?.focus();
        return;
      }

      if (a === "season-wrap" && c) {
        showSeasonWrap(c);
        return;
      }
      if (a === "dismiss-recap") {
        shell.querySelector<HTMLDialogElement>(".cr-recap")?.close();
        return;
      }
      if (a === "previous-tab" || a === "next-tab") {
        changeTab(a === "previous-tab" ? -1 : 1);
        return;
      }
      if (a === "menu-back") {
        back();
        return;
      }
      if (a === "back") {
        leave(null);
        return;
      }
      if (a === "delete" && c) {
        const dialog = document.createElement("dialog");
        dialog.className = "cr-keypad cr-delete-dialog tb-confirm";
        dialog.innerHTML = `<h2>Delete career?</h2><p>This permanently deletes this career and its season history.</p><div class="tb-confirm-actions">${btn("cancel-delete", hint("Esc", "B") + " Cancel")}${btn("confirm-delete", hint("Enter", "A") + " Delete").replace("<button", "<button data-confirm-primary")}</div>`;
        shell.append(dialog);
        dialog.showModal();
        dialog
          .querySelector<HTMLButtonElement>('[data-action="confirm-delete"]')!
          .focus();
        dialog.onclose = () => {
          dialog.remove();
          shell.querySelector<HTMLElement>('[data-action="delete"]')?.focus();
        };
        return;
      }
      if (a === "cancel-delete") {
        shell.querySelector("dialog")?.close();
        return;
      }
      if (a === "confirm-delete" && c && shell.querySelector("dialog[open]")) {
        deleteSlot(slot, c);
        clearCareerHighlights(c);
        history.replaceState({ ...history.state, arcadeCareer: undefined }, "");
        c = null;
        screen = "slots";
        draw("slot" + slot);
        return;
      }
      if (a === "slots") {
        screen = "slots";
        c = null;
        draw();
        return;
      }
      if (a.startsWith("slot")) {
        setup = defaults();
        slot = Number(a.slice(4));
        c = loadSlot(slot);
        if (c && restoreSnapkickPosts(c)) saveSlot(slot, c);
        audio.menu("success");
        screen = c
          ? c.captain && !c.captain.introductionSeen
            ? "election"
            : "hub"
          : "path";
        tab = "My Career";
        draw();
        trainingRecap();
        return;
      }
      if (a === "path-player" || a === "path-captain") {
        if (screen !== "path") return;
        setup.careerType =
          a === "path-player" ? "Player Career" : "Captain Career";
        setup.division = "beginnerLeague";
        screen = "setup";
        audio.menu("success");
        draw();
        return;
      }
      if (a === "accept-captain" && c?.captain && screen === "election") {
        c.captain.introductionSeen = true;
        save();
        screen = "hub";
        audio.menu("success");
        draw();
        return;
      }
      if (a === "captain-sleep" && c?.captain && canSleep()) {
        if (shell.querySelector("dialog[open]")) return;
        const unread = inboxUnread(c);
        const dialog = document.createElement("dialog");
        dialog.className = "cc-sleep-dialog";
        dialog.tabIndex = -1;
        dialog.innerHTML = `<section class="cc-sleep-panel"><h2>Ready to call it a day?</h2><p>${unread > 0 ? `${unread} unread private messages. You can catch up now or leave them for tomorrow.` : "You’re caught up on your messages."}</p><p>Wake up on ${calendarDate(c, c.day + 1)}.</p></section><div class="menu-legend controller-legend cc-sleep-legend"><button data-action="cancel-sleep">${hint("Esc", "B")} Back</button><button data-action="confirm-sleep">${padBadge("Menu")} Go to Sleep</button></div>`;
        dialog.onclose = () => {
          dialog.remove();
          shell
            .querySelector<HTMLElement>('[data-action="captain-sleep"]')
            ?.focus();
        };
        shell.append(dialog);
        dialog.showModal();
        dialog.focus({ preventScroll: true });
        return;
      }
      if (a === "cancel-sleep") {
        shell.querySelector<HTMLDialogElement>(".cc-sleep-dialog")?.close();
        return;
      }
      if (
        a === "confirm-sleep" &&
        c?.captain &&
        shell.querySelector(".cc-sleep-dialog[open]")
      ) {
        advanceCaptainDay(c);
        save();
        audio.menu("success");
        draw("captain-sleep");
        return;
      }
      if (a.startsWith("pick-")) {
        const b = shell.querySelector<HTMLButtonElement>(
          `[data-action="${a}"]`,
        )!;
        setup[b.dataset.field as keyof typeof setup] = b.value;
        if (
          setup.careerType === "Player Career" &&
          bios[setup.player]?.[1] === "Goalkeeper"
        )
          setup.player = roster.find((n) => bios[n]?.[1] !== "Goalkeeper")!;
        for (const option of shell.querySelectorAll<HTMLButtonElement>(
          `[data-field="${b.dataset.field}"]`,
        )) {
          option.setAttribute("aria-pressed", String(option === b));
        }
        if (b.dataset.field === "careerType" || b.dataset.field === "chaos") {
          draw(a);
          return;
        }
        if (b.dataset.field === "player") {
          audio.menu("success");
          b.classList.remove("cr-bounce");
          void b.offsetWidth;
          b.classList.add("cr-bounce");
        }
        previewPlayer(setup.player);
        return;
      }
      if (a === "create") {
        if (screen !== "setup") return;
        const value = (id: keyof typeof setup) => setup[id];
        c = createCareer(
          value("player"),
          value("division") as Career["division"],
          crypto.getRandomValues(new Uint32Array(1))[0],
          roster,
          burnerEligibility,
          6,
          value("chaos") === "Chaos",
          value("careerType") === "Player Career" ? "player" : "captain",
        );
        c.speed = Number(value("speed")) as Career["speed"];
        save();
        screen = c.captain ? "election" : "hub";
        electionSoundPending = !!c.captain;
        if (!c.captain) audio.menu("success");
        draw();
        return;
      }
      if (!c) return;
      if (a.startsWith("advance-day-")) {
        if (c.captain) return;
        const targetDay = Number(a.slice("advance-day-".length));
        if (
          screen !== "hub" ||
          c.reports.length !== c.round ||
          !Number.isInteger(targetDay) ||
          targetDay <= c.day ||
          targetDay > 5
        )
          return;
        audio.menu("nav");
        await revealWeek(targetDay);
        return;
      }
      if (a === "advance-week") {
        if (c.captain) return;
        if (c.reports.length !== c.round || c.day >= 5) return;
        audio.menu("success");
        clearCareerHighlights(c);
        await revealWeek();
        return;
      }
      if (
        [
          "choose-mode",
          "mode-burner",
          "mode-team",
          "mode-sim",
          "continue-mode",
          "lineup",
          "simline",
        ].includes(a) &&
        !lineupReady()
      )
        return;
      if (a === "choose-mode") {
        if (c.reports.length !== c.round || c.day !== 5) return;
        audio.menu("success");
        screen = "mode";
        selectedPlayMode = undefined;
        draw();
        return;
      }
      if (["mode-burner", "mode-team", "mode-sim"].includes(a)) {
        if (screen !== "mode" || c.day !== 5 || c.reports.length !== c.round)
          return;
        if (
          a === "mode-burner" &&
          c.careerType !== "player" &&
          c.careerType !== "captain"
        )
          return;
        selectedPlayMode =
          a === "mode-sim" ? "sim" : a === "mode-burner" ? "burner" : "team";
        audio.menu("success");
        shell
          .querySelectorAll<HTMLButtonElement>(".cr-mode-options button")
          .forEach((button) => {
            button.setAttribute(
              "aria-pressed",
              String(button.dataset.action === a),
            );
          });
        const proceed = shell.querySelector<HTMLButtonElement>(
          '[data-action="continue-mode"]',
        );
        if (proceed) proceed.disabled = false;
        return;
      }
      if (a === "continue-mode") {
        if (
          screen !== "mode" ||
          !selectedPlayMode ||
          c.day !== 5 ||
          c.reports.length !== c.round
        )
          return;
        fixtureMode = selectedPlayMode;
        audio.menu("success");
        shell.querySelector<HTMLDialogElement>(".cr-play-dialog")?.close();
        await action(fixtureMode === "sim" ? "simline" : "lineup");
        return;
      }
      if (a.startsWith("tab")) {
        const nextTab = tabs[Number(a.slice(3))];
        if (!nextTab) return;
        if (tab !== nextTab) audio.menu("nav");
        tab = nextTab;
        draw(a);
        scrollArea().scrollTop = 0;
        if (tab === "Team Chat") {
          const chatLog = shell.querySelector<HTMLElement>(".cr-chat-log");
          if (chatLog) {
            const latestPost = chatLog.querySelector<HTMLElement>(
              ".sk-post:last-of-type",
            );
            if (latestPost && (c.reports.length > c.round || c.day < 0))
              chatLog.scrollTop +=
                latestPost.getBoundingClientRect().top -
                chatLog.getBoundingClientRect().top;
            else chatLog.scrollTop = chatLog.scrollHeight;
          }
        }
        return;
      }
      if (a === "next" || a === "promote") {
        if (a === "next") audio.menu("success");
        clearCareerHighlights(c);
        nextWeek(c, roster, burnerEligibility, a === "promote");
        save();
        scrollArea().scrollTop = 0;
        if (c.captain) draw();
        else await revealWeek();
        return;
      }
      if (a === "lineup" || a === "simline") {
        const mode = screen === "mode" ? fixtureMode : "team";
        const fixture = { home: burners, away: careerClubs(c)[opponent(c)] },
          sheet =
            c.captain?.lineupDraft?.fixture === `${c.season}:${c.round}`
              ? captainLineup(c, roster)
              : c.week.sheet;
        const eligible = Object.fromEntries(
          [
            ...sheet.starters,
            ...sheet.bench,
            ...c.week.events
              .filter((e) => e.answer === "Yes" || e.answer === "Late")
              .map((e) => e.name),
          ]
            .filter(Boolean)
            .map((n) => [n, portraits[n]]),
        );
        cursor?.destroy();
        cursor = undefined;
        root.hidden = true;
        settings.difficulty = c.division;
        settings.speed = c.speed;
        Object.assign(settings, c.week.conditions);
        const lineup = c.captain
          ? captainLineup(c, roster)
          : await selectLineup(
              eligible,
              fixture,
              undefined,
              settings,
              sheet,
              c.bonds,
              c,
              undefined,
              undefined,
              undefined,
              a === "simline",
            );
        root.hidden = false;
        main.inert = true;
        if (!lineup) {
          draw(screen === "mode" ? `mode-${mode === "sim" ? "sim" : mode}` : a);
          return;
        }
        if (mode === "burner" && lineup.starters[6] === c.player) {
          window.alert(
            `${c.player} cannot play goalkeeper in this career. Choose an outfield position or the bench.`,
          );
          draw("mode-burner");
          return;
        }
        c.week.sheet = lineup;
        clearWeeklyChat(c);
        if (a === "lineup") {
          save();
          clearCareerHighlights(c);
          leave({
            career: c,
            slot,
            lineup,
            fixture,
            mode: mode === "burner" ? "burner" : "team",
          });
          return;
        }
        const idx = lineup.starters.indexOf(c.player);
        const base = playerRatings[bios[c.player][0]]!;
        const gains = ratingLabels.map(
          (stat, i) => careerRating(c!, c!.player, stat, base[i]) - base[i],
        );
        const development =
          idx < 0
            ? 0
            : idx === 6
              ? gains[2] / 40
              : gains.reduce((a, b) => a + b, 0) / 96;
        const report = simulateMatch(
          c,
          careerRatings(c),
          lineupChemistry(burners.name, lineup.shape, lineup.starters, c.bonds)
            .score,
          fixture.away.outfield,
          development,
        );
        clearCareerHighlights(c);
        report.mode = "sim";
        finishRound(c, report, careerRatings(c));
        save();
        screen = "hub";
        draw();
        animateTable();
      }
    }
    function animateTable() {
      if (
        !c ||
        c.round >= 6 ||
        matchMedia("(prefers-reduced-motion: reduce)").matches
      )
        return;
      const old = table(c, c.round);
      shell.querySelectorAll<HTMLElement>("[data-club]").forEach((r, i) => {
        const dy =
          (old.findIndex((row) => row.club === Number(r.dataset.club)) - i) *
          r.offsetHeight;
        r.animate(
          [
            { transform: "translateY(" + dy + "px)" },
            { transform: "translateY(0)" },
          ],
          { duration: 750, easing: "ease-out" },
        );
      });
    }
    function previewPlayer(name: string) {
      const hero = shell.querySelector<HTMLElement>(".cr-hero");
      if (!hero || hero.dataset.player === name) return;
      hero.dataset.player = name;
      hero.style.cssText = playerRunStyle(name);
      hero.setAttribute("aria-label", `${name} running`);
      const panel = hero.closest(".cr-panel")!;
      const [number, position] = bios[name];
      panel.querySelector("h3")!.textContent = name;
      panel.querySelector("small")!.textContent = `#${number} · ${position}`;
      const archetype = panel.querySelector(".cr-player-archetype");
      if (archetype) archetype.innerHTML = careerArchetype(name);
      const biography = careerBiography(name);
      const bio = panel.querySelector(".cr-bars");
      if (bio)
        bio.innerHTML = `<p>${biography.text}</p><ul class="cr-player-traits">${biography.tags.map((tag) => `<li>${tag}</li>`).join("")}</ul>`;
    }
    function placeAttributeTooltip(target: EventTarget | null) {
      if (!(target instanceof Element)) return;
      const tile = target.closest<HTMLElement>(".cr-attribute-info");
      const tooltip = tile?.querySelector<HTMLElement>(".cr-attribute-tooltip");
      if (!tile || !tooltip) return;
      tile.classList.toggle(
        "cr-attribute-info--below",
        tile.getBoundingClientRect().top - tooltip.offsetHeight < 12,
      );
    }
    function previewMessageThread(target: EventTarget | null) {
      if (
        screen !== "hub" ||
        tab !== "Messages" ||
        !c?.captain ||
        !(target instanceof Element)
      )
        return;
      const button = target.closest<HTMLElement>(
        '.cc-inbox-people [data-action^="inbox-player-"]',
      );
      if (!button || !shell.contains(button)) return;
      const playerId = "tbfc:" + button.dataset.action!.split("-").at(-1);
      const pane = shell.querySelector<HTMLElement>(".cc-inbox-thread");
      if (!pane || pane.dataset.playerId === playerId) return;
      const template = document.createElement("template");
      template.innerHTML = captainInboxView(c, playerId, face);
      const next =
        template.content.querySelector<HTMLElement>(".cc-inbox-thread")!;
      next.dataset.playerId = playerId;
      next.inert = playerId !== inboxPlayer;
      pane.replaceWith(next);
      next.scrollTop = next.scrollHeight;
      shell
        .querySelectorAll<HTMLElement>('.cc-inbox-people [data-preview="true"]')
        .forEach((row) => delete row.dataset.preview);
      button.dataset.preview = "true";
    }
    function restoreSelectedMessageThread() {
      if (screen !== "hub" || tab !== "Messages" || !c?.captain) return;
      const pane = shell.querySelector<HTMLElement>(".cc-inbox-thread");
      if (!pane || pane.dataset.playerId === inboxPlayer) return;
      const template = document.createElement("template");
      template.innerHTML = captainInboxView(c, inboxPlayer, face);
      const next =
        template.content.querySelector<HTMLElement>(".cc-inbox-thread")!;
      next.dataset.playerId = inboxPlayer;
      pane.replaceWith(next);
      next.scrollTop = next.scrollHeight;
      shell
        .querySelectorAll<HTMLElement>('.cc-inbox-people [data-preview="true"]')
        .forEach((row) => delete row.dataset.preview);
    }
    shell.addEventListener("pointerover", (e) => {
      placeAttributeTooltip(e.target);
      previewMessageThread(e.target);
      inspectPractice(e.target);
    });
    shell.addEventListener("menu-cursor-hover", (e) => {
      placeAttributeTooltip(e.target);
      previewMessageThread(e.target);
      inspectPractice(e.target);
    });
    shell.addEventListener("pointerout", (e) => {
      if (
        (e.target as Element).closest?.(".cc-inbox-people") &&
        !(
          e.relatedTarget instanceof Node &&
          shell.querySelector(".cc-inbox-people")?.contains(e.relatedTarget)
        )
      )
        restoreSelectedMessageThread();
    });
    shell.addEventListener("menu-cursor-leave", (e) => {
      if (
        (e.target as Element).closest?.(
          '.cc-inbox-people [data-action^="inbox-player-"]',
        )
      )
        restoreSelectedMessageThread();
    });
    root.addEventListener("scroll", () => {
      shell
        .querySelectorAll<HTMLElement>(
          ".cr-attribute-info:is(:hover, :focus, .house-cursor-hover)",
        )
        .forEach(placeAttributeTooltip);
    });
    shell.addEventListener("focusin", (e) => {
      placeAttributeTooltip(e.target);
      previewMessageThread(e.target);
      inspectPractice(e.target);
      if (screen !== "setup") return;
      const head = (e.target as Element).closest<HTMLButtonElement>(
        '[data-field="player"]',
      );
      previewPlayer(head?.value ?? setup.player);
    });
    shell.onclick = (e) => {
      const button = (e.target as Element).closest<HTMLElement>(
        "[data-action]",
      );
      if (button) void action(button.dataset.action!).catch(error);
    };
    function back() {
      const dialog = shell.querySelector("dialog");
      if (dialog?.matches(".bp-dialog")) {
        dialog.dispatchEvent(new Event("profile-back"));
      } else if (screen === "mode") {
        dialog?.close();
        screen = "hub";
        draw("choose-mode");
      } else if (dialog) dialog.close();
      else if (screen === "setup" || screen === "path") {
        screen = screen === "setup" ? "path" : "slots";
        draw();
      } else if (screen === "election") {
        screen = "slots";
        c = null;
        draw();
      } else void action(screen === "slots" ? "back" : "slots").catch(error);
    }
    function changeTab(step: number) {
      if (
        screen === "hub" &&
        !root.hidden &&
        !shell.querySelector("dialog[open]")
      )
        void action(
          "tab" + ((tabs.indexOf(tab) + step + tabs.length) % tabs.length),
        ).catch(error);
    }
    function move(dir: string) {
      const area = shell.querySelector("dialog") ?? shell,
        from = document.activeElement as HTMLElement;
      const nodes = Array.from(
        area.querySelectorAll<HTMLElement>(
          "button:enabled,summary,.cr-attribute-info",
        ),
      ).filter((n) => n.offsetWidth);
      if (!nodes.includes(from)) {
        nodes[0]?.focus();
        return;
      }
      const r = from.getBoundingClientRect(),
        horizontal = dir === "r" || dir === "l",
        sign = dir === "r" || dir === "d" ? 1 : -1;
      const rank = (n: HTMLElement) => {
        const t = n.getBoundingClientRect(),
          dx = (t.left + t.right - r.left - r.right) / 2,
          dy = (t.top + t.bottom - r.top - r.bottom) / 2;
        const forward = sign * (horizontal ? dx : dy),
          side = Math.abs(horizontal ? dy : dx);
        if (
          forward < 2 ||
          (horizontal && side > Math.max(r.height, t.height) * 0.55)
        )
          return Infinity;
        return forward + 3 * side;
      };
      const nearest = nodes
        .map((n) => ({ n, score: rank(n) }))
        .filter((x) => Number.isFinite(x.score))
        .sort((a, b) => a.score - b.score)[0];
      if (nearest) nearest.n.focus();
      else if (!horizontal)
        scrollArea().scrollBy({
          top: sign * scrollArea().clientHeight * 0.65,
          behavior: "instant",
        });
    }
    shell.onkeydown = (e) => {
      if (
        e.key.toLowerCase() === "y" &&
        !e.repeat &&
        !shell.querySelector("dialog[open]") &&
        (canSleep() || (screen === "hub" && tab === "Messages" && c?.captain))
      ) {
        e.preventDefault();
        void action(
          tab === "Messages" ? "messages-mark-all-read" : "captain-sleep",
        ).catch(error);
        return;
      }

      if (e.target instanceof Element && e.target.closest("#lineup")) return;
      if (
        e.key.toLowerCase() === "m" &&
        !e.ctrlKey &&
        !e.metaKey &&
        !e.altKey &&
        !(
          e.target instanceof Element &&
          e.target.closest('input, textarea, select, [contenteditable="true"]')
        )
      ) {
        const dialog = shell.querySelector<HTMLDialogElement>("dialog[open]");
        const scope = dialog?.matches(".cr-recap")
          ? dialog
          : !dialog && screen === "hub" && tab === "Development"
            ? shell
            : null;
        if (scope) {
          e.preventDefault();
          if (!e.repeat) animateNotches(scope, true);
          return;
        }
      }
      if (
        ["f", "x"].includes(e.key.toLowerCase()) &&
        !e.repeat &&
        !e.ctrlKey &&
        !e.metaKey &&
        !e.altKey &&
        screen === "hub" &&
        (tab === "Development" ||
          (["My Career", "League table"].includes(tab) &&
            e.key.toLowerCase() === "x")) &&
        !shell.querySelector("dialog[open]") &&
        !(
          e.target instanceof Element &&
          e.target.closest('input, textarea, select, [contenteditable="true"]')
        )
      ) {
        e.preventDefault();
        if (e.key.toLowerCase() === "x" && tab === "League table")
          playLeagueStandings();
        else if (e.key.toLowerCase() === "x" && tab === "My Career")
          playStandings(true);
        else if (e.key.toLowerCase() === "x" && c) showRecap(c, true);
        else animateXpFlames(shell, true);
        return;
      }

      const dirs: Record<string, string> = {
        ArrowUp: "u",
        ArrowDown: "d",
        ArrowLeft: "l",
        ArrowRight: "r",
      };
      const timeline =
        shell.querySelector<HTMLElement>(
          ".cr-timeline-dialog[open] .cr-timeline-scroll",
        ) ??
        (!shell.querySelector("dialog[open]") &&
        (tab === "Team Chat" ||
          tab === "Development" ||
          tab === "League table") &&
        (e.target ===
          shell.querySelector(
            tab === "Team Chat"
              ? ".cr-chat-log"
              : tab === "League table"
                ? ".cr-league-content"
                : ".cr-full-report",
          ) ||
          ["PageUp", "PageDown", "Home", "End"].includes(e.key))
          ? shell.querySelector<HTMLElement>(
              tab === "Team Chat"
                ? ".cr-chat-log"
                : tab === "League table"
                  ? ".cr-league-content"
                  : ".cr-full-report",
            )
          : null);
      if (
        timeline &&
        ["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End"].includes(
          e.key,
        )
      ) {
        e.preventDefault();
        if (e.key === "Home" || e.key === "End")
          timeline.scrollTop = e.key === "Home" ? 0 : timeline.scrollHeight;
        else
          timeline.scrollBy(
            0,
            (e.key === "ArrowUp" || e.key === "PageUp" ? -1 : 1) *
              (e.key.startsWith("Page") ? timeline.clientHeight * 0.8 : 60),
          );
      } else if (dirs[e.key]) {
        e.preventDefault();
        move(dirs[e.key]);
      } else if (e.key === "Escape") {
        e.preventDefault();
        back();
      } else if (e.key === "[" || e.key === "]") {
        e.preventDefault();
        changeTab(e.key === "[" ? -1 : 1);
      }
    };
    const buttons = () =>
      [0, 1, 4, 5, 9, 2, 6, 7, 3].map((i) => !!menuPad()?.buttons[i]?.pressed);
    let previous = buttons(),
      dir = "",
      repeatAt = 0;
    function pad(now: number) {
      if (!root.isConnected) return;
      const p = menuPad(),
        d = p ? menuDirection(p) : "",
        pressed = buttons();
      const openDialog = shell.querySelector<HTMLDialogElement>("dialog[open]");
      const freeCursor =
        !root.hidden &&
        (!openDialog ||
          openDialog.matches(
            ".cr-play-dialog, .cr-timeline-dialog, .cc-sleep-dialog, .cc-growth-dialog, .cc-recognition-dialog",
          ));
      cursor?.update(freeCursor ? p : undefined, now, openDialog ?? root);
      if (!root.hidden && p) {
        if (!freeCursor && d && (dir !== d || now >= repeatAt)) {
          move(d);
          repeatAt = now + (dir === d ? 150 : 380);
        }
        if (
          pressed[0] &&
          !previous[0] &&
          !openDialog?.matches('[aria-labelledby="cr-recap-title"]')
        ) {
          const confirm = shell.querySelector<HTMLButtonElement>(
            'dialog[open] [data-action="confirm-delete"]',
          );
          if (openDialog?.matches(".cc-training-recap"))
            openDialog.dispatchEvent(
              new CustomEvent("training-recap-action", { detail: "advance" }),
            );
          else if (freeCursor) cursor?.click();
          else (confirm ?? (document.activeElement as HTMLElement))?.click();
        }
        if (pressed[5] && !previous[5] && !openDialog) {
          if (screen === "hub" && tab === "Lineup Lab")
            shell
              .querySelector<HTMLButtonElement>("#lu-remove-player")
              ?.click();
          else if (tab === "League table") playLeagueStandings();
          else if (tab === "My Career") playStandings(true);
        }
        if (pressed[1] && !previous[1]) {
          if (openDialog?.matches(".cc-training-recap"))
            openDialog.dispatchEvent(
              new CustomEvent("training-recap-action", { detail: "skip" }),
            );
          else if (tab === "Lineup Lab")
            shell.querySelector<HTMLButtonElement>("#lu-legend-back")?.click();
          else back();
        }
        if (tab === "Lineup Lab") {
          if (pressed[6] && !previous[6])
            shell.querySelector<HTMLButtonElement>("#lu-prev")?.click();
          if (pressed[7] && !previous[7])
            shell.querySelector<HTMLButtonElement>("#lu-next")?.click();
        }
        if (screen === "hub" && tab === "Squad Growth" && !openDialog) {
          const step =
            Number(pressed[7] && !previous[7]) -
            Number(pressed[6] && !previous[6]);
          if (step)
            void action(
              `growth-stat-${(growthStat + step + ratingLabels.length) % ratingLabels.length}`,
            ).catch(error);
        }
        if (openDialog?.matches(".cc-training-recap")) {
          if (pressed[2] && !previous[2])
            openDialog.dispatchEvent(
              new CustomEvent("training-recap-action", { detail: "previous" }),
            );
          if (pressed[3] && !previous[3])
            openDialog.dispatchEvent(
              new CustomEvent("training-recap-action", { detail: "next" }),
            );
        }
        if (openDialog?.matches(".bp-dialog")) {
          const tabStep =
            Number(pressed[3] && !previous[3]) -
            Number(pressed[2] && !previous[2]);
          const attributeStep =
            Number(pressed[7] && !previous[7]) -
            Number(pressed[6] && !previous[6]);
          if (tabStep)
            openDialog.dispatchEvent(
              new CustomEvent("profile-tab", { detail: tabStep }),
            );
          if (attributeStep)
            openDialog.dispatchEvent(
              new CustomEvent("profile-subtab", { detail: attributeStep }),
            );
        }
        if (pressed[2] && !previous[2]) changeTab(-1);
        if (pressed[3] && !previous[3]) changeTab(1);
        if (
          pressed[8] &&
          !previous[8] &&
          openDialog?.matches(".cc-recognition-dialog")
        )
          openDialog
            .querySelector<HTMLButtonElement>('[data-recognition="skip"]')
            ?.click();
        if (pressed[8] && !previous[8] && !openDialog) {
          if (screen === "hub" && tab === "Messages" && c?.captain)
            void action("messages-mark-all-read").catch(error);
          else if (canSleep()) void action("captain-sleep").catch(error);
        }
        if (pressed[4] && !previous[4]) {
          if (openDialog?.matches(".cc-recognition-dialog")) {
            openDialog
              .querySelector<HTMLButtonElement>('[data-recognition="award"]')
              ?.click();
          } else if (openDialog?.matches(".cc-sleep-dialog")) {
            void action("confirm-sleep").catch(error);
          } else if (tab === "Lineup Lab" && screen === "hub")
            shell.querySelector<HTMLButtonElement>("#lu-start")?.click();
          else if (screen === "election")
            void action("accept-captain").catch(error);
          else if (screen === "setup") void action("create").catch(error);
          else if (screen === "mode") void action("continue-mode").catch(error);
          else if (!openDialog && canStartMatchday())
            void action("choose-mode").catch(error);
        }
        const scroll = p.axes[3] ?? 0;
        if (Math.abs(scroll) > 0.22) {
          const scrollTarget =
            screen === "hub" && tab === "Team Chat"
              ? shell.querySelector<HTMLElement>(".cr-chat-log")
              : screen === "hub" && tab === "Development"
                ? shell.querySelector<HTMLElement>(".cr-full-report")
                : null;
          (scrollTarget ?? scrollArea()).scrollBy(0, scroll * 24);
        }
      }
      dir = d;
      previous = pressed;
      frame = requestAnimationFrame(pad);
    }
    try {
      if (resume !== undefined) {
        c = loadSlot(slot);
        if (c && restoreSnapkickPosts(c)) saveSlot(slot, c);
        screen = c
          ? c.captain && !c.captain.introductionSeen
            ? "election"
            : "hub"
          : "slots";
      }
      draw();
      trainingRecap();
      if (c && c.reports.length > c.round) animateTable();
    } catch (e) {
      error(e);
    }
    frame = requestAnimationFrame(pad);
  });
}
