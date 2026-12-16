/** Only recorded facts belong in event-level praise. No inferred shot quality or match narrative. */
export const highlightBank = {
  hatTrick: [
    "Three goals on the scoresheet: a hat trick to take home.",
    "You found the net {goals} times, bringing home a hat trick.",
  ],
  manyGoals: [
    "You scored {goals} goals in a remarkable shift in front of goal.",
  ],
  brace: [
    "Two goals gave you a brace to remember.",
    "You found the net twice, putting a brace on the scoresheet.",
  ],
  goal: ["You found the net at {minute}′."],
  assist: [
    "You supplied the assist for {name}’s goal at {minute}′.",
    "Your pass set up {name} to score at {minute}′.",
  ],
  assists: ["You set up {assists} goals for your teammates."],
  tackles: [
    "With {tackles} tackles won, you made opponents work for their possession.",
    "You won the ball in {tackles} tackles—a busy shift in the challenge.",
  ],
  chances: [
    "You created {chances} chances for your teammates.",
    "Your passing produced {chances} chances to score.",
  ],
  perfect: [
    "You nailed {perfect} perfect passes, giving your distribution a precise touch.",
  ],
  passing: [
    "Your passes connected {accuracy}% of the time, keeping the ball moving.",
  ],
} as const;
type HighlightEvent = { kind: string; minute: number; related?: string };
type Stats = Record<string, number | null>;
export function comparisonHighlights(
  current: Stats,
  previous: Stats,
): string[] {
  const minutes = current.Minutes,
    priorMinutes = previous.Minutes;
  // A long appearance against a short cameo makes raw match totals a poor comparison.
  if (
    !minutes ||
    !priorMinutes ||
    minutes < 20 ||
    priorMinutes < 20 ||
    minutes / priorMinutes < 0.8 ||
    minutes / priorMinutes > 1.25
  )
    return [];
  const lines: string[] = [];
  for (const [stat, phrase, verb, minimum] of [
    ["Tackles", "tackles", "won", 4],
    ["Chances Created", "chances", "created", 2],
    ["Perfect passes", "perfect passes", "completed", 2],
  ] as const) {
    const now = current[stat],
      before = previous[stat];
    if (
      now != null &&
      before != null &&
      before >= 1 &&
      now >= minimum &&
      now >= before * 2
    )
      lines.push(
        now === before * 2
          ? `You ${verb} twice as many ${phrase} as last match.`
          : `You ${verb} more than twice as many ${phrase} as last match.`,
      );
  }
  const passNow = current["Passing accuracy"],
    passBefore = previous["Passing accuracy"];
  if (
    passNow != null &&
    passBefore != null &&
    (current["Passes attempted"] ?? 0) >= 8 &&
    (previous["Passes attempted"] ?? 0) >= 8 &&
    passNow - passBefore >= 15
  )
    lines.push(
      `Your passing accuracy climbed from ${passBefore}% last match to ${passNow}% this time.`,
    );
  const shots = current.Shots,
    priorShots = previous.Shots;
  const target = current["Shots on target"],
    priorTarget = previous["Shots on target"];
  if (
    shots != null &&
    priorShots != null &&
    target != null &&
    priorTarget != null &&
    shots >= 4 &&
    priorShots >= 4
  ) {
    const now = Math.round((target / shots) * 100),
      before = Math.round((priorTarget / priorShots) * 100);
    if (now - before >= 20)
      lines.push(
        `Your shots found the target ${now}% of the time, up from ${before}% last match.`,
      );
  }
  return lines.slice(0, 2);
}
export function matchHighlights(
  seed: string,
  stats: Stats,
  events: HighlightEvent[],
  previousStats?: Stats,
): string[] {
  let hash = Array.from(seed).reduce(
    (n, c) => (Math.imul(n, 31) + c.charCodeAt(0)) >>> 0,
    0,
  );
  const lines: string[] = [];
  const say = (
    key: keyof typeof highlightBank,
    facts: Record<string, string | number>,
  ) => {
    const bank = highlightBank[key];
    const phrase = bank[hash % bank.length];
    hash = (Math.imul(hash, 1664525) + 1013904223) >>> 0;
    lines.push(
      phrase.replace(/\{(\w+)\}/g, (_, key) => String(facts[key] ?? "")),
    );
  };
  const goals = stats.Goals ?? 0,
    assists = stats.Assists ?? 0;
  const goal = events.find((e) => e.kind === "Goal");
  const assist = events.find((e) => e.kind === "Assist" && e.related);
  if (goals >= 4) say("manyGoals", { goals });
  else if (goals === 3) say("hatTrick", { goals });
  else if (goals === 2) say("brace", {});
  else if (goals === 1 && goal)
    say("goal", { minute: Math.floor(goal.minute) });
  else if (goals === 1) lines.push("You added a goal to the scoresheet.");
  if (assist)
    say("assist", { name: assist.related!, minute: Math.floor(assist.minute) });
  else if (assists > 1) say("assists", { assists });
  else if (assists === 1)
    lines.push("You supplied the final pass for a teammate to score.");
  if ((stats.Tackles ?? 0) >= 2) say("tackles", { tackles: stats.Tackles! });
  if (stats["Chances Created"] === 1)
    lines.push("You created a chance for a teammate to score.");
  else if ((stats["Chances Created"] ?? 0) > 1)
    say("chances", { chances: stats["Chances Created"]! });
  if (stats["Perfect passes"] === 1)
    lines.push("You nailed a perfect pass, getting the timing just right.");
  else if ((stats["Perfect passes"] ?? 0) > 1)
    say("perfect", { perfect: stats["Perfect passes"]! });
  if (
    (stats["Passes Completed"] ?? 0) >= 5 &&
    (stats["Passing accuracy"] ?? 0) >= 75
  )
    say("passing", { accuracy: stats["Passing accuracy"]! });
  if (
    (stats.Shots ?? 0) >= 4 &&
    (stats["Shots on target"] ?? 0) >= 2 &&
    stats["Shots on target"]! / stats.Shots! >= 0.5
  ) {
    const accuracy = Math.round(
      (stats["Shots on target"]! / stats.Shots!) * 100,
    );
    lines.push(`${accuracy}% of your shots were on target; keep shooting.`);
  }
  if (previousStats) {
    const comparisons = comparisonHighlights(stats, previousStats);
    lines.splice(Math.min(1, lines.length), 0, ...comparisons);
  }
  // No invented standout moments when the evidence is thin.
  return lines.slice(0, 3);
}
