import type { Career, Game, Report } from "./careerSeason.ts";
import { calendarDate, table } from "./careerSeason.ts";
import { careerClubNames } from "./careerLeague.ts";
import { bios } from "./lineupRoles.ts";
import { divisionLabel } from "./difficulty.ts";

// Arcade captaincy is a stable roster identity, independent of the selected protagonist.
export const careerCaptain = "Steven";
type Meeting = {
  season: number;
  round: number;
  for: number;
  against: number;
  result: number;
  report?: Report;
};
export type BriefContext = ReturnType<typeof briefingContext>;
export type CaptainBrief = {
  version: 1;
  fixtureId: string;
  signature: string;
  captain: string;
  date: string;
  text: string;
  selections: string[];
};
type Category =
  | "opening"
  | "opposition"
  | "stakes"
  | "personal"
  | "squad"
  | "tactics"
  | "closing";
type Profile = {
  id: string;
  category: Category;
  priority: number;
  eligible: (c: BriefContext) => boolean;
  variants: ((c: BriefContext) => string)[];
};
const result = (g: Game, home: boolean) => {
  const score = g.pens ?? g.score!;
  return Math.sign(home ? score[0] - score[1] : score[1] - score[0]);
};

/** Conservative bounds: a points tie remains uncertain because future goal difference is unknown. */
export function championshipStakes(c: Career, winTonight = false) {
  const rows = table(c),
    ours = rows.find((r) => r.club === 0)!;
  const remaining = new Map(rows.map((r) => [r.club, 0]));
  const current = c.schedule[c.round]?.find((g) => g.a === 0 || g.b === 0);
  for (const games of c.schedule.slice(c.round, 6))
    for (const g of games) {
      if (g.score || (winTonight && g === current)) continue;
      remaining.set(g.a, (remaining.get(g.a) ?? 0) + 1);
      remaining.set(g.b, (remaining.get(g.b) ?? 0) + 1);
    }
  const points = ours.pts + (winTonight ? 3 : 0),
    maximum = points + 3 * (remaining.get(0) ?? 0);
  const rivals = rows.filter((r) => r.club !== 0);
  return {
    secured:
      rivals.filter((r) => r.pts + 3 * (remaining.get(r.club) ?? 0) >= points)
        .length < 4,
    eliminated: rivals.filter((r) => r.pts > maximum).length >= 4,
  };
}
export function briefingContext(c: Career) {
  const game = c.schedule[c.round]?.find((g) => g.a === 0 || g.b === 0);
  if (!game) throw Error("No upcoming career game");
  const opponentLocal = game.a === 0 ? game.b : game.a;
  const opponentId = c.leagueClubs?.[opponentLocal] ?? opponentLocal;
  const meetings: Meeting[] = [],
    all: Meeting[] = [];
  const seen = new Set<string>();
  for (const season of [
    ...c.history,
    {
      season: c.season,
      schedule: c.schedule,
      reports: c.reports,
      leagueClubs: c.leagueClubs,
    },
  ]) {
    for (let round = 0; round < season.schedule.length; round++) {
      if (
        season.season > c.season ||
        (season.season === c.season && round >= c.round)
      )
        continue;
      const g = season.schedule[round]?.find((g) => g.a === 0 || g.b === 0),
        report = season.reports[round];
      const key = `${season.season}:${round}`;
      if (!g?.score || !report || seen.has(key)) continue;
      seen.add(key);
      const home = g.a === 0;
      const meeting = {
        season: season.season,
        round,
        for: g.score[home ? 0 : 1],
        against: g.score[home ? 1 : 0],
        result: result(g, home),
        report,
      };
      all.push(meeting);
      if (
        (season.leagueClubs?.[home ? g.b : g.a] ?? (home ? g.b : g.a)) ===
        opponentId
      )
        meetings.push(meeting);
    }
  }
  all.sort((a, b) => a.season - b.season || a.round - b.round);
  meetings.sort((a, b) => a.season - b.season || a.round - b.round);
  const votes = new Map<string, string>();
  for (const event of c.week.events)
    if (event.day <= c.day) votes.set(event.name, event.answer);
  const available = [...votes]
    .filter(([, v]) => v === "Yes" || v === "Late")
    .map(([n]) => n)
    .sort();
  const missing = [...votes]
    .filter(([, v]) => v === "No")
    .map(([n]) => n)
    .sort();
  const starters = c.week.sheet.starters.length; // Use the actual current game lineup size.
  const bench = Math.max(0, available.length - starters);
  const keeper = c.week.sheet.starters.at(-1);
  const last = all.at(-1),
    individual = last?.report?.individual;
  const personal =
    c.careerType === "player" &&
    c.player !== careerCaptain &&
    !last?.report?.simulated &&
    individual?.stars != null &&
    (individual.minutes ?? 0) >= 10
      ? individual
      : undefined;
  const streak = (list: Meeting[], value: number) => {
    let n = 0;
    for (const m of [...list].reverse()) {
      if (m.result !== value) break;
      n++;
    }
    return n;
  };
  const rows = table(c),
    rank = rows.findIndex((r) => r.club === 0) + 1;
  const prior = c.history.at(-1);
  return {
    fixtureId: `${c.id}:${c.season}:${c.round}`,
    date: calendarDate(c, 5),
    player: c.player,
    captain: careerCaptain,
    captainPresent: available.includes(careerCaptain),
    opponent: careerClubNames[opponentId] ?? "our opponents",
    opponentId,
    division: divisionLabel(c.division),
    round: c.round,
    season: c.season,
    home: game.a === 0,
    meetings,
    all,
    last,
    personal,
    wins: meetings.filter((m) => m.result > 0).length,
    losses: meetings.filter((m) => m.result < 0).length,
    goalsFor: meetings.reduce((n, m) => n + m.for, 0),
    goalsAgainst: meetings.reduce((n, m) => n + m.against, 0),
    h2hWins: streak(meetings, 1),
    h2hLosses: streak(meetings, -1),
    winStreak: streak(all, 1),
    lossStreak: streak(all, -1),
    available,
    missing,
    bench,
    starters,
    keeper: keeper && available.includes(keeper) ? keeper : undefined,
    defenders: available.filter((n) => bios[n]?.[1] === "Defender").length,
    weather: c.week.conditions.weather,
    rank,
    stakes: championshipStakes(c),
    winStakes: championshipStakes(c, true),
    final: c.round === 7 && c.schedule[7]?.[0] === game,
    semifinal: c.round === 6 && c.schedule[6].indexOf(game) < 2,
    promoted:
      c.round === 0 &&
      !!prior &&
      prior.division !== c.division &&
      prior.place === 1,
    debut: !all.some((m) => m.report?.played.includes(c.player)),
  };
}
const profiles: Profile[] = [];
function profile(
  id: string,
  category: Category,
  priority: number,
  eligible: Profile["eligible"],
  ...variants: (string | ((c: BriefContext) => string))[]
) {
  profiles.push({
    id,
    category,
    priority,
    eligible,
    variants: variants.map((v) => (typeof v === "string" ? () => v : v)),
  });
}
const always = () => true;
profile(
  "hello",
  "opening",
  1,
  always,
  "Alright, Burners!",
  "Happy Matchday, everybody!",
  "Let's get after it, team!",
  "Hope everybody survives the traffic.",
);
profile(
  "big-night",
  "opening",
  10,
  (c) => c.final || c.semifinal,
  "Big game tonight, Burners!",
  "This is a good night to be a Burner.",
);
profile(
  "first-meeting",
  "opposition",
  1,
  (c) => !c.meetings.length,
  (c) =>
    `It's our first time playing ${c.opponent}, so let's keep it simple early while we figure out what they're doing.`,
  (c) => `${c.opponent} are new to us, so let's concentrate on our own game.`,
);
profile(
  "last-loss",
  "opposition",
  6,
  (c) => c.meetings.length > 0 && c.meetings.at(-1)!.result < 0,
  (c) =>
    `We lost ${c.meetings.at(-1)!.for}–${c.meetings.at(-1)!.against} to ${c.opponent} last time. Fresh chance tonight.`,
  "Last meeting didn't go our way, but we've got a chance to give them a different game this time.",
);
profile(
  "narrow-loss",
  "opposition",
  8,
  (c) => c.meetings.at(-1)?.against === (c.meetings.at(-1)?.for ?? -99) + 1,
  "One goal separated us last time. There's a result here if we help each other out.",
  "We were close last time, so stay patient and make the chances count.",
);
profile(
  "last-win",
  "opposition",
  5,
  (c) => (c.meetings.at(-1)?.result ?? 0) > 0,
  (c) =>
    `We beat ${c.opponent} ${c.meetings.at(-1)!.for}–${c.meetings.at(-1)!.against} last time. Nothing's guaranteed, but we know we can compete.`,
  "We got a good result against these guys last time; bring that confidence with you, without getting comfortable.",
);
profile(
  "last-draw",
  "opposition",
  5,
  (c) => c.meetings.at(-1)?.result === 0,
  "We tied last time. Every chance could matter tonight.",
  "Nothing separated us last meeting. Let's keep our heads and take our opportunities.",
);
profile(
  "bogey",
  "opposition",
  12,
  (c) => c.h2hLosses >= 3,
  (c) =>
    `They've beaten us ${c.h2hLosses} times in a row. Let's make them work for everything tonight.`,
  "These guys have had our number lately. Stay organized and help each other out.",
);
profile(
  "winning-rivalry",
  "opposition",
  11,
  (c) => c.h2hWins >= 3,
  (c) =>
    `We've won our last ${c.h2hWins} against them. Keep doing the simple things well.`,
  "We've had the better of this matchup lately, but they still deserve our full attention.",
);
profile(
  "unbeaten-rivalry",
  "opposition",
  9,
  (c) => c.meetings.length >= 3 && !c.losses,
  "They haven't beaten us yet. Let's keep earning that record.",
  (c) =>
    `Unbeaten in ${c.meetings.length} meetings with ${c.opponent}. Keep the focus tonight.`,
);
profile(
  "high-scoring",
  "opposition",
  7,
  (c) =>
    c.meetings.length >= 3 &&
    (c.goalsFor + c.goalsAgainst) / c.meetings.length >= 6,
  "Our games against these guys get a little ridiculous. Let's try some defense this time.",
  (c) =>
    `${c.goalsFor + c.goalsAgainst} goals across ${c.meetings.length} meetings. Everybody help out when we lose the ball.`,
);
profile(
  "familiar",
  "opposition",
  2,
  (c) => c.meetings.length >= 3,
  (c) =>
    `We've played ${c.opponent} ${c.meetings.length} times now. Another chapter tonight.`,
  "Familiar opponents tonight. Keep talking and trust each other.",
);
profile(
  "final",
  "stakes",
  100,
  (c) => c.final,
  "Win this one and we're champions. Enjoy the opportunity and leave everything out there.",
  "With the championship on the line, let's trust each other and take it one play at a time.",
);
profile(
  "semi",
  "stakes",
  90,
  (c) => c.semifinal,
  "A win puts us in the championship final, so stay composed and keep playing our game.",
  "Championship semifinal tonight. No need to do it all yourself—trust your teammates.",
);
profile(
  "placement",
  "stakes",
  85,
  (c) => c.round >= 6 && !c.final && !c.semifinal,
  "We've still got places to play for, so let's finish with a game we're proud of.",
  "Placement game tonight. Still soccer with our friends, still worth giving it our best.",
);
profile(
  "secured",
  "stakes",
  80,
  (c) => c.round < 6 && c.stakes.secured,
  "Our championship playoff spot is secured, so let's keep the momentum going.",
  "We're in the top-four bracket, but let's keep our standards up through the end of the regular season.",
);
profile(
  "eliminated",
  "stakes",
  80,
  (c) => c.round < 6 && c.stakes.eliminated,
  "The championship bracket is out of reach, but we still have placement games ahead. Let's enjoy our soccer.",
  "We can't reach the top four now, but there's still plenty of reason to finish strong together.",
);
profile(
  "clinch",
  "stakes",
  75,
  (c) => c.round < 6 && !c.stakes.secured && c.winStakes.secured,
  "A win tonight guarantees a top-four playoff spot, so let's take care of business.",
  "Win this one and we're in the championship bracket. Big opportunity tonight.",
);
profile(
  "promotion",
  "stakes",
  60,
  (c) => c.promoted,
  (c) =>
    `First game in ${c.division}. We earned our place here. No reason to be intimidated.`,
  "New division, same Burners. Let's show we belong.",
);
profile(
  "new-season",
  "stakes",
  30,
  (c) => c.round === 0,
  "Fresh season, clean slate, same questionable knees.",
  "It's a new season with new opportunities, and I'd love for us to make a good start.",
);
profile(
  "last-regular",
  "stakes",
  25,
  (c) => c.round === 5,
  "Last regular-season game. Let's make it a good one.",
  "One more game before the brackets. Finish this part of the season strong.",
);
profile(
  "winning-form",
  "stakes",
  20,
  (c) => c.round < 6 && c.winStreak >= 3,
  (c) => `${c.winStreak} wins in a row. Keep that momentum going.`,
  "We've put some wins together, but we've still got to earn the next one.",
);
profile(
  "losing-form",
  "stakes",
  20,
  (c) => c.round < 6 && c.lossStreak >= 3,
  "Results have been rough lately, so let's reset, support each other, and enjoy the game.",
  "New game tonight. Let's get back to doing the basics together.",
);
profile(
  "leading",
  "stakes",
  15,
  (c) => c.round > 0 && c.round < 6 && c.rank === 1,
  "We're leading the standings, so let's keep giving everyone something to chase.",
  "Good view from first place. Keep working for it.",
);
profile(
  "routine",
  "stakes",
  1,
  (c) => c.round > 0 && c.round < 6,
  "One game at a time. There's work to do and a good night of soccer ahead.",
  "Let's keep putting points together and see where it takes us.",
);
profile(
  "debut",
  "personal",
  10,
  (c) => c.debut && c.player !== c.captain,
  (c) =>
    `First career game, ${c.player}! Get a few touches early and have some fun.`,
  (c) =>
    `${c.player}, enjoy your debut and remember that nobody needs you to do everything yourself.`,
);
profile(
  "hat-trick",
  "personal",
  30,
  (c) => (c.personal?.stats.Goals ?? 0) >= 3,
  (c) =>
    `${c.player}, ${c.personal!.stats.Goals} goals last game! Bring some of that confidence tonight.`,
  (c) => `Heck of a scoring game, ${c.player}. Keep finding those openings.`,
);
profile(
  "potm",
  "personal",
  25,
  (c) => (c.personal?.stars ?? 0) >= 4.5,
  (c) =>
    `${c.player}, Player of the Match last time! Keep that confidence going.`,
  (c) => `You set a high standard last game, ${c.player}. Keep building on it.`,
);
profile(
  "poor-game",
  "personal",
  24,
  (c) => !!c.personal && (c.personal.stars ?? 5) <= 2,
  (c) =>
    `${c.player}, we all have nights like that last game. Get a few simple touches early and give yourself a fresh start.`,
  (c) => `Clean slate, ${c.player}. Trust yourself and enjoy this one.`,
);
profile(
  "defending",
  "personal",
  20,
  (c) => (c.personal?.stats.Tackles ?? 0) >= 3,
  (c) =>
    `${c.player}, great work winning the ball last time. Keep helping us at the back.`,
  (c) =>
    `Good defensive effort last game, ${c.player}. More of that teamwork tonight.`,
);
profile(
  "creative",
  "personal",
  19,
  (c) =>
    (c.personal?.stats.Assists ?? 0) >= 2 ||
    (c.personal?.stats["Chances Created"] ?? 0) >= 3,
  (c) =>
    `${c.player}, keep those chances coming. We'll try to finish them for you.`,
  (c) =>
    `Loved the chances you created last time, ${c.player}. Keep looking for each other.`,
);
profile(
  "brace",
  "personal",
  18,
  (c) => c.personal?.stats.Goals === 2,
  (c) => `Two goals last game, ${c.player}. Keep getting into those positions.`,
  (c) => `Great brace, ${c.player}. Bring that energy tonight.`,
);
profile(
  "growth",
  "personal",
  12,
  (c) =>
    Object.values(c.personal?.changes ?? {}).some(
      (v) => v && v.after > v.before,
    ),
  (c) => `Your work is paying off, ${c.player}. Keep building those habits.`,
  (c) => `Good to see your game developing, ${c.player}. Stay with it.`,
);
profile(
  "short-bench",
  "squad",
  30,
  (c) => c.bench > 0 && c.bench <= 2,
  (c) =>
    `With only ${c.bench === 1 ? "one sub" : `${c.bench} subs`} available tonight, we'll need to pick our moments to sprint.`,
  "We're short on subs, so keep the ball moving and save those legs.",
);
profile(
  "no-bench",
  "squad",
  40,
  (c) => c.bench === 0,
  "With no subs available tonight, let's pace ourselves and help each other out.",
  "No bench tonight. Remember we're not nineteen anymore.",
);
profile(
  "deep-bench",
  "squad",
  5,
  (c) => c.bench >= 3,
  "We've got subs available, so use them to keep our legs fresh and keep supporting each other.",
  "We've got a decent bench tonight, which should help us share the work and keep the energy up.",
);
profile(
  "missing-defenders",
  "tactics",
  25,
  (c) => c.defenders < 2,
  "We're light on defenders, so we'll all need to help when we lose the ball.",
  "With not many defenders available, let's stay connected and give each other cover.",
);
profile(
  "keeper",
  "tactics",
  12,
  (c) => !!c.keeper,
  (c) =>
    `If ${c.keeper} stays in goal, give them passing options and some help on defense.`,
  (c) =>
    `Looks like ${c.keeper} might be in goal, so let's make that job easier with some support tonight.`,
);
profile(
  "rain",
  "tactics",
  20,
  (c) => c.weather === "Rain",
  "And with a wet field tonight, keep the passes sensible and watch your footing.",
  "With the rain tonight, we'll also need a little extra care with that first touch.",
);
profile(
  "snow",
  "tactics",
  20,
  (c) => c.weather === "Snow",
  "With snow tonight, make sure you're warmed up and keep the early passes simple.",
  "It's a cold one tonight, too, so warm up properly and look out for each other.",
);
profile(
  "conceded",
  "tactics",
  18,
  (c) => (c.last?.against ?? 0) >= 5,
  "Let's defend as a team tonight. Don't leave everything to the keeper.",
  "Give each other more support at the back. We can make this easier on ourselves.",
);
profile(
  "simple",
  "tactics",
  1,
  always,
  "Keep talking, offer passing options, and help each other out.",
  "Move the ball, trust your teammates, and pick your moments.",
);
profile(
  "sign-off",
  "closing",
  1,
  always,
  "Let's go, Burners!",
  "Remember to stretch. Seriously.",
  "Have some fun out there. #TasteTheTurf",
  "Trust each other and enjoy it.",
);
const hash = (s: string) => {
  let n = 2166136261;
  for (const ch of s) n = Math.imul(n ^ ch.charCodeAt(0), 16777619);
  return n >>> 0;
};
export function previewCaptainBrief(c: Career, recent: string[] = []) {
  const context = briefingContext(c),
    selected: { profile: string; variant: number; text: string }[] = [];
  const diagnostics = profiles.map((p) => ({
    id: p.id,
    category: p.category,
    priority: p.priority,
    eligible: p.eligible(context),
    reason: p.eligible(context)
      ? "Eligible; category priority determines selection"
      : "Required context or sample threshold not met",
  }));
  for (const category of [
    "opening",
    "opposition",
    "stakes",
    "personal",
    "squad",
    "tactics",
    "closing",
  ] as Category[]) {
    const eligible = profiles
      .filter((p) => p.category === category && p.eligible(context))
      .sort(
        (a, b) =>
          b.priority - a.priority ||
          hash(context.fixtureId + a.id) - hash(context.fixtureId + b.id),
      );
    const p = eligible[0];
    if (!p) continue;
    const choices = p.variants
      .map((_, i) => i)
      .filter((i) => !recent.includes(`${p.id}:${i}`));
    const pool = choices.length ? choices : p.variants.map((_, i) => i);
    const variant = pool[hash(context.fixtureId + p.id) % pool.length];
    selected.push({
      profile: p.id,
      variant,
      text: p.variants[variant](context),
    });
  }
  // Keep ordinary games concise; decisive games can carry a little more context.
  let text = selected.map((s) => s.text).join(" ");
  const limit =
    context.final ||
    context.semifinal ||
    (!context.stakes.secured && context.winStakes.secured)
      ? 120
      : 90;
  for (const category of ["tactics", "squad", "personal"] as Category[]) {
    if (text.split(/\s+/).length <= limit) break;
    const i = selected.findIndex(
      (s) => profiles.find((p) => p.id === s.profile)?.category === category,
    );
    if (i >= 0) selected.splice(i, 1);
    text = selected.map((s) => s.text).join(" ");
  }
  return {
    context,
    diagnostics,
    selected,
    text,
    profileCount: profiles.length,
    variantCount: profiles.reduce((n, p) => n + p.variants.length, 0),
  };
}
/** Persist only the current brief and a bounded repetition ledger; never advance the gameplay RNG. */
export function ensureCaptainBrief(c: Career): boolean {
  if (
    c.careerType !== "player" ||
    c.day !== 5 ||
    c.reports[c.round] ||
    c.chatClearedForMatch
  )
    return false;
  // Refresh saved wording once when the authored message style changes.
  const context = briefingContext(c),
    signature = String(hash("flow-v2:" + JSON.stringify(context)));
  if (
    c.captainBrief?.fixtureId === context.fixtureId &&
    c.captainBrief.signature === signature
  )
    return false;
  const same = c.captainBrief?.fixtureId === context.fixtureId;
  if (c.captainBrief && !same)
    c.briefRecent = [
      ...(c.briefRecent ?? []),
      ...c.captainBrief.selections,
    ].slice(-28);
  const preview = previewCaptainBrief(c, c.briefRecent);
  c.captainBrief = {
    version: 1,
    fixtureId: context.fixtureId,
    signature,
    captain: careerCaptain,
    date: context.date,
    text: preview.text,
    selections: preview.selected.map((s) => `${s.profile}:${s.variant}`),
  };
  return true;
}
