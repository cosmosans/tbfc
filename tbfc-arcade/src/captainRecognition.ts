import type { Career, Report } from "./careerSeason.ts";
import { bios } from "./lineupRoles.ts";
import { initializeVibes, recordVibeEvent, vibeLabel } from "./captainVibe.ts";

export type Nominee = {
  playerId: string;
  name: string;
  category: string;
  stats: Record<string, number>;
  reason: string;
  message: string;
  weight: number;
};
export type Recognition = {
  matchId: string;
  date: string;
  season: number;
  round: number;
  opponent: string;
  captainId: string;
  nominees: Nominee[];
  selected?: string;
  status: "pending" | "awarded" | "skipped";
  award?: {
    recipientId: string;
    category: string;
    stats: Record<string, number>;
    message: string;
    before: number;
    after: number;
    adjustment: number;
    tier: string;
  };
};
// Also refresh pending nominations restored from saves made before zero stats were hidden.
function omitZeroStats(nominee: Nominee) {
  const labels: Record<string, Record<string, string>> = {
    "Attacking Masterclass": { Goals: "goal", Assists: "assist" },
    "Defensive Wall": { Tackles: "tackle", Interceptions: "interception" },
    "Creative Spark": { Assists: "assist", "Chances Created": "chance created", "Completed Passes": "completed pass" },
  };
  const categoryLabels = labels[nominee.category];
  if (categoryLabels && Object.values(nominee.stats).some(value => value === 0)) {
    const parts = Object.entries(nominee.stats)
      .filter(([, value]) => value !== 0)
      .map(([key, value]) => {
        const labelKey = Object.keys(categoryLabels).find(label => label.toLowerCase() === key.toLowerCase());
        const singular = categoryLabels[labelKey ?? key] ?? key.toLowerCase();
        const plural = singular === "chance created" ? "chances created" : singular === "completed pass" ? "completed passes" : `${singular}s`;
        return `${value} ${value === 1 ? singular : plural}`;
      });
    const summary = parts.join(" and ");
    const reason = nominee.reason.replace(/^[^.]*\.\s*/, summary ? `${summary}${nominee.category === "Attacking Masterclass" ? " tonight" : ""}. ` : "").trim();
    nominee.message = nominee.message.replace(nominee.reason, reason);
    nominee.reason = reason;
  }
  nominee.stats = Object.fromEntries(Object.entries(nominee.stats).filter(([, value]) => value !== 0));
  return nominee;
}
const phrases: Record<string, string[]> = {
  attack: [
    "Huge shout-out to {player} tonight!",
    "Can we get some love for {player}?",
  ],
  defense: [
    "Big shout-out to {player} for that defensive work tonight.",
    "The scoreboard doesn’t tell the whole story. Appreciate you, {player}!",
  ],
  milestone: [
    "A night to remember for {player}!",
    "Let’s hear it for {player}!",
  ],
  creative: [
    "Loved seeing {player} help make things happen tonight.",
    "Some love for {player} and that work on the ball!",
  ],
  effort: [
    "Appreciate the effort tonight, {player}.",
    "Glad you were out there with us, {player}!",
  ],
};
/** Created only when a new match is committed; loading old reports never creates awards. */
export function prepareRecognition(c: Career, r: Report) {
  if (!c.captain || c.careerType !== "captain") return;
  const matchId = `${c.id}:${c.season}:${c.round}`;
  const history = (c.captain.recognition ??= []);
  if (history.some((x) => x.matchId === matchId)) return;
  initializeVibes(c);
  const past = [
    ...c.history.flatMap((s) => s.reports),
    ...c.reports.filter((x) => x !== r),
  ];
  const candidates: Nominee[] = [];
  for (const name of new Set(r.played)) {
    if (!bios[name]) continue;
    const playerId = `tbfc:${bios[name][0]}`;
    if (playerId === c.captain.playerId) continue;
    const goals = r.goals.filter(
      (g) => g.club === 0 && !g.ownGoal && g.player === name,
    ).length;
    const assists = r.goals.filter(
      (g) => g.club === 0 && !g.ownGoal && g.assist === name,
    ).length;
    const e = r.squadEvidence?.[name];
    const add = (
      category: string,
      stats: Record<string, number>,
      reason: string,
      weight: number,
      bank: string,
    ) => {
      const options = phrases[bank],
        index = (c.season + c.round + bios[name][0]) % options.length;
      const loss = (r.pens ?? r.score)[0] < (r.pens ?? r.score)[1];
      const opening = loss
        ? `Tough result tonight, but I want to give ${name} some love.`
        : options[index].replace("{player}", name);
      const attribute =
        bank === "attack" || bank === "milestone"
          ? "Finishing"
          : bank === "defense"
            ? "Tackling"
            : bank === "creative"
              ? "Passing"
              : undefined;
      const trained =
        attribute &&
        c.captain?.training?.weeks.some(
          (w) =>
            w.season === c.season &&
            w.round >= c.round - 1 &&
            w.round <= c.round &&
            w.opportunities.some(
              (o) =>
                o.attribute === attribute &&
                o.participants.includes(playerId) &&
                w.sessions.some(
                  (s) =>
                    s.opportunityId === o.id &&
                    s.completed &&
                    s.result?.valid !== false,
                ),
            ),
        );
      candidates.push(omitZeroStats({
        playerId,
        name,
        category,
        stats,
        reason,
        weight,
        message: `${opening} ${reason}${trained ? " Glad we made time for that recent practice session, too." : ""} #TasteTheTurf`,
      }));
    };
    if (goals || assists)
      add(
        "Attacking Masterclass",
        { Goals: goals, Assists: assists },
        `${goals} goal${goals === 1 ? "" : "s"} and ${assists} assist${assists === 1 ? "" : "s"} tonight.`,
        goals * 4 + assists * 3,
        "attack",
      );
    if (
      goals &&
      !past.some((p) =>
        p.goals.some((g) => g.club === 0 && !g.ownGoal && g.player === name),
      )
    )
      add(
        "Personal Milestone",
        { Goals: goals },
        "First goal of this career! Here’s to many more.",
        12 + goals,
        "milestone",
      );
    else if (goals >= 3)
      add(
        "Personal Milestone",
        { Goals: goals },
        "A hat trick tonight! That deserves some love.",
        14,
        "milestone",
      );
    if (
      assists &&
      !past.some((p) =>
        p.goals.some((g) => g.club === 0 && !g.ownGoal && g.assist === name),
      )
    )
      add(
        "Personal Milestone",
        { Assists: assists },
        "First assist of this career! Love seeing that teamwork.",
        11 + assists,
        "creative",
      );
    if (
      goals &&
      r.events?.some(
        (x) => x.kind === "substitution" && x.club === 0 && x.incoming === name,
      )
    )
      add(
        "Super Sub",
        { Goals: goals },
        "Came off the bench and got on the scoresheet.",
        10 + goals,
        "attack",
      );
    if (e) {
      const defense = e.tackles + (e.interceptions ?? 0);
      if (defense > 0)
        add(
          "Defensive Wall",
          { Tackles: e.tackles, Interceptions: e.interceptions ?? 0 },
          `${e.tackles} tackles and ${e.interceptions ?? 0} interceptions. Appreciate that work winning the ball.`,
          defense * (bios[name][1] === "Defender" ? 1.5 : 1.2),
          "defense",
        );
      if (assists || e.chances > 0 || e.passesCompleted >= 10)
        add(
          "Creative Spark",
          {
            Assists: assists,
            "Chances Created": e.chances,
            "Completed Passes": e.passesCompleted,
          },
          `${e.chances} chances created and ${e.passesCompleted} completed passes. Thanks for helping us move the ball.`,
          assists * 3 + e.chances * 2 + e.passesCompleted * 0.15,
          "creative",
        );
      if (goals > 0 && e.shots >= goals && goals / e.shots >= 0.5)
        add(
          "Clinical Finisher",
          { Goals: goals, Shots: e.shots },
          `${goals} goals from ${e.shots} shots. Made those opportunities count.`,
          goals * 4 + 1,
          "attack",
        );
      if (Math.round(e.distance) > 0)
        add(
          "Tireless Effort",
          { "Meters covered": Math.round(e.distance) },
          `${Math.round(e.distance)} meters covered tonight. Appreciate the effort.`,
          e.distance / 400,
          "effort",
        );
    }
    // Appearance is the only safe fallback when a simulation has limited individual evidence.
    add(
      "Team Player",
      { Appearances: 1 },
      "Thanks for taking the field with us tonight.",
      0,
      "effort",
    );
  }
  const nominees: Nominee[] = [];
  while (nominees.length < 3) {
    const remaining = candidates.filter(
      (x) => !nominees.some((n) => n.playerId === x.playerId),
    );
    remaining.sort(
      (a, b) =>
        b.weight +
          (nominees.some((n) => n.category === b.category) ? 0 : 3) -
          (a.weight +
            (nominees.some((n) => n.category === a.category) ? 0 : 3)) ||
        a.playerId.localeCompare(b.playerId),
    );
    if (!remaining.length) break;
    nominees.push(remaining[0]);
  }
  history.push({
    matchId,
    date: r.context?.date ?? "",
    season: c.season,
    round: c.round,
    opponent: r.context?.opponent ?? "",
    captainId: c.captain.playerId,
    nominees,
    status: "pending",
  });
}
export const pendingRecognition = (c: Career) => {
  const entry = c.captain?.recognition?.find((x) => x.status === "pending");
  entry?.nominees.forEach(omitZeroStats);
  return entry;
};
export function confirmRecognition(
  c: Career,
  matchId: string,
  playerId: string,
) {
  const entry = c.captain?.recognition?.find((x) => x.matchId === matchId);
  const nominee = entry?.nominees.find((x) => x.playerId === playerId);
  if (
    !entry ||
    entry.status !== "pending" ||
    !nominee ||
    playerId === c.captain?.playerId
  )
    return false;
  omitZeroStats(nominee);
  initializeVibes(c);
  const state = c.captain!.vibes![playerId],
    before = state.score;
  recordVibeEvent(
    { ...c, season: entry.season, round: entry.round, day: 5 },
    playerId,
    `recognition:${matchId}`,
    "recognition",
  );
  entry.selected = playerId;
  entry.status = "awarded";
  entry.award = {
    recipientId: playerId,
    category: nominee.category,
    stats: { ...nominee.stats },
    message: nominee.message,
    before,
    after: state.score,
    adjustment: state.score - before,
    tier: vibeLabel(state),
  };
  c.chat.push({
    name: c.player,
    text: nominee.message,
    date: entry.date,
    season: entry.season,
    round: entry.round,
  });
  const reactors = entry.nominees.filter(
    (x) => x.playerId !== playerId && x.playerId !== entry.captainId,
  );
  if (reactors.length)
    c.chat.push({
      name: reactors[0].name,
      text: ["Well deserved! 🔥", "Love to see it!", "Let’s go, Burners!"][
        entry.round % 3
      ],
      date: entry.date,
      season: entry.season,
      round: entry.round,
    });
  if (entry.round % 3 === 0) {
    const box = (c.captain!.inbox ??= { version: 1, items: [], processed: [] });
    box.items.push({
      id: `recognition:${matchId}:thanks`,
      playerId,
      season: entry.season,
      round: entry.round,
      day: c.day,
      kind: "growth",
      read: false,
      text: [
        "Really appreciate the shout-out, Captain. Felt good to be noticed tonight.",
        "Thanks for the love tonight! Glad I could contribute.",
        "That shout-out meant a lot. Appreciate you, Captain.",
      ][entry.season % 3],
    });
  }
  return true;
}
export function skipRecognition(c: Career, matchId: string) {
  const entry = c.captain?.recognition?.find((x) => x.matchId === matchId);
  if (!entry || entry.status !== "pending") return false;
  entry.status = "skipped";
  return true;
}
export function recognitionHistory(c: Career, id: string, showHeading = true) {
  const awards =
    c.captain?.recognition?.filter((x) => x.award?.recipientId === id) ?? [];
  if (!showHeading && !awards.length) return "";
  return `<section class="cc-recognition-history">${showHeading ? `<h3>Captain's Player of the Match Awards · ${awards.length}</h3>` : ""}${awards
    .slice(-5)
    .reverse()
    .map(
      (x) =>
        `<p>${x.date} · ${x.award!.category} · Vibe +${x.award!.adjustment}</p>`,
    )
    .join("")}</section>`;
}
