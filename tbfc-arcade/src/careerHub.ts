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
import { hint, menuBumper } from "./screenUI";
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
  availableUpgrades,
  careerRating,
  spendUpgrade,
  type Attribute,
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
  Nadia: [nadia_new_goal_support, 15, 8, 48, 45],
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
    );
  return scoreRow(
    g.a,
    g.b,
    null,
    calendarDate({ ...c, round: week }, 5),
    label,
    kickoffTime(g.kickoff!),
  );
}
const weekDays = ["Fri", "Sat", "Sun", "Mon", "Tue", "Wed", "Thu"];
function weekStrip(c: Career) {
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
      return `<li ${i === current ? 'aria-current="date"' : ""}><b>${day}</b><span>${label}</span>${offset === 5 ? "<small>Matchday</small>" : ""}</li>`;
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
  root.append(shell);
  document.body.append(root);
  const main = document.querySelector("main")!;
  main.inert = true;
  let slot = resume ?? 0,
    c: Career | null = null,
    screen: "slots" | "setup" | "hub" = "slots",
    tab = "My Career",
    timer = 0,
    frame = 0;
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
    player: roster[0],
    division: "d5",
    chaos: "Authentic",
    sim: "Allowed",
    speed: "10",
  });
  let viewingUnread = 0;
  let chosen: Attribute | undefined;
  let setup = defaults();
  const tabs = ["My Career", "Team Chat", "League table", "Squad", "History"];
  return new Promise((resolve) => {
    function leave(ticket: Ticket | null) {
      clearTimeout(timer);
      cancelAnimationFrame(frame);
      cursor?.destroy();
      root.remove();
      main.inert = false;
      resolve(ticket);
    }
    function save() {
      bookRound(c!, careerRatings(c!));
      saveSlot(slot, c!);
    }
    function error(e: unknown) {
      clearTimeout(timer);
      timer = 0;
      shell.innerHTML = panel(
        "Career save",
        `<p class="cr-error"></p><div class="menu-legend controller-legend">${btn("back", hint("Esc", "B") + " Back to Main Menu")}</div>`,
      );
      shell.querySelector("p")!.textContent = String(e);
    }
    function scrollArea() {
      return (
        shell.querySelector<HTMLElement>(
          ".cr-chat-log, .cr-hub-content:not(.cr-chat-content)",
        ) ?? root
      );
    }
    function draw(focus = "") {
      const previousScroll = scrollArea().scrollTop;
      const state = c;
      let content = "";
      let navigation = "";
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
                      ? `${face(s.player)}<strong>${s.player}</strong><small>${seasonName(s.season)} · ${division(s.division)}</small><span>Week ${s.round + 1}</span>`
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
          .map(
            (n, i) =>
              `<button data-action="pick-player-${i}" data-field="player" value="${n}" aria-pressed="${setup.player === n}">${face(n)}${n}</button>`,
          )
          .join("");
        const settings =
          choices("division", "Starting Division", tiers) +
          choices("chaos", "Team Availability", ["Authentic", "Chaos"]) +
          choices("sim", "Match Simulation", ["Allowed", "Disabled"]) +
          choices("speed", "Half Length", ["20", "10", "5"]);
        content =
          '<div class="cr-setup">' +
          panel(
            "Select Player",
            `<div class="cr-hero" data-player="${setup.player}" style="background-image:url('${portraits[setup.player]}')"></div><h3>${setup.player}</h3><small>#${number} · ${position}</small><div class="cr-bars">${bars}</div>`,
          ) +
          panel(
            "Roster",
            `<div class="cr-roster">${grid}</div><h2>Season Settings</h2>${settings}<div class="cr-actions cr-start">${btn("create", "Start Career", true)}</div>`,
          ) +
          "</div>";
      } else if (state) {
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
        navigation = `<nav class="cr-sections" aria-label="Career sections">${menuBumper("previous", "Previous career section", 'data-action="previous-tab"')}${tabs.map((t, i) => `<button data-action="tab${i}" aria-current="${t === tab ? "page" : "false"}">${t}${t === "Team Chat" && unread ? ` <span class="cr-unread" aria-label="${unread} unread messages">${unread}</span>` : ""}${t === "My Career" && availableUpgrades(s) ? " (+" + availableUpgrades(s) + ")" : ""}</button>`).join("")}${menuBumper("next", "Next career section", 'data-action="next-tab"')}</nav>`;
        if (tab === "My Career") {
          content += weekStrip(s);
          const title = stage(s.round, gameIndex);
          let actions = "",
            summary = "";
          if (done) {
            summary = `<p>${report.simulatedFrom !== undefined ? "Remainder Simulated From " + Math.floor(report.simulatedFrom) + "′" : report.simulated ? "Simulated" : "Played"} · Shots ${report.shots.join(" – ")}${report.pens ? " · Penalties " + report.pens.join(" – ") : ""}</p>`;
            summary +=
              report.goals
                .map(
                  (g) =>
                    `<div>${g.minute}′ · ${g.player} · ${careerClubs(c)[g.club].name}</div>`,
                )
                .join("") || "";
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
              actions = btn("season-wrap", "Season wrap-up", true);
            } else actions = btn("next", "Continue to next week", true);
          } else if (s.day === 5)
            actions =
              btn("lineup", "Set lineup & play", true) +
              (s.simulate ? btn("simline", "Set lineup & simulate") : "");
          else
            actions =
              btn("advance", "Advance day", true) +
              btn(
                timer ? "stop" : "fast",
                timer ? "Pause advance" : "Advance to matchday",
              );
          const buckets: Record<"Yes" | "No", string[]> = { Yes: [], No: [] };
          for (const name of roster) {
            const answer = visible
              .filter((event) => event.name === name)
              .at(-1)?.answer;
            if (answer === "Yes" || answer === "No" || answer === "Late") {
              buckets[answer === "No" ? "No" : "Yes"].push(
                `<span role="img" aria-label="${name}" title="${name}">${face(name)}</span>`,
              );
            }
          }
          const poll = Object.entries(buckets)
            .map(
              ([answer, heads]) =>
                `<div class="cr-vote-group"><b>${answer}</b><div>${heads.join("")}</div></div>`,
            )
            .join("");
          const base = playerRatings[bios[s.player][0]]!,
            credits = availableUpgrades(s);
          const choices = ratingLabels
            .map((stat, i) => {
              const value = careerRating(s, s.player, stat, base[i]),
                canSpend = credits > 0 && value < 100;
              return `<button data-action="train-${i}" ${canSpend ? "" : "disabled"} aria-pressed="${stat === chosen}"><span>${stat}</span><b>${value}${canSpend ? " → " + Math.min(100, value + 2) : ""}</b><span class="cr-track" aria-hidden="true"><i style="transform:scaleX(${value / 100})"></i></span></button>`;
            })
            .join("");
          const training = panel(
            "Player development",
            `<div class="cr-dev-profile"><span class="cr-dev-sprite" aria-hidden="true" style="background-image:url('${portraits[s.player]}')"></span><div><h3>${s.player}</h3><div class="cr-rating"><strong>Level ${1 + Math.floor(s.xp / 100)}</strong><b>${s.xp} XP</b><div class="cr-track"><i style="transform:scaleX(${(s.xp % 100) / 100})"></i></div></div><small>${100 - (s.xp % 100)} XP to next level</small></div></div>${credits ? "<p>" + credits + " upgrade" + (credits === 1 ? "" : "s") + " available</p>" : ""}<div class="cr-training">${choices}</div>${chosen ? btn("upgrade", "Improve " + chosen, true) : ""}`,
            credits ? "cr-upgrade-ready" : "",
          );
          const dashboard = `<div class="cr-grid cr-dashboard"><div>${panel(title, `<strong class="cr-day">${calendarDate(s)}</strong> · ${s.day < -1 ? "Off-week" : done ? "Full Time" : s.day === 5 ? "Matchday" : "Next kickoff " + calendarDate(s, 5)} · ${s.week.conditions.time} · ${{ Sun: "Clear", Clouds: "Cloudy", Rain: "Rain", Snow: "Snow" }[s.week.conditions.weather]}${fixtureRow(s, s.round, gameIndex, false)}${summary}<div class="cr-actions">${actions}</div>`)}${s.round >= 6 && !done ? panel("Playoff Fixtures", scores(s, s.round)) : ""}${s.round >= 5 ? panel("Championship Bracket", championshipBracket(s)) : ""}${panel(s.round >= 6 ? "Final league table" : "League table", standings(s))}
          </div><aside>${training}${done ? panel("Around the league", scores(s, s.round)) : panel("Matchday Poll", poll)}</aside></div>`;
          content += dashboard;
          content += btn("delete", "Delete career");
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
        } else if (tab === "Squad") {
          content += panel(
            "Squad",
            `<table class="cr-squad-table"><thead><tr><th scope="col">Player</th><th scope="col">Position</th><th scope="col">Appearances</th><th scope="col">Goals</th></tr></thead><tbody>${roster.map((n) => `<tr><td class="cr-squad-player">${face(n)}<b>${n}</b></td><td class="cr-squad-position">${bios[n]?.[1] ?? ""}</td><td class="cr-squad-count">${s.stats[n]?.apps ?? 0}</td><td class="cr-squad-count">${s.stats[n]?.goals ?? 0}</td></tr>`).join("")}</tbody></table>`,
          );
        } else if (tab === "History") {
          content += panel(
            "Season history",
            s.history
              .map(
                (h) =>
                  `<details><summary>${seasonName(h.season)} · ${division(h.division)} · ${h.place === 1 ? "🏆 Champions" : "Place " + h.place}</summary><p>${h.points} league points</p>${h.reports.map((r, i) => `<p>Week ${i + 1} · TBFC ${r.score.join(" – ")} ${careerClubs(h)[opponent({ ...s, round: i, schedule: h.schedule })].name}</p>`).join("")}</details>`,
              )
              .join("") || "Your first season is underway.",
          );
        }
      }
      const heading = screen === "slots" ? "" : `<div class="cr-heading"><img src="${burners.crest}" alt=""><div><small>CAREER MODE</small><h1 class="${screen === "hub" ? "cr-season-title" : ""}">${screen === "hub" && state ? seasonName(state.season) + " · " + division(state.division) : "Clubhouse"}</h1></div></div>`;
      shell.innerHTML = `${navigation ? `<header class="cr-hub-header">${heading}${navigation}</header><div class="cr-hub-content${tab === "Team Chat" ? " cr-chat-content" : ""}">${content}</div>` : heading + content}<div class="cr-help menu-legend controller-legend"><span>${hint("Arrows", "LS")} ${screen === "hub" ? "Cursor" : "Move"}</span><span>${hint("Enter", "A")} ${screen === "hub" ? "Click" : "Select"}</span><button data-action="menu-back">${hint("Esc", "B")} Back</button></div>`;
      const target = shell.querySelector<HTMLElement>(
        focus
          ? `[data-action="${focus}"]`
          : screen === "hub"
            ? '[aria-current="page"]'
            : "button,select",
      );
      root.classList.toggle("cr-hub-open", Boolean(navigation));
      root.classList.toggle("cr-slots-open", screen === "slots");
      scrollArea().scrollTop = previousScroll;
      target?.focus({ preventScroll: true });
      if (screen === "hub" && !cursor) cursor = menuCursor(root);
      if (screen !== "hub" && cursor) {
        cursor.destroy();
        cursor = undefined;
      }
      if (screen === "hub" && state) showRecap(state);
    }
    function showRecap(s: Career) {
      const report = s.reports[s.round];
      if (!report?.recapPending) return;
      const dialog = document.createElement("dialog");
      dialog.className = "cr-recap";
      dialog.setAttribute("aria-labelledby", "cr-recap-title");
      const personal = report.performance;
      const goals = report.goals.filter(
        (g) => !g.club && g.player === s.player,
      ).length;
      const stats = [
        ["Goals", goals],
        ["Assists", personal?.assists ?? "—"],
        ["Completed Passes", personal?.passes ?? "—"],
      ];
      const game = s.schedule[s.round].find((g) => g.a === 0 || g.b === 0)!;
      const teams = careerClubs(s);
      const credits = availableUpgrades(s);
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
        <div class="cr-recap-xp"><b>+${report.xpEarned} XP</b><span>Level ${1 + Math.floor(s.xp / 100)} · ${s.xp} total XP</span><progress max="100" value="${s.xp % 100}" aria-label="Level progress"></progress>
        <strong>${credits ? credits + (credits === 1 ? " upgrade available" : " upgrades available") : 100 - (s.xp % 100) + " XP to next level"}</strong></div>
        <div class="menu-legend controller-legend">${btn("dismiss-recap", hint("Enter", "A") + (s.round === 7 ? " Season Wrap-Up" : " Continue to My Career"))}</div></article>`;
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
        if (s.round === 7) {
          showSeasonWrap(s);
          return;
        }
        shell
          .querySelector<HTMLElement>('[aria-current="page"]')
          ?.focus({ preventScroll: true });
      };
      dialog.showModal();
      dialog.querySelector("button")!.focus();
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
    function advance() {
      if (!c || c.day >= 5) return;
      c.day++;
      if (c.day === 5) {
        clearTimeout(timer);
        timer = 0;
      }
      save();
      draw(c.day === 5 ? "lineup" : timer ? "stop" : "advance");
      const current = shell.querySelector<HTMLElement>(
        ".cr-week [aria-current=date]",
      );
      if (current && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
        const rollover = current === current.parentElement?.firstElementChild;
        if (rollover)
          current.parentElement?.animate([{ opacity: 0.4 }, { opacity: 1 }], {
            duration: 260,
          });
        if (!rollover)
          current.parentElement?.animate(
            [
              { transform: "translateX(-100%)" },
              { transform: "translateX(0)" },
            ],
            { duration: 260, easing: "ease-out", pseudoElement: "::before" },
          );
      }
    }
    function tick() {
      try {
        advance();
        if (timer) timer = window.setTimeout(tick, 320);
      } catch (e) {
        error(e);
      }
    }
    async function action(a: string) {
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
      if (a === "stop") {
        clearTimeout(timer);
        timer = 0;
        draw("fast");
        return;
      }
      clearTimeout(timer);
      timer = 0;
      if (a === "delete" && c) {
        const dialog = document.createElement("dialog");
        dialog.className = "cr-keypad cr-delete-dialog";
        dialog.innerHTML = `<h2>Delete career?</h2><p>${c.player} · ${seasonName(c.season)} · ${division(c.division)} · Slot ${slot + 1}</p><p>This permanently deletes this career and its season history.</p><div class="menu-legend controller-legend">${btn("cancel-delete", hint("Esc", "B") + " Cancel")}${btn("confirm-delete", hint("Enter", "A") + " Delete")}</div>`;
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
        chosen = undefined;
        c = null;
        screen = "slots";
        draw("slot" + slot);
        return;
      }
      if (a === "slots") {
        chosen = undefined;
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
        for (const option of shell.querySelectorAll<HTMLButtonElement>(
          `[data-field="${b.dataset.field}"]`,
        )) {
          option.setAttribute("aria-pressed", String(option === b));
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
          value("sim") === "Allowed",
        );
        c.speed = Number(value("speed")) as Career["speed"];
        save();
        screen = "hub";
        draw();
        return;
      }
      if (!c) return;
      if (a.startsWith("train-")) {
        chosen = ratingLabels[Number(a.slice(6))];
        draw("upgrade");
        return;
      }
      if (a === "upgrade" && chosen) {
        const i = ratingLabels.indexOf(chosen),
          base = playerRatings[bios[c.player][0]]![i];
        const before = careerRating(c, c.player, chosen, base);
        if (!spendUpgrade(c, chosen, base)) return;
        save();
        audio.goalFire();
        chosen = undefined;
        draw("tab0");
        const stat = shell.querySelector<HTMLElement>(
          `[data-action="train-${i}"]`,
        );
        if (stat && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
          stat.classList.add("cr-stat-flare");
          const bar = stat.querySelector<HTMLElement>(".cr-track i")!;
          bar.animate(
            [
              { transform: `scaleX(${before / 100})` },
              { transform: bar.style.transform },
            ],
            { duration: 700, easing: "ease-out" },
          );
        }
        return;
      }
      if (a.startsWith("tab")) {
        chosen = undefined;
        tab = tabs[Number(a.slice(3))];
        draw(a);
        const area = scrollArea();
        area.scrollTop = tab === "Team Chat" ? area.scrollHeight : 0;
        return;
      }
      if (a === "advance") {
        advance();
        return;
      }
      if (a === "fast") {
        timer = window.setTimeout(tick, 200);
        draw("stop");
        return;
      }
      if (a === "next" || a === "promote") {
        nextWeek(c, roster, burnerEligibility, a === "promote");
        save();
        scrollArea().scrollTop = 0;
        draw();
        return;
      }
      if (a === "lineup" || a === "simline") {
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
          draw(a);
          return;
        }
        c.week.sheet = lineup;
        if (a === "lineup") {
          save();
          leave({ career: c, slot, lineup, fixture });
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
              ? gains[5] / 40
              : gains.slice(0, 5).reduce((a, b) => a + b, 0) / 80;
        const report = simulateMatch(
          c,
          careerRatings(c),
          lineupChemistry(burners.name, lineup.shape, lineup.starters, c.bonds)
            .score,
          fixture.away.outfield,
          development,
        );
        finishRound(c, report, careerRatings(c));
        save();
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
      hero.style.backgroundImage = `url('${portraits[name]}')`;
      const panel = hero.closest(".cr-panel")!;
      const [number, position] = bios[name];
      panel.querySelector("h3")!.textContent = name;
      panel.querySelector("small")!.textContent = `#${number} · ${position}`;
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
      if (dialog) dialog.close();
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
      if (dirs[e.key]) {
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
      [0, 1, 4, 5].map((i) => !!menuPad()?.buttons[i]?.pressed);
    let previous = buttons(),
      dir = "",
      repeatAt = 0;
    function pad(now: number) {
      if (!root.isConnected) return;
      const p = menuPad(),
        d = p ? menuDirection(p) : "",
        pressed = buttons();
      const freeCursor =
        screen === "hub" && !root.hidden && !shell.querySelector("dialog[open]");
      cursor?.update(freeCursor ? p : undefined, now);
      if (!root.hidden && p) {
        if (!freeCursor && d && (dir !== d || now >= repeatAt)) {
          move(d);
          repeatAt = now + (dir === d ? 150 : 380);
        }
        if (pressed[0] && !previous[0]) {
          const confirm = shell.querySelector<HTMLButtonElement>(
            'dialog[open] [data-action="confirm-delete"]',
          );
          if (freeCursor) cursor?.click();
          else (confirm ?? (document.activeElement as HTMLElement))?.click();
        }
        if (pressed[1] && !previous[1]) back();
        if (pressed[2] && !previous[2]) changeTab(-1);
        if (pressed[3] && !previous[3]) changeTab(1);
        const scroll = p.axes[3] ?? 0;
        if (Math.abs(scroll) > 0.22) scrollArea().scrollBy(0, scroll * 12);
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
