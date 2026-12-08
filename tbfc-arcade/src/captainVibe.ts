import { calendarDate, type Career } from "./careerSeason.ts";
export const vibeConfig = {
  consequencesEnabled: false,
  initialScore: 11,
  thresholds: [1, 4, 7, 10, 13],
  adjustments: {
    recognition: 1,
    "personal-training": 2,
    "delegated-training": 1,
    "unfulfilled-training": -2,
    "broken-promise": -2,
    "unmet-request": -1,
    "fulfilled-playing-time": 1,
  } as Record<string, number>,
};
export const vibeStates = [
  "Taking a Break",
  "Disengaging",
  "Frustrated",
  "Settled",
  "Thriving",
] as const;
export type VibeState = {
  version?: 2;
  score: number;
  events: {
    id: string;
    kind: string;
    season: number;
    round: number;
    day: number;
    date?: string;
    before?: number;
    after?: number;
    adjustment?: number;
  }[];
};
const clamp = (n: number) =>
  Math.max(1, Math.min(15, Math.round(Number.isFinite(n) ? n : 11)));
export function initializeVibes(c: Career) {
  if (!c.captain) return;
  if (!c.captain.vibeTrackingFrom) {
    c.captain.vibeTrackingFrom = { season: c.season, round: c.round };
    for (const week of c.captain.training?.weeks ?? [])
      if (
        week.season < c.season ||
        week.round < c.round ||
        c.reports.length > c.round
      )
        week.vibeSettled = true;
  }
  const states = (c.captain.vibes ??= {});
  for (const id of Object.keys(c.captain.development ?? {})) {
    if (id === c.captain.playerId) continue;
    const old = states[id] as VibeState | number | undefined;
    if (typeof old === "number")
      states[id] = { version: 2, score: clamp((old - 1) * 3 + 2), events: [] };
    else if (!old)
      states[id] = { version: 2, score: vibeConfig.initialScore, events: [] };
    else if (old.version !== 2) {
      // Preserve tier and approximate within-tier position. Historical inert events stay inert.
      const score = Math.max(0, Math.min(100, old.score));
      old.score = clamp(
        Math.min(4, Math.floor(score / 20)) * 3 +
          1 +
          Math.min(2, Math.floor((score % 20) / 7)),
      );
      if (score === 100) old.score = 15;
      old.version = 2;
    } else old.score = clamp(old.score);
  }
  delete states[c.captain.playerId];
}
export function recordVibeEvent(
  c: Career,
  id: string,
  eventId: string,
  kind: string,
) {
  initializeVibes(c);
  const state = c.captain?.vibes?.[id];
  if (!state || state.events.some((e) => e.id === eventId)) return;
  const requested = vibeConfig.adjustments[kind] ?? 0;
  const loss = state.events
    .filter((e) => e.season === c.season && e.round === c.round)
    .reduce((n, e) => n + Math.min(0, e.adjustment ?? 0), 0);
  const adjustment = requested < 0 ? Math.min(0, requested - loss) : requested;
  const before = state.score,
    after = clamp(before + adjustment);
  state.score = after;
  state.events.push({
    id: eventId,
    kind,
    season: c.season,
    round: c.round,
    day: c.day,
    date: calendarDate(c, c.day),
    before,
    after,
    adjustment: after - before,
  });
}
export function vibeLabel(state?: VibeState) {
  return vibeStates[
    Math.floor((clamp(state?.score ?? vibeConfig.initialScore) - 1) / 3)
  ];
}
export function vibeMarkup(
  state?: VibeState,
  options: {
    expanded?: boolean;
    preview?: number;
    from?: number;
    hideCount?: boolean;
  } = {},
) {
  const score = clamp(state?.score ?? vibeConfig.initialScore),
    label = vibeLabel(state),
    i = vibeStates.indexOf(label),
    target = clamp(score + (options.preview ?? 0));
  return `<span class="cc-vibe-meter${options.expanded ? " cc-vibe-expanded" : ""}" role="img" aria-label="Vibe: ${label}, ${score} of 15${options.preview ? `, after completion ${target} of 15` : ""}"><span class="cc-vibe cc-vibe-${i}"><span class="cc-vibe-icon" style="background-position:${(4 - i) * 25}% 0" aria-hidden="true"></span><span>${label}</span></span><span class="cc-vibe-notches" aria-hidden="true">${Array.from({ length: 15 }, (_, n) => `<i class="cc-vibe-${Math.floor(n / 3)}${n < score ? " is-filled" : ""}${n >= score && n < target ? " is-preview" : ""}${options.from !== undefined && n >= Math.min(options.from, score) && n < Math.max(options.from, score) ? " is-changing" : ""}"></i>`).join("")}</span>${options.preview ? `<small>${target > score ? `+${target - score} Vibe on completion` : "Vibe at maximum"}</small>` : ""}</span>`;
}

export const vibeEventLabels: Record<string, string> = {
  recognition: "Player of the Match",
  "personal-training": "Personally led requested training.",
  "delegated-training": "Delegated requested training.",
  "unmet-request": "Weekly request left unresolved.",
  "broken-promise": "Promise left unfulfilled.",
  "unfulfilled-training": "Training promise left unresolved.",
  "fulfilled-playing-time": "Playing-time promise fulfilled.",
};
export function vibeHistoryMarkup(state?: VibeState) {
  if (!state) return "";
  const events = state.events
    .filter((e) => e.adjustment !== undefined)
    .slice(-12)
    .reverse();
  return `<section class="cc-vibe-history"><h3>Vibe History</h3>${events.length ? events.map((e) => `<p><span>${e.date ?? `Season ${e.season} · Week ${e.round + 1}`}</span><span>${vibeEventLabels[e.kind] ?? "Vibe update"}</span><strong>${(e.adjustment ?? 0) > 0 ? "+" : ""}${e.adjustment} · ${e.after}/15</strong></p>`).join("") : "<p>No Vibe adjustments recorded yet.</p>"}</section>`;
}
