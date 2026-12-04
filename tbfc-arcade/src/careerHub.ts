import ratingStar from "./art/career-rating-star.png?url";
import ratingHalfStar from "./art/career-rating-half-star.png?url";
import { careerAudit } from "./careerAudit.ts";
import { isLocalChallengePreview } from "./achievements/ui";
import { careerBiography } from "./careerBiographies.ts";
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

function trophyCircle(player: string, roster: string[]) {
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
        const lift = center && trophyLifts[name];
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
const division = (s: string) =>
  s === "beginners" ? "Beginners" : s.toUpperCase();
const btn = (action: string, label: string, primary = false) =>
  `<button data-action="${action}" class="${primary ? "primary" : ""}">${label}</button>`;
const panel = (title: string, body: string, extraClass = "") =>
  `<section class="cr-panel${extraClass ? " " + extraClass : ""}"><h2>${title}</h2>${body}</section>`;
function nextDevelopmentBar(
  c: Career,
  label: (typeof ratingLabels)[number],
  report = c.reports.at(-1),
) {
  const value = c.attributes?.[label] ?? c.development?.start[label] ?? 0;
  const progress = c.development?.progress[label] ?? 0;
  const fraction =
    value === 99 ? 1 : Math.min(1, progress / developmentThreshold(value));
  const change = report?.individual?.changes?.[label];
  const animate = change && change.earned > 0 && !report?.growthPresented;
  const before = change
    ? (change.progressBefore ?? progress) /
      (change.thresholdBefore ?? developmentThreshold(value))
    : fraction;
  const gains =
    value === 99 ? 0 : (change?.after ?? value) - (change?.before ?? value);
  const segments = developmentConfig.pacing.notchesPerPoint;
  return `<div class="cr-next-development"><div class="cr-next-progress" role="progressbar" aria-label="${label} progress to ${value === 99 ? "maximum" : value + 1}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(fraction * 100)}" style="--segments:${segments}" ${animate ? `data-progress-before="${before}" data-progress-after="${fraction}" data-progress-gains="${gains}"` : ""}><i style="transform:scaleX(${fraction})"></i></div><small>${value === 99 ? "MAX" : change?.earned ? `+${change.earned} ${change.earned === 1 ? "Notch" : "Notches"} last match` : ""}</small></div>`;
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
function reportStars(stars: number | null) {
  if (stars === null) return "";
  return `<div class="cr-report-rating" role="img" aria-label="Match rating: ${stars} out of 5 stars"><span class="cr-report-stars" aria-hidden="true">${Array.from({length: 5}, (_, i) => `<span class="cr-report-star"><img class="cr-star-empty" src="${ratingStar}" alt="">${stars >= i + 1 ? `<img src="${ratingStar}" alt="">` : stars >= i + .5 ? `<img class="cr-star-half" src="${ratingHalfStar}" alt="">` : ""}</span>`).join("")}</span><strong aria-hidden="true">${stars.toFixed(1)} <small>/ 5</small></strong></div>`;
}
function reportStat(label: string, value: number | null) {
  const distance = label === "Distance (metres)";
  const title = distance ? "Distance (Miles)" : label.replace(/\b[a-z]/g, c => c.toUpperCase());
  const display = value === null ? "N/A" : distance ? (value / 1609.344).toFixed(2) : `${value}${label === "Passing accuracy" ? "%" : ""}`;
  return `<div><span>${title}</span><b>${display}</b></div>`;
}
function ordinal(n: number) {
  const mod = n % 100;
  return `${n}${mod >= 11 && mod <= 13 ? "th" : ({1: "st", 2: "nd", 3: "rd"} as Record<number, string>)[n % 10] ?? "th"}`;
}
const weekDays = ["Fri", "Sat", "Sun", "Mon", "Tue", "Wed", "Thu"];
function weekStrip(c: Career, advancing = false) {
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
      const selectable = !advancing && c.reports.length === c.round && offset > c.day && offset <= 5;
      return `<li ${i === current ? 'aria-current="date"' : ""}><b>${day}</b><span>${label}</span>${offset === 5 ? "<small>Matchday</small>" : ""}${selectable ? `<button class="cr-calendar-day" data-action="advance-day-${offset}" aria-label="Advance to ${day}, ${label}${offset === 5 ? ", Matchday" : ""}"></button>` : ""}</li>`;
    })
    .join("");
  return `<ol class="cr-week" aria-label="Career week" style="--day:${current}">${cells}</ol>`;
}
function standings(c: Career) {
  return (
    '<table class="cr-standings"><thead><tr><th>#</th><th class="team">Club</th><th>P</th><th>W</th><th>D</th><th>L</th><th>GD</th><th>Pts</th></tr></thead><tbody>' +
    table(c)
      .map(
        (r, i) =>
          `<tr data-club="${r.club}" class="cr-standings-row ${r.club === 0 ? "tb" : ""}"><td>${i + 1}</td><td class="team"><img class="cr-crest" src="${careerClubs(c)[r.club].crest}" alt="">${careerClubs(c)[r.club].name}</td><td>${r.p}</td><td>${r.w}</td><td>${r.d}</td><td>${r.l}</td><td>${r.gf - r.ga}</td><td>${r.pts}</td></tr>`,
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
  return `<div class="cr-bracket"><div class="cr-bracket-semis">${match(semifinals[0], "Semifinal 1")}${match(semifinals[1], "Semifinal 2")}</div><div class="cr-bracket-final">${match(final, "Championship Final", finalistA, finalistB)}</div></div>${c.round === 5 ? '<p class="cr-bracket-note">Projected seeds · Final bracket locks after Week 6</p>' : ""}`;
}
export function careerHub(
  portraits: Record<string, string>,
  fallSheets: Record<string, string | undefined>,
  settings: MatchSettings,
  resume?: number,
): Promise<Ticket | null> {
  const roster = Object.keys(portraits);
  const root = document.createElement("div");
  root.id = "career";
  const style = document.createElement("style");
  style.textContent = css;
  root.append(style);
  const shell = document.createElement("div");
  shell.className = "cr-shell";
  shell.tabIndex = -1;
  root.append(shell);
  document.body.append(root);
  const main = document.querySelector("main")!;
  main.inert = true;
  let slot = resume ?? 0,
    c: Career | null = null,
    screen: "slots" | "setup" | "hub" | "mode" = "slots",
    fixtureMode: "burner" | "team" | "sim" = "team",
    selectedPlayMode: "burner" | "team" | "sim" | undefined,
    tab = "My Career",
    frame = 0;
  let advancingWeek = false;
  let pollSeen = new Set<string>();
  let pollWeek = "";
  let cursor: ReturnType<typeof menuCursor> | undefined;
  const face = (n: string) =>
    headshots[n]
      ? `<img class="cr-face cr-headshot" src="${headshots[n]}" alt="">`
      : `<span class="cr-face" style="background-image:url('${portraits[n]}')"></span>`;
  function chatRow(name: string, text: string, date: string, answer?: string) {
    const tag =
      answer === "No"
        ? '<span class="cr-rsvp no">✕ NO</span>'
        : answer === "Yes" || answer === "Late"
          ? '<span class="cr-rsvp">✓ YES</span>'
          : "";
    return `<div class="msg">${portraits[name] ? face(name) : ""}<div><small>${name} · ${date}</small><p>${text}${tag}</p></div></div>`;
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
    player: roster[0],
    division: "d5",
    chaos: "Authentic",
    speed: "10",
  });
  let viewingUnread = 0;
  let setup = defaults();
  const tabs = ["My Career", "Development", "Team Chat", "League table"];
  return new Promise((resolve) => {
    function leave(ticket: Ticket | null) {
      cancelAnimationFrame(frame);
      cursor?.destroy();
      root.remove();
      main.inert = false;
      resolve(ticket);
    }
    async function revealWeek(targetDay = 5) {
      if (!c || advancingWeek) return;
      advancingWeek = true;
      const career = c;
      draw();
      try {
        while (career.day < targetDay && root.isConnected && c === career) {
          await new Promise((resolve) => setTimeout(resolve, 850));
          if (!root.isConnected || c !== career) return;
          career.day++;
          save();
          draw();
          const chatLog = shell.querySelector<HTMLElement>(".cr-chat-log");
          if (chatLog) chatLog.scrollTop = chatLog.scrollHeight;
        }
      } finally {
        advancingWeek = false;
        if (root.isConnected && c === career) draw();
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
    function scrollArea() {
      return shell.querySelector<HTMLElement>(".cr-timeline-scroll") ?? root;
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
      const progressBars = Array.from(
        scope.querySelectorAll<HTMLElement>("[data-progress-before]"),
      );
      if ((!tiles.length && !progressBars.length) || !c) return;
      if (!report || report.growthPresented) return;
      report.growthPresented = true;
      save(); // Persist presentation state before any animation can be interrupted.
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const start = performance.now();
      const tick = (now: number) => {
        if (!(tiles[0] ?? progressBars[0]).isConnected) return;
        const t = Math.min(1, (now - start) / 1250),
          ease = 1 - Math.pow(1 - t, 4);
        for (const tile of tiles) {
          const before = Number(tile.dataset.growthBefore),
            after = Number(tile.dataset.growthAfter);
          const value = before + (after - before) * ease;
          tile.querySelector("b")!.textContent = String(Math.round(value));
        }
        for (const bar of progressBars) {
          const before = Number(bar.dataset.progressBefore),
            after = Number(bar.dataset.progressAfter),
            gains = Number(bar.dataset.progressGains);
          const total = before + (gains + after - before) * ease;
          const fraction =
            t === 1 ? after : Math.min(1, total >= 1 ? total % 1 : total);
          bar.querySelector<HTMLElement>("i")!.style.transform =
            `scaleX(${fraction})`;
        }
        if (t < 1) requestAnimationFrame(tick);
      };
      tick(start);
    }
    function draw(focus = "") {
      if (screen === "hub" && c && returnToCareerFriday(c, roster, burnerEligibility)) save();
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
          "Career Saves",
          '<div class="cr-saves">' +
            [0, 1, 2]
              .map((i) => {
                try {
                  const s = loadSlot(i);
                  return btn(
                    "slot" + i,
                    s
                      ? `${face(s.player)}<strong>${s.player}</strong><small>${seasonName(s.season)} · ${division(s.division)}</small><span>${ordinal(s.season)} Club Season · Week ${s.round + 1}</span><small>Level ${1 + Math.floor(s.xp / 100)} · ${s.xp} XP</small>`
                      : `<strong>New Career</strong><small>Slot ${i + 1}</small>`,
                  );
                } catch {
                  return "<p>Slot " + (i + 1) + " · Unable to read save</p>";
                }
              })
              .join("") +
            "</div>",
        );
      } else if (screen === "setup") {
        const choices = (
          key: keyof typeof setup,
          label: string,
          options: readonly string[],
        ) =>
          `<fieldset><legend>${label}</legend><div class="cr-options">${options.map((v, i) => `<button data-action="pick-${key}-${i}" data-field="${key}" value="${v}" aria-pressed="${setup[key] === v}">${key === "division" ? division(v) : key === "speed" ? halfDurationLabel(Number(v) as MatchSettings["speed"]) : v}</button>`).join("")}</div></fieldset>`;
        const [number, position] = bios[setup.player];
        const stats = playerRatings[number]!;
        const bars = ratingLabels
          .map(
            (label, i) =>
              `<div class="cr-rating"><span>${label}</span><b>${stats[i]}</b><div class="cr-track"><i style="transform:scaleX(${stats[i] / 100})"></i></div></div>`,
          )
          .join("");
        const grid = roster
          .filter(
            (n) =>
              setup.careerType !== "Player Career" ||
              bios[n]?.[1] !== "Goalkeeper",
          )
          .map(
            (n, i) =>
              `<button data-action="pick-player-${i}" data-field="player" value="${n}" aria-pressed="${setup.player === n}">${face(n)}${n}</button>`,
          )
          .join("");
        const playerCareer = setup.careerType === "Player Career";
        const careerDescription = `<div class="cr-career-description"><p class="${playerCareer ? "is-selected" : ""}" aria-hidden="${!playerCareer}">Choose your Burner and build their legacy. Develop their attributes through performances, track individual career statistics, and choose to play as your Burner, control the entire team, or simulate each match.</p><p class="${playerCareer ? "" : "is-selected"}" aria-hidden="${playerCareer}">Take charge of Turf Burners FC. Manage your squad, select your formations, control the entire team, and lead the club through multiple seasons in pursuit of trophies and promotion.</p></div>`;
        const settings =
          choices("careerType", "Career Type", [
            "Player Career",
            "Manager Career",
          ]) +
          careerDescription +
          (playerCareer
            ? "<p>Starting Division · Beginners</p>"
            : choices("division", "Starting Division", tiers)) +
          choices("chaos", "Team Availability", ["Authentic", "Chaos"]) +
          choices("speed", "Half Length", ["20", "10", "5"]);
        content =
          '<div class="cr-setup">' +
          panel(
            "Select Player",
            `<div class="cr-roster">${grid}</div>`,
            "cr-select-panel",
          ) +
          '<div class="cr-setup-details">' +
          panel(
            "Player Info",
            `<div class="cr-player-info-grid"><div class="cr-player-identity"><div class="cr-hero" data-player="${setup.player}" role="img" aria-label="${setup.player} running" style="${playerRunStyle(setup.player)}"></div><h3>${setup.player}</h3><small>#${number} · ${position}</small></div><div class="cr-bars">${playerCareer ? `<h3>${careerBiography(setup.player).archetype}</h3><p>${careerBiography(setup.player).text}</p><p>${careerBiography(setup.player).tags.join(" · ")}</p>` : bars}</div></div>`,
            "cr-player-info",
          ) +
          panel("Season Settings", settings, "cr-season-settings") +
          "</div></div>";
      }
      if (screen === "mode" && state) {
        const playerCareer = state.careerType === "player";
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
        modeDialog = `<dialog class="cr-play-dialog" data-mode-count="${playerCareer ? 3 : 2}" tabindex="-1" aria-labelledby="cr-play-title"><section class="cr-mode"><h1 id="cr-play-title">How will you play?</h1><div class="cr-mode-options" style="--mode-count:${playerCareer ? 3 : 2}">${playerCareer ? `<button data-action="mode-burner" aria-pressed="${selectedPlayMode === "burner"}"><span class="cr-mode-art" aria-hidden="true">${sprite(state.player, "cr-mode-lead")}</span><span><b>PLAY AS BURNER</b><small>Control ${state.player} exclusively.</small></span></button>` : ""}<button data-action="mode-team" aria-pressed="${selectedPlayMode === "team"}"><span class="cr-mode-art cr-mode-team-art" aria-hidden="true">${teammates.map((name, i) => sprite(name, `cr-mode-wing cr-mode-wing-${i}`)).join("")}${sprite(lead, "cr-mode-lead")}</span><span><b>PLAY AS TEAM</b><small>Control the entire Turf Burners squad.</small></span></button><button data-action="mode-sim" aria-pressed="${selectedPlayMode === "sim"}"><span class="cr-mode-art cr-mode-sim-art" aria-hidden="true">${sprite(simulatedBurner, "cr-mode-lead cr-mode-digital")}</span><span><b>SIMULATE MATCH</b><small>Advance to the final result.</small></span></button></div></section><div class="cr-help menu-legend controller-legend"><span>${hint("Arrows", "LS")} Cursor</span><span>${hint("Enter", "A")} Select</span><button data-action="menu-back">${hint("Esc", "B")} Back</button><button data-action="continue-mode" ${selectedPlayMode ? "" : "disabled"}>${padBadge("Menu")} Continue to Lineup</button></div></dialog>`;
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
        navigation = `<nav class="cr-sections" aria-label="Career sections">${menuBumper("previous", "Previous career section", 'data-action="previous-tab"')}${tabs.map((t, i) => `<button data-action="tab${i}" aria-current="${t === tab ? "page" : "false"}">${t === "Development" ? (s.careerType === "team" ? "Team Development" : "Player Development") : t}${t === "Team Chat" && unread ? ` <span class="cr-unread" aria-label="${unread} unread messages">${unread}</span>` : ""}</button>`).join("")}${menuBumper("next", "Next career section", 'data-action="next-tab"')}</nav>`;
        if (tab === "My Career") {
          content += weekStrip(s, advancingWeek);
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
              ? "<button disabled>Advancing Week…</button>"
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
          const choices = ratingLabels
            .map((stat, i) => {
              const value = careerRating(s, s.player, stat, base[i]);
              return `<div class="cr-attribute-summary"><span>${stat}</span><b>${value}</b><span class="cr-track" aria-hidden="true"><i style="transform:scaleX(${value / 100})"></i></span></div>`;
            })
            .join("");
          const training = panel(
            "Player development",
            `<button class="cr-development-link" data-action="tab1" aria-label="Open Player Development"></button><div inert><div class="cr-dev-profile"><span class="cr-dev-sprite" aria-hidden="true" style="background-image:url('${portraits[s.player]}')"></span><div><h3>${s.player}</h3><small>${careerTitle(s.xp)}</small><div class="cr-rating"><strong>Level ${1 + Math.floor(s.xp / 100)}</strong><b>${s.xp} XP</b><div class="cr-track"><i style="transform:scaleX(${(s.xp % 100) / 100})"></i></div></div><small>${100 - (s.xp % 100)} XP to next level</small></div></div><div class="cr-training">${choices}</div></div>`,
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
          const dashboard = `<div class="cr-grid cr-dashboard"><aside>${panel(title, `${fixtureRow(s, s.round, gameIndex, false)}${summary}<div class="cr-actions">${actions}</div>`, "cr-match-card")}${training}</aside><div class="cr-dashboard-middle">${panel("Matchday Poll", poll)}${chatPreview}${done ? panel("Around the league", scores(s, s.round)) : ""}</div><div class="cr-dashboard-league">${s.round >= 6 && !done ? panel("Playoff Fixtures", scores(s, s.round)) : ""}${s.round >= 5 ? panel("Championship Bracket", championshipBracket(s)) : ""}${panel(s.round >= 6 ? "Final league table" : "League table", standings(s), "cr-league-card")}</div></div>`;
          content += dashboard;
          content += btn("delete", "Delete career");
        } else if (tab === "Development") {
          const manager = s.careerType === "team";
          const names = manager ? roster : [s.player];
          const rows = names
            .map((name) => {
              const stats = careerSeasonPlayerStats(s.reports, name);
              return `<tr><th scope="row"><span class="cr-dev-table-player">${face(name)}${name}</span></th><td>${stats.appearances}</td><td>${stats.goals}</td><td>${stats.assists}</td><td>${stats.yellow}</td></tr>`;
            })
            .join("");
          const seasonStats = `<div class="cr-development-table-wrap"><table class="cr-development-table"><thead><tr><th scope="col">Player</th><th scope="col">Appearances</th><th scope="col">Goals</th><th scope="col">Assists</th><th scope="col">Yellow Cards</th></tr></thead><tbody>${rows}</tbody></table></div>`;
          let attributes = "";
          if (!manager) {
            const base = playerRatings[bios[s.player][0]]!;
            attributes = panel(
              "Career Growth",
              `<div class="cr-attribute-tiles"><div class="cr-attribute-tile cr-attribute-player"><h3>${s.player}</h3><small>#${bios[s.player][0]} · ${bios[s.player][1]}</small><small>${careerTitle(s.xp)} · Level ${1 + Math.floor(s.xp / 100)}</small><small>${s.xp} XP · ${100 - (s.xp % 100)} to next level</small><span class="cr-dev-sprite" style="background-image:url('${portraits[s.player]}')" aria-hidden="true"></span></div>${ratingLabels
                .map((label, i) => {
                  const value = careerRating(s, s.player, label, base[i]);
                  const start = s.development?.start[label] ?? value;
                  const delta = Math.max(0, value - start);
                  const progress = s.development?.progress[label] ?? 0;
                  return `<div class="cr-attribute-tile" ${s.reports.at(-1)?.growthPresented !== true && s.reports.at(-1)?.individual?.changes?.[label]?.after !== s.reports.at(-1)?.individual?.changes?.[label]?.before ? `data-growth-before="${s.reports.at(-1)?.individual?.changes?.[label]?.before ?? value}" data-growth-after="${value}" data-growth-start="${start}"` : ""}><span>${label}</span><b>${value}</b><small>+${delta} since career start</small>${(() => {
                    const change =
                      s.reports.at(-1)?.individual?.changes?.[label];
                    return change && change.after > change.before
                      ? `<small class="cr-latest-gain">+${change.after - change.before} last match</small>`
                      : "";
                  })()}${nextDevelopmentBar(s, label)}</div>`;
                })
                .join("")}</div>`,
            );
          }
          const latest = s.reports.at(-1) ?? s.history.at(-1)?.reports.at(-1);
          const report = latest?.individual;
          const details = manager
            ? ""
            : panel(
                "Last Match Report",
                report
                  ? `<p>Matchday ${latest?.context?.matchday ?? "—"} · ${latest?.context?.opponent ?? "Opponent"} · ${latest?.context?.date ?? ""} · ${latest?.score.join(" – ")} · ${latest && latest.score[0] > latest.score[1] ? "Win" : latest && latest.score[0] < latest.score[1] ? "Loss" : "Draw"}</p><p>${report.position} · ${report.label} · ${latest?.mode === "burner" ? "Play as Burner" : latest?.mode === "team" ? "Play as Team" : "Simulate Match"}${latest?.simulatedFrom !== undefined ? " · Simulated from " + Math.floor(latest.simulatedFrom) + "′" : ""}${!latest?.played.includes(s.player) ? " · Did not play" : ""}</p>${reportStars(report.stars)}<p>Goals, assists and events cover the whole fixture. Other statistics and the performance rating cover the played portion; unavailable statistics show N/A. Automatic development only credits your human-controlled actions.</p><div class="cr-report-stats">${Object.entries(
                      report.stats,
                    )
                      .map(
                        ([label, value]) => reportStat(label, value),
                      )
                      .join(
                        "",
                      )}</div><h3>Your Match Events</h3>${report.events.length ? `<ol class="cr-individual-events" aria-label="Your match events">${report.events.map((event) => `<li><time>${event.minute}′</time><span class="cr-event-icon cr-event-icon-${event.kind === "Assist" ? "assist" : event.kind === "Yellow card" ? "yellow" : "goal"}" aria-hidden="true"></span><strong>${event.kind}</strong>${event.related ? `<span>${event.kind === "Goal" ? "Assisted by" : "Goal scored by"} ${event.related}</span>` : ""}</li>`).join("")}</ol>` : "<p>No individual events recorded.</p>"}${report.feedback.map((line, i) => `<h3>${i === 0 ? "What Went Well" : "Development Opportunity"}</h3><p>${line}</p>`).join("")}`
                  : '<p style="font-size: 1.25rem; text-align: center;">Your first finalized match report will appear here.</p>',
              );
          content = `<div class="cr-development">${attributes}${details}${panel("Season Stats", seasonStats)}${!manager && isLocalChallengePreview() ? btn("export-career-audit", "Export Career Audit") : ""}</div>`;
        } else if (tab === "Team Chat") {
          function divider(date: string, season?: number, round?: number) {
            for (const entry of [s, ...s.history.slice().reverse()]) {
              if (season !== undefined && season !== entry.season) continue;
              const week =
                round ??
                entry.schedule.findIndex(
                  (_, i) =>
                    calendarDate(
                      { ...s, season: entry.season, round: i },
                      5,
                    ) === date,
                );
              const game = entry.schedule[week]?.find(
                (g) => g.a === 0 || g.b === 0,
              );
              if (game?.score)
                return scoreRow(
                  game.a,
                  game.b,
                  game.score,
                  game.pens
                    ? "FINAL · " + game.pens.join("–") + " PENS"
                    : "FINAL",
                  "",
                  "vs",
                  careerClubs(entry),
                );
            }
            return "";
          }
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
            `<div class="cr-chat-log">${history + attendance + fullTime || "No messages yet."}</div>`,
          );
        } else if (tab === "League table") {
          for (const tier of [...tiers].reverse()) {
            if (tier === s.division) {
              content += panel(division(tier), standings(s));
              continue;
            }
            const league = s.otherLeagues?.[tier];
            const rows = league ? otherLeagueTable(league) : [];
            content += panel(
              division(tier),
              rows.length
                ? `<table class="cr-standings"><thead><tr><th>#</th><th class="team">Club</th><th>P</th><th>W</th><th>D</th><th>L</th><th>GD</th><th>Pts</th></tr></thead><tbody>${rows.map((r, i) => `<tr class="cr-standings-row"><td>${i + 1}</td><td class="team"><img class="cr-crest" src="${careerPool[r.club].crest}" alt="">${careerPool[r.club].name}</td><td>${r.p}</td><td>${r.w}</td><td>${r.d}</td><td>${r.l}</td><td>${r.gf - r.ga}</td><td>${r.pts}</td></tr>`).join("")}</tbody></table>`
                : "Awaiting teams",
            );
          }
        }
      }
      const heading =
        screen === "slots"
          ? ""
          : `<div class="cr-heading cr-hub-heading"><img src="${burners.crest}" alt=""><div><small>${burners.name}</small><h1>${screen === "setup" ? "New Career" : "Career Mode"}</h1></div>${(screen === "hub" || screen === "mode") && state ? `<span class="cr-season-context">${seasonName(state.season)} · ${division(state.division)}</span>` : ""}</div>`;
      shell.innerHTML = `${navigation ? `<header class="cr-hub-header">${heading}${navigation}</header><div class="cr-hub-content${tab === "Team Chat" ? " cr-chat-content" : ""}">${content}</div>` : screen === "setup" || screen === "mode" ? `<header class="cr-hub-header cr-setup-header">${heading}</header>${content}` : content}<div class="cr-help menu-legend controller-legend"><span>${hint("Arrows", "LS")} Cursor</span><span>${hint("Enter", "A")} Select</span><button data-action="menu-back">${hint("Esc", "B")} Back</button>${screen === "setup" ? `<button data-action="create">${padBadge("Menu")} Start Career</button>` : ""}</div>`;
      if (modeDialog) {
        shell.insertAdjacentHTML("beforeend", modeDialog);
        const dialog =
          shell.querySelector<HTMLDialogElement>(".cr-play-dialog")!;
        dialog.oncancel = (event) => {
          event.preventDefault();
          back();
        };
        dialog.showModal();
      }
      if (!state?.reports.at(-1)?.recapPending) animateAttributes();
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
      root.classList.toggle(
        "cr-chat-open",
        Boolean(navigation) && tab === "Team Chat",
      );
      root.classList.toggle("cr-slots-open", screen === "slots");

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
      if (!cursor) cursor = menuCursor(root);
      if (screen === "hub" && state) showRecap(state);
    }
    function showRecap(s: Career) {
      const reportRound = s.reports.length - 1;
      const report = s.reports[reportRound];
      if (!report?.recapPending) return;
      const dialog = document.createElement("dialog");
      dialog.className = "cr-recap";
      dialog.setAttribute("aria-labelledby", "cr-recap-title");
      const personal = report.performance;
      const goals = report.goals.filter(
        (g) => !g.ownGoal && !g.club && g.player === s.player,
      ).length;
      const stats = [
        ["Goals", goals],
        ["Assists", personal?.assists ?? "—"],
        ["Completed Passes", personal?.passes ?? "—"],
      ];
      const game = s.schedule[reportRound].find((g) => g.a === 0 || g.b === 0)!;
      const teams = careerClubs(s);
      const mode =
        report.simulatedFrom !== undefined
          ? "Simulated from " + Math.floor(report.simulatedFrom) + "′"
          : report.simulated
            ? "Simulated Match"
            : "Played Match";
      dialog.innerHTML = `<article><small>Full Time · ${mode}</small><h1 id="cr-recap-title">Match performance</h1>
        ${scoreRow(game.a, game.b, game.score!, game.pens ? "FINAL · " + game.pens.join("–") + " PENS" : "FINAL", "", "vs", teams)}
        <div class="cr-recap-player"><span class="cr-dev-sprite" style="background-image:url('${portraits[s.player]}')"></span><div><small>${report.played.includes(s.player) ? bios[s.player][1] : "Did not play"}</small><h2>${s.player}</h2></div></div>
        <dl>${stats.map(([label, value]) => `<div><dt>${label}</dt><dd>${value}</dd></div>`).join("")}</dl>
        ${report.simulated ? "<small>Assists and passes aren’t tracked in a full simulation.</small>" : report.simulatedFrom !== undefined ? "<small>Assists and passes cover the played portion.</small>" : ""}
        ${
          s.careerType !== "team" && report.individual?.changes
            ? `<section class="cr-recap-development"><h3>Development this match</h3><div>${ratingLabels
                .map((label) => {
                  const change = report.individual!.changes![label];
                  return `<div><strong>${label} · ${change?.after ?? s.attributes?.[label]}</strong>${change && change.after > change.before ? `<small class="cr-latest-gain">+${change.after - change.before}</small>` : ""}${nextDevelopmentBar(s, label, report)}</div>`;
                })
                .join("")}</div></section>`
            : ""
        }
        <div class="cr-recap-xp"><b>+${report.xpEarned} XP</b><span>${careerTitle(s.xp)} · Level ${1 + Math.floor(s.xp / 100)} · ${s.xp} Total XP</span><progress max="100" value="${s.xp % 100}" aria-label="Level progress"></progress>
        <strong>${100 - (s.xp % 100)} XP to next level</strong></div>
        </article><div class="cr-recap-legend menu-legend controller-legend">${btn("dismiss-recap", hint("Esc", "B") + " Close")}${s.careerType !== "team" ? btn("open-performance", hint("Enter", "A") + " View Full Report") : ""}</div>`;
      shell.append(dialog);
      dialog.onclose = () => {
        report.recapPending = false;
        try {
          saveSlot(slot, s);
        } catch (e) {
          error(e);
          return;
        }
        dialog.remove();
        shell
          .querySelector<HTMLElement>('[aria-current="page"]')
          ?.focus({ preventScroll: true });
      };
      dialog.showModal();
      dialog.querySelector("button")!.focus();
      animateAttributes(dialog, report);
      if (!report.xpPresented) {
        report.xpPresented = true;
        saveSlot(slot, s);
        if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
          const started = performance.now(),
            earned = report.xpEarned ?? 0,
            before = s.xp - earned;
          const xp = dialog.querySelector<HTMLElement>(".cr-recap-xp")!;
          const tick = (now: number) => {
            if (!dialog.isConnected) return;
            const t = Math.min(1, (now - started) / 1250),
              gain = Math.round(earned * (1 - Math.pow(1 - t, 4))),
              total = before + gain;
            xp.querySelector("b")!.textContent = `+${gain} XP`;
            xp.querySelector("span")!.textContent =
              `${careerTitle(total)} · Level ${1 + Math.floor(total / 100)} · ${total} Total XP`;
            xp.querySelector("progress")!.value = total % 100;
            xp.querySelector("strong")!.textContent =
              `${100 - (total % 100)} XP to next level`;
            if (t < 1) requestAnimationFrame(tick);
          };
          tick(started);
        }
      }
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
        ? `<div class="cr-relegation-pitch" role="img" aria-label="${s.player} lying on the pitch"><div class="cr-relegation-turf"></div><span><img src="${fall}" alt=""></span></div>`
        : "";
      dialog.innerHTML = `<article><small>${seasonName(s.season)}</small><h1 id="cr-season-result">${relegatedTo ? "Relegated from " + division(s.division) : division(s.division) + (winner ? " champions!" : " league finish")}</h1>
        ${winner ? trophyCircle(s.player, roster) : relegationScene}
        <dl><div><dt>Final position</dt><dd>${finish}</dd></div><div><dt>League points</dt><dd>${points}</dd></div></dl>
        ${winner && higher ? `<p>You’ve earned promotion to ${division(higher)}. If you stay in ${division(s.division)}, the runner-up will be promoted.</p>` : relegatedTo ? `<p>You’ll play in ${division(relegatedTo)} next season.</p>` : ""}
        <div class="cr-actions">${winner && higher ? btn("next", "Stay in " + division(s.division)) + btn("promote", "Move up to " + division(higher), true) : btn("next", "Start next season", true)}</div></article>`;
      shell.append(dialog);
      dialog.onclose = () => {
        dialog.remove();
        shell
          .querySelector<HTMLElement>('[data-action="season-wrap"]')
          ?.focus();
      };
      dialog.showModal();
      dialog.querySelector("button")!.focus();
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
    async function action(a: string) {
      if (a === "export-career-audit" && c && isLocalChallengePreview()) {
        const data = JSON.stringify(careerAudit(c), null, 2);
        const url = URL.createObjectURL(
          new Blob([data], { type: "application/json" }),
        );
        const link = document.createElement("a");
        link.href = url;
        link.download = `tbfc-career-audit-${c.development?.rosterId.replace(/[^a-z0-9-]/gi, "-") ?? "player"}-season-${c.season}.json`;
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
      if (a === "open-performance") {
        if (c?.reports.at(-1)) {
          c.reports.at(-1)!.recapPending = false;
          saveSlot(slot, c);
        }
        shell.querySelector<HTMLDialogElement>(".cr-recap")?.close();
        await action("tab1");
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
        dialog.className = "cr-keypad cr-delete-dialog";
        dialog.innerHTML = `<h2>Delete career?</h2><p>This permanently deletes this career and its season history.</p><div class="menu-legend controller-legend">${btn("cancel-delete", hint("Esc", "B") + " Cancel")}${btn("confirm-delete", hint("Enter", "A") + " Delete")}</div>`;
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
        screen = c ? "hub" : "setup";
        tab = "My Career";
        draw();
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
        if (b.dataset.field === "careerType") {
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
        const value = (id: keyof typeof setup) => setup[id];
        c = createCareer(
          value("player"),
          value("division") as Career["division"],
          crypto.getRandomValues(new Uint32Array(1))[0],
          roster,
          burnerEligibility,
          6,
          value("chaos") === "Chaos",
          value("careerType") === "Player Career" ? "player" : "team",
        );
        c.speed = Number(value("speed")) as Career["speed"];
        save();
        screen = "hub";
        draw();
        return;
      }
      if (!c) return;
      if (a.startsWith("advance-day-")) {
        const targetDay = Number(a.slice("advance-day-".length));
        if (screen !== "hub" || c.reports.length !== c.round ||
            !Number.isInteger(targetDay) || targetDay <= c.day || targetDay > 5) return;
        audio.menu("nav");
        await revealWeek(targetDay);
        return;
      }
      if (a === "advance-week") {
        if (c.reports.length !== c.round || c.day >= 5) return;
        audio.menu("success");
        await revealWeek();
        return;
      }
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
        if (a === "mode-burner" && c.careerType !== "player") return;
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
          if (chatLog) chatLog.scrollTop = chatLog.scrollHeight;
        }
        return;
      }
      if (a === "next" || a === "promote") {
        if (a === "next") audio.menu("success");
        nextWeek(c, roster, burnerEligibility, a === "promote");
        save();
        scrollArea().scrollTop = 0;
        await revealWeek();
        return;
      }
      if (a === "lineup" || a === "simline") {
        const mode = screen === "mode" ? fixtureMode : "team";
        const fixture = { home: burners, away: careerClubs(c)[opponent(c)] },
          sheet = c.week.sheet;
        const eligible = Object.fromEntries(
          [
            ...sheet.starters,
            ...sheet.bench,
            ...c.week.events
              .filter((e) => e.answer === "Yes" || e.answer === "Late")
              .map((e) => e.name),
          ].map((n) => [n, portraits[n]]),
        );
        cursor?.destroy();
        cursor = undefined;
        root.hidden = true;
        settings.difficulty = c.division;
        settings.speed = c.speed;
        Object.assign(settings, c.week.conditions);
        const lineup = await selectLineup(
          eligible,
          fixture,
          undefined,
          settings,
          sheet,
          c.bonds,
          c,
        );
        root.hidden = false;
        main.inert = true;
        if (!lineup) {
          draw(screen === "mode" ? `mode-${mode === "sim" ? "sim" : mode}` : a);
          return;
        }
        if (mode === "burner" && lineup.starters[6] === c.player) {
          window.alert(
            `${c.player} cannot play goalkeeper in Player Career. Choose an outfield position or the bench.`,
          );
          draw("mode-burner");
          return;
        }
        c.week.sheet = lineup;
        if (a === "lineup") {
          save();
          leave({
            career: c,
            slot,
            lineup,
            fixture,
            mode: mode === "burner" ? "burner" : "team",
          });
          return;
        }
        if (
          !window.confirm(
            `Simulate ${burners.name} vs ${fixture.away.name} with this lineup?`,
          )
        ) {
          draw("mode-sim");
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
      if (setup.careerType === "Player Career") {
        const biography = careerBiography(name);
        const bars = panel.querySelector(".cr-bars");
        if (bars)
          bars.innerHTML = `<h3>${biography.archetype}</h3><p>${biography.text}</p><p>${biography.tags.join(" · ")}</p>`;
      }
      const stats = playerRatings[number]!;
      panel.querySelectorAll(".cr-rating").forEach((row, i) => {
        row.querySelector("b")!.textContent = String(stats[i]);
        row.querySelector("i")!.style.transform = `scaleX(${stats[i] / 100})`;
      });
    }
    shell.addEventListener("focusin", (e) => {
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
      if (screen === "mode") {
        dialog?.close();
        screen = "hub";
        draw("choose-mode");
      } else if (dialog) dialog.close();
      else void action(screen === "slots" ? "back" : "slots").catch(error);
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
        area.querySelectorAll<HTMLElement>("button:enabled,summary"),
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
      const dirs: Record<string, string> = {
        ArrowUp: "u",
        ArrowDown: "d",
        ArrowLeft: "l",
        ArrowRight: "r",
      };
      const timeline = shell.querySelector<HTMLElement>(
        ".cr-timeline-dialog[open] .cr-timeline-scroll",
      );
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
      } else if (e.key === "Enter" && shell.querySelector('.cr-recap[open] [data-action="open-performance"]')) {
        e.preventDefault();
        void action("open-performance").catch(error);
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
      [0, 1, 4, 5, 9].map((i) => !!menuPad()?.buttons[i]?.pressed);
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
          openDialog.matches(".cr-play-dialog, .cr-timeline-dialog"));
      cursor?.update(freeCursor ? p : undefined, now, openDialog ?? root);
      if (!root.hidden && p) {
        if (!freeCursor && d && (dir !== d || now >= repeatAt)) {
          move(d);
          repeatAt = now + (dir === d ? 150 : 380);
        }
        if (pressed[0] && !previous[0]) {
          const confirm = shell.querySelector<HTMLButtonElement>(
            'dialog[open] [data-action="confirm-delete"]',
          );
          const fullReport = openDialog?.querySelector<HTMLButtonElement>('[data-action="open-performance"]');
          if (fullReport) fullReport.click();
          else if (freeCursor) cursor?.click();
          else (confirm ?? (document.activeElement as HTMLElement))?.click();
        }
        if (pressed[1] && !previous[1]) back();
        if (pressed[2] && !previous[2]) changeTab(-1);
        if (pressed[3] && !previous[3]) changeTab(1);
        if (pressed[4] && !previous[4]) {
          if (screen === "setup") void action("create").catch(error);
          else if (screen === "mode") void action("continue-mode").catch(error);
        }
        const scroll = p.axes[3] ?? 0;
        if (Math.abs(scroll) > 0.22) {
          const scrollTarget =
            screen === "hub" && tab === "Team Chat"
              ? shell.querySelector<HTMLElement>(".cr-chat-log")
              : null;
          (scrollTarget ?? scrollArea()).scrollBy(0, scroll * 12);
        }
      }
      dir = d;
      previous = pressed;
      frame = requestAnimationFrame(pad);
    }
    try {
      if (resume !== undefined) {
        c = loadSlot(slot);
        screen = c ? "hub" : "slots";
      }
      draw();
      if (c && c.reports.length > c.round) animateTable();
    } catch (e) {
      error(e);
    }
    frame = requestAnimationFrame(pad);
  });
}
