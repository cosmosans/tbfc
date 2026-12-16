import { drillCatalog, drillId, type DrillId } from "./captainDrills.ts";
import type { Career } from "./careerSeason.ts";
import {
  awardDevelopment,
  developmentConfig,
  type Attribute,
} from "./careerDevelopment.ts";
import { initializeSquadDevelopment } from "./squadDevelopment.ts";
import { initializeVibes, recordVibeEvent } from "./captainVibe.ts";
import { bios } from "./lineupRoles.ts";

export const trainingConfig = {
  environment: "eastside",
  capacity: 3,
  opportunities: 5,
  rewards: {
    Completed: 1,
    "Good Session": 1,
    "Excellent Session": 2,
    Failed: 0,
  },
  attempts: 8,
} as const;
export type TrainingTier = keyof typeof trainingConfig.rewards;
export type TrainingMode = "lead" | "delegate";
export type TrainingMetrics = {
  attempts: number;
  deliveries: number;
  shots: number;
  goals: number;
  onTarget: number;
  successes?: number;
  seconds?: number;
  actions?: Record<string, Partial<Record<Attribute, number>>>;
  partnerships?: Record<string, number>;
};
export type TrainingResult = {
  completionOrder?: number;
  tuning?: {
    training: typeof trainingConfig;
    development: typeof developmentConfig;
  };
  valid?: boolean;
  tier: TrainingTier;
  metrics: TrainingMetrics;
  simulated: boolean;
  season: number;
  round: number;
  day: number;
  captainId: string;
  xp: number;
  changes: Record<string, NonNullable<ReturnType<typeof awardDevelopment>>>;
};
export type TrainingCommitment = {
  kind: "personal" | "arrange";
  status:
    | "pending"
    | "scheduled"
    | "fulfilled"
    | "renegotiated"
    | "unfulfilled";
  history: { day: number; status: string }[];
};
export type PracticeOpportunity = {
  id: string;
  playerId: string;
  name: string;
  participants: string[];
  attribute: Attribute;
  drillId?: DrillId;
  drill: string;
  chapter: number;
  event: string;
  source:
    | "Player Request"
    | "Performance Insight"
    | "Growth Opportunity"
    | "Partnership Opportunity"
    | "Collective Opportunity";
  reason: string;
  evidence: string[];
  requestId?: string;
  commitment?: TrainingCommitment;
  deferred?: boolean;
  expired?: boolean;
};
export type PracticeSession = {
  opportunityId: string;
  mode: TrainingMode;
  day: number;
  status: "scheduled" | "inProgress" | "completed" | "missed" | "canceled";
  completed?: boolean;
  earned?: number;
  result?: TrainingResult;
  metrics?: TrainingMetrics;
  attemptOpen?: boolean;
  attemptDelivered?: boolean;
  attemptShot?: boolean;
  log: { day: number; event: string }[];
};
export type TrainingWeek = {
  recapSessionIds?: string[];
  recap?: import("./trainingRecap.ts").TrainingRecap;
  vibeSettled?: boolean;
  key: string;
  season: number;
  round: number;
  opportunities: PracticeOpportunity[];
  sessions: PracticeSession[];
  started: boolean;
};
export type TrainingState = {
  version: 2;
  promiseTrackingFromSeason?: number;
  weeks: TrainingWeek[];
};
export const trainingKey = (c: Career) => `${c.season}:${c.round}`;
export const currentTraining = (c: Career) =>
  c.captain?.training?.weeks.find((w) => w.key === trainingKey(c));
export const emptyTrainingMetrics = (): TrainingMetrics => ({
  attempts: 0,
  deliveries: 0,
  shots: 0,
  goals: 0,
  onTarget: 0,
});
const active = (s: PracticeSession) =>
  s.status === "scheduled" ||
  s.status === "inProgress" ||
  s.status === "completed";
export const allocatedSessions = (w: TrainingWeek) =>
  w.sessions.filter(active).length;
export const dueTraining = (c: Career) =>
  currentTraining(c)?.sessions.filter(
    (s) => s.status === "scheduled" || s.status === "inProgress",
  ) ?? [];
export const trainingEligible = (c: Career, id: string) =>
  Boolean(
    c.captain?.development?.[id] &&
    bios[c.captain.development[id].name]?.[1] !== "Goalkeeper" &&
    id !== c.captain.playerId,
  );
const isOpen = (c: Career) => c.day < 5 && c.reports.length === c.round;
const hash = (s: string) =>
  [...s].reduce((n, x) => (Math.imul(n, 31) + x.charCodeAt(0)) >>> 0, 17);
const drills: Record<
  Attribute,
  { name: string; chapter: number; event: string }
> = {
  Finishing: { name: "Finishing Clinic", chapter: 8, event: "shot" },
  Passing: { name: "Passing Gates", chapter: 2, event: "passCompleted" },
  Tackling: { name: "Defensive Duels", chapter: 5, event: "playerTackleWon" },
  Dribbling: { name: "Dribbling Circuit", chapter: 1, event: "dribble" },
  Pace: { name: "Sprint Challenge", chapter: 3, event: "sprint" },
  Stamina: { name: "Shuttle Challenge", chapter: 3, event: "sprint" },
};
export function syncTraining(c: Career) {
  if (!c.captain) return false;
  const before = JSON.stringify([c.captain.training, c.captain.vibes]);
  initializeSquadDevelopment(c);
  initializeVibes(c);
  const state = (c.captain.training ??= { version: 2, weeks: [] });
  state.promiseTrackingFromSeason ??=
    c.revision === 0 && state.weeks.length === 0 ? c.season : c.season + 1;
  // Migrate the unpublished prototype without discarding any earned growth.
  if ((state as { version: number }).version !== 2) {
    state.version = 2;
    for (const w of state.weeks) {
      [w.season, w.round] = w.key.split(":").map(Number);
      for (const o of w.opportunities) {
        o.participants ??= [o.playerId];
        o.drill ??= drills[o.attribute].name;
        o.source ??= "Growth Opportunity";
        o.evidence ??= [];
      }
      for (const s of w.sessions) {
        s.day ??= c.day;
        s.status ??= s.completed ? "completed" : "scheduled";
        s.log ??= [];
      }
    }
  }
  for (const old of state.weeks.filter((w) => w.key !== trainingKey(c)))
    expireTrainingWeek(c, old);
  if (!currentTraining(c) && c.reports.length === c.round) {
    const players = Object.entries(c.captain.development!).filter(([id]) =>
      trainingEligible(c, id),
    );
    const opportunities: PracticeOpportunity[] = [];
    const used = new Set<string>();
    const previous = state.weeks
      .flatMap((w) => w.opportunities)
      .filter(
        (o) =>
          o.requestId &&
          !o.expired &&
          !state.weeks.some((w) =>
            w.sessions.some((s) => s.opportunityId === o.id && s.completed),
          ),
      );
    for (const old of previous.slice(-2)) {
      if (!trainingEligible(c, old.playerId) || used.has(old.playerId))
        continue;
      const next = {
        ...old,
        id: `practice:${trainingKey(c)}:${opportunities.length}`,
        commitment: undefined,
        deferred: false,
      };
      opportunities.push(next);
      used.add(next.playerId);
      old.expired = true;
      const msg = c.captain.inbox?.items.find((i) => i.id === old.requestId);
      if (msg) msg.trainingOpportunityId = next.id;
    }
    for (let i = opportunities.length; i < 5; i++) {
      const rotation: Attribute[] = [
        "Finishing",
        "Passing",
        "Tackling",
        "Dribbling",
        "Pace",
        "Stamina",
      ];
      const attr: Attribute = rotation[(c.round * 3 + i) % rotation.length];
      const candidates = players.filter(([id]) => !used.has(id));
      candidates.sort((a, b) => {
        const weight = ([id, p]: typeof a) => {
          const attention = state.weeks
            .flatMap((w) => w.sessions)
            .filter((s) => s.result?.changes[id]).length;
          const position = bios[p.name]?.[1];
          const roleBonus =
            (position === "Defender" && attr === "Tackling") ||
            (position === "Attacker" && attr === "Finishing")
              ? 3
              : 0;
          return (
            (8 - p.development.progress[attr]) * 2 +
            attention * 5 -
            roleBonus +
            p.attributes[attr] * 0.05 +
            (hash(`${id}:${c.season}:${c.round}`) % 11) * 0.1
          );
        };
        return weight(a) - weight(b);
      });
      if (!candidates.length) break;
      const [playerId, p] = candidates[0];
      used.add(playerId);
      const drill = drills[attr];
      let source: PracticeOpportunity["source"] =
        i === 0
          ? "Player Request"
          : i === 4
            ? "Collective Opportunity"
            : "Growth Opportunity";
      let reason =
        i === 0
          ? `Hey ${c.player}, could we get some ${attr.toLowerCase()} practice in this week? I'd like a few extra chances to work on it.`
          : `Focused training could help ${p.name} improve ${attr.toLowerCase()}.`;
      const recent = c.reports
        .slice(-3)
        .flatMap((r) =>
          r.squadEvidence?.[p.name] ? [r.squadEvidence[p.name]] : [],
        );
      const shots = recent.reduce((n, e) => n + e.shots, 0),
        onTarget = recent.reduce((n, e) => n + e.onTarget, 0);
      const passes = recent.reduce((n, e) => n + e.passesAttempted, 0),
        completed = recent.reduce((n, e) => n + e.passesCompleted, 0);
      if (
        i !== 0 &&
        attr === "Finishing" &&
        recent.length >= 2 &&
        shots >= 6 &&
        onTarget / shots < 0.5
      ) {
        source = "Performance Insight";
        reason = `${p.name} put ${onTarget} of ${shots} shots on target across ${recent.length} recent recorded matches. Extra finishing practice is an opportunity to improve accuracy.`;
      }
      if (
        i !== 0 &&
        attr === "Passing" &&
        recent.length >= 2 &&
        passes >= 10 &&
        completed / passes < 0.7
      ) {
        source = "Performance Insight";
        reason = `${p.name} completed ${completed} of ${passes} passes across ${recent.length} recent recorded matches. Passing practice can help build consistency.`;
      }
      let participants = [playerId];
      let chosen: DrillId = Object.keys(drillCatalog).find(
        (k) => drillCatalog[k as DrillId].name === drill.name,
      ) as DrillId;
      if (i === 4) {
        chosen =
          c.round % 3 === 0
            ? "shuttle"
            : c.round % 3 === 1
              ? "combination"
              : "scrimmage";
        const focus = drillCatalog[chosen].attribute;
        const available = players.slice().sort((a, b) => {
          const selected = (id: string) =>
            c.week.sheet.starters.includes(c.captain!.development![id].name)
              ? 0
              : 1;
          return (
            selected(a[0]) - selected(b[0]) ||
            a[1].attributes[focus] - b[1].attributes[focus]
          );
        });
        participants = available
          .slice(
            0,
            chosen === "scrimmage" ? 5 : chosen === "combination" ? 2 : 3,
          )
          .map(([id]) => id);
        source =
          chosen === "combination"
            ? "Partnership Opportunity"
            : "Collective Opportunity";
        reason =
          chosen === "combination"
            ? "Build passing combinations with teammates selected for the upcoming lineup. Only completed combinations record partnership evidence."
            : chosen === "scrimmage"
              ? "A short team game rewards each participant for their own actions, with a smaller per-player development budget."
              : "A small-group conditioning session spreads a smaller stamina benefit across three teammates.";
      }
      const o: PracticeOpportunity = {
        id: `practice:${trainingKey(c)}:${i}`,
        playerId: participants[0],
        name: c.captain.development![participants[0]].name,
        participants,
        attribute: drillCatalog[chosen].attribute,
        drillId: chosen,
        drill: drillCatalog[chosen].name,
        chapter: chosen === "scrimmage" ? 11 : drill.chapter,
        event: drill.event,
        source,
        reason,
        evidence: [reason],
      };
      if (source === "Player Request") {
        o.requestId = `${o.id}:request`;
        const box = (c.captain.inbox ??= {
          version: 1,
          items: [],
          processed: [],
        });
        box.items.push({
          id: o.requestId,
          playerId,
          season: c.season,
          round: c.round,
          day: c.day,
          kind: "training",
          read: false,
          text: reason,
          trainingOpportunityId: o.id,
        });
      }
      opportunities.push(o);
    }
    state.weeks.push({
      key: trainingKey(c),
      season: c.season,
      round: c.round,
      opportunities,
      sessions: [],
      started: false,
    });
  }
  return before !== JSON.stringify([c.captain.training, c.captain.vibes]);
}
export function queueTraining(c: Career, id: string, mode: TrainingMode) {
  const w = currentTraining(c),
    o = w?.opportunities.find((o) => o.id === id);
  if (
    !w ||
    !o ||
    !isOpen(c) ||
    o.expired ||
    o.participants.some((id) => !trainingEligible(c, id))
  )
    return false;
  const old = w.sessions.find((s) => s.opportunityId === id);
  if (old?.status === "inProgress" || old?.completed) return false;
  if ((!old || !active(old)) && allocatedSessions(w) >= trainingConfig.capacity)
    return false;
  const s: PracticeSession = old ?? {
    opportunityId: id,
    mode,
    day: c.day,
    status: "scheduled",
    log: [],
  };
  if (old && ["missed", "canceled"].includes(old.status)) {
    delete s.metrics;
    delete s.result;
    delete s.attemptOpen;
    delete s.attemptDelivered;
    delete s.attemptShot;
  }
  s.mode = mode;
  s.day = c.day;
  s.status = "scheduled";
  s.log.push({ day: c.day, event: "scheduled" });
  if (!old) w.sessions.push(s);
  // The booking replaces the selected action, not the underlying obligation.
  if (
    o.commitment &&
    ["pending", "scheduled", "renegotiated"].includes(o.commitment.status)
  ) {
    o.commitment.status = "scheduled";
    o.commitment.history.push({ day: c.day, status: `booked-${mode}` });
  }
  const msg = c.captain?.inbox?.items.find((i) => i.id === o.requestId);
  if (msg && !o.commitment) delete msg.reply;
  o.deferred = false;
  return true;
}
export function cancelTraining(c: Career, id: string) {
  const w = currentTraining(c),
    s = w?.sessions.find((s) => s.opportunityId === id),
    o = w?.opportunities.find((o) => o.id === id);
  if (!s || !o || s.completed || s.status === "inProgress" || !isOpen(c))
    return false;
  s.status = "canceled";
  s.log.push({ day: c.day, event: "canceled" });
  if (o.commitment) {
    o.commitment.status = "pending";
    o.commitment.history.push({ day: c.day, status: "canceled" });
  }
  return true;
}
export function trainingPromise(
  c: Career,
  id: string,
  kind: "personal" | "arrange" | "renegotiate",
) {
  const w = currentTraining(c),
    o = w?.opportunities.find((o) => o.id === id),
    s = w?.sessions.find((s) => s.opportunityId === id);
  if (
    !o ||
    o.expired ||
    o.commitment?.status === "unfulfilled" ||
    !isOpen(c) ||
    currentTraining(c)?.sessions.some(
      (s) => s.opportunityId === id && s.completed,
    )
  )
    return false;
  if (s?.status === "inProgress") return false;
  // The promise is a future obligation, so it releases a scheduled booking.
  if (s?.status === "scheduled") {
    s.status = "canceled";
    s.log.push({ day: c.day, event: "replaced-by-promise" });
  }
  o.commitment = {
    kind: kind === "personal" ? "personal" : "arrange",
    status: kind === "renegotiate" ? "renegotiated" : "pending",
    history: [...(o.commitment?.history ?? []), { day: c.day, status: kind }],
  };
  const msg = c.captain?.inbox?.items.find((i) => i.id === o.requestId);
  if (msg) {
    msg.read = true;
    msg.reply =
      kind === "personal"
        ? "I'll come practice with you this week."
        : "I'll arrange a practice session for you this week.";
  }
  return true;
}
export function expireTrainingWeek(c: Career, w = currentTraining(c)) {
  if (!w) return;
  for (const o of w.opportunities) {
    const s = w.sessions.find((s) => s.opportunityId === o.id);
    if (s?.completed && (!o.commitment || o.commitment.status === "fulfilled"))
      continue;
    if (s && !s.completed && active(s)) {
      s.status = "missed";
      s.log.push({ day: c.day, event: "week-ended" });
    }
    if (
      o.commitment &&
      ["pending", "scheduled", "renegotiated"].includes(o.commitment.status)
    ) {
      o.commitment.status = "unfulfilled";
      o.commitment.history.push({ day: c.day, status: "unfulfilled" });
    }
    if (
      !w.vibeSettled &&
      (o.requestId || o.commitment?.status === "unfulfilled") &&
      !o.expired &&
      w.season === c.season &&
      w.round === c.round
    )
      recordVibeEvent(
        c,
        o.playerId,
        `unmet-request:${w.key}:${o.requestId}`,
        o.commitment?.status === "unfulfilled"
          ? "broken-promise"
          : "unmet-request",
      );
    if (!o.requestId) o.expired = true;
  }
  w.vibeSettled = true;
}
export function startTraining(c: Career) {
  const w = currentTraining(c);
  if (!w || !isOpen(c) || !dueTraining(c).length)
    return false;
  if (!w.started)
    w.recapSessionIds = dueTraining(c).map((s) => s.opportunityId);
  w.started = true;
  return true;
}
export function beginTrainingSession(c: Career, id: string) {
  const w = currentTraining(c),
    s = w?.sessions.find((s) => s.opportunityId === id),
    o = w?.opportunities.find((o) => o.id === id);
  if (
    !w?.started ||
    !o ||
    !s ||
    !isOpen(c) ||
    !["scheduled", "inProgress"].includes(s.status) ||
    o.participants.some((id) => !trainingEligible(c, id))
  )
    return false;
  s.status = "inProgress";
  s.metrics ??= emptyTrainingMetrics();
  return true;
}
export function abandonTraining(c: Career) {
  const w = currentTraining(c);
  if (!w?.started) return false;
  // Only completed drills count. Keep unfinished bookings and requests available
  // to revisit, but discard every attempt from the abandoned drill.
  for (const s of w.sessions) {
    if (s.mode !== "lead" || s.status !== "inProgress") continue;
    s.status = "scheduled";
    delete s.metrics;
    delete s.attemptOpen;
    delete s.attemptDelivered;
    delete s.attemptShot;
    s.log.push({ day: c.day, event: "abandoned" });
  }
  w.started = false;
  return true;
}
export function trainingTier(
  m: TrainingMetrics,
  mode: TrainingMode,
): TrainingTier {
  const quality =
    m.successes !== undefined
      ? m.successes / Math.max(1, m.attempts)
      : (m.deliveries / Math.max(1, m.attempts)) * 0.5 +
        (m.onTarget / Math.max(1, m.attempts)) * 0.3 +
        (m.goals / Math.max(1, m.attempts)) * 0.2;
  return quality >= 0.8 && mode === "lead"
    ? "Excellent Session"
    : quality >= 0.55
      ? "Good Session"
      : quality > 0
        ? "Completed"
        : "Failed";
}
export function simulateTraining(c: Career, id: string) {
  const w = currentTraining(c),
    o = w?.opportunities.find((o) => o.id === id),
    s = w?.sessions.find((s) => s.opportunityId === id);
  if (!o || s?.mode !== "delegate" || !beginTrainingSession(c, id))
    return false;
  const rating = c.captain!.development![o.playerId].attributes[o.attribute];
  let seed = hash(`${c.id}:${id}`);
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const m = emptyTrainingMetrics();
  m.attempts = drillCatalog[drillId(o)].attempts;
  for (let i = 0; i < m.attempts; i++) {
    if (random() < 0.7 + rating / 500) {
      m.deliveries++;
      m.shots++;
      if (random() < 0.45 + rating / 250) {
        m.onTarget++;
        if (random() < 0.5) m.goals++;
      }
    }
  }
  if (drillId(o) !== "finishing")
    m.successes = Math.min(m.attempts, m.deliveries);
  if (o.participants.length > 1) {
    m.actions = {};
    for (const pid of o.participants) {
      m.actions[pid] = { [o.attribute]: 1 + Math.floor(random() * 4) };
    }
    if (drillId(o) === "combination")
      m.partnerships = Object.fromEntries(
        o.participants
          .slice(1)
          .map((pid) => [`${o.participants[0]}|${pid}`, m.deliveries]),
      );
  }
  s.metrics = m;
  return finishTrainingSession(c, id);
}
export function finishTrainingSession(c: Career, id: string) {
  const w = currentTraining(c),
    s = w?.sessions.find((s) => s.opportunityId === id),
    o = w?.opportunities.find((o) => o.id === id);
  if (
    !c.captain ||
    !w?.started ||
    !o ||
    !s ||
    s.status !== "inProgress" ||
    !isOpen(c) ||
    s.attemptOpen ||
    !s.metrics ||
    s.metrics.attempts !== drillCatalog[drillId(o)].attempts ||
    o.participants.some((id) => !trainingEligible(c, id))
  )
    return false;
  if (c.captain.rewardedEvents.includes(id)) return false;
  const participation =
    s.mode === "delegate" ||
    s.metrics.deliveries > 0 ||
    s.metrics.shots > 0 ||
    Object.values(s.metrics.actions ?? {}).some((stats) =>
      Object.values(stats).some((n) => n && n > 0),
    );
  if (drillId(o) === "scrimmage" && s.mode === "lead")
    s.metrics.successes = Math.min(
      1,
      Object.values(s.metrics.actions ?? {}).reduce(
        (n, a) =>
          n + (a.Passing ?? 0) + (a.Finishing ?? 0) * 3 + (a.Tackling ?? 0) * 3,
        0,
      ) / 24,
    );
  if (!participation || trainingTier(s.metrics, s.mode) === "Failed") {
    s.status = "missed";
    s.completed = false;
    s.earned = 0;
    s.result = {
      tuning: {
        training: structuredClone(trainingConfig),
        development: structuredClone(developmentConfig),
      },
      valid: false,
      tier: "Failed",
      metrics: { ...s.metrics },
      simulated: s.mode === "delegate",
      season: c.season,
      round: c.round,
      day: c.day,
      captainId: c.captain.playerId,
      xp: 0,
      changes: {},
    };
    s.log.push({ day: c.day, event: "no-qualifying-activity" });
    return true;
  }
  const tier = trainingTier(s.metrics, s.mode),
    changes: TrainingResult["changes"] = {};
  let xp = 0,
    earned = 0;
  for (const pid of o.participants) {
    const p = c.captain.development![pid];
    const units = trainingConfig.rewards[tier];
    const recorded = s.metrics.actions?.[pid];
    const contributions: Partial<Record<Attribute, number>> = {};
    if (drillId(o) === "scrimmage") {
      // Spend a whole-notch budget on the participant's strongest recorded actions.
      const ranked = Object.entries(recorded ?? {})
        .filter(([, count]) => (count ?? 0) > 0)
        .sort((a, b) => (b[1] ?? 0) - (a[1] ?? 0));
      for (let i = 0; i < units && ranked.length; i++) {
        const attribute = ranked[i % ranked.length][0] as Attribute;
        contributions[attribute] = (contributions[attribute] ?? 0) + 1;
      }
    } else
      contributions[o.attribute] =
        o.participants.length > 1 && !(recorded?.[o.attribute]! > 0)
          ? 0
          : units;
    const change = awardDevelopment(
      { attributes: p.attributes, development: p.development } as Career,
      id,
      contributions,
    );
    if (!change) continue;
    changes[pid] = change;
    for (const x of Object.values(change)) {
      earned += x.earned;
      xp += x.earned + (x.after - x.before) * 4;
    }

    if (o.requestId && pid === o.playerId)
      recordVibeEvent(
        c,
        pid,
        `${id}:completed`,
        s.mode === "lead" ? "personal-training" : "delegated-training",
      );
  }
  if (earned > 0) xp += 3;
  xp = Math.round(xp * 100) / 100;
  s.result = {
    completionOrder:
      1 +
      Math.max(
        0,
        ...w.sessions.map((session) => session.result?.completionOrder ?? 0),
      ),
    tuning: {
      training: structuredClone(trainingConfig),
      development: structuredClone(developmentConfig),
    },
    tier,
    metrics: { ...s.metrics },
    simulated: s.mode === "delegate",
    season: c.season,
    round: c.round,
    day: c.day,
    captainId: c.captain.playerId,
    xp,
    changes,
  };
  s.completed = true;
  s.status = "completed";
  s.earned = earned;
  s.log.push({ day: c.day, event: "completed" });
  c.captain.leadershipXp += xp;
  c.captain.rewardedEvents.push(id);
  if (
    o.commitment &&
    ["pending", "scheduled", "renegotiated"].includes(o.commitment.status) &&
    (o.commitment.kind === "arrange" || s.mode === "lead")
  ) {
    o.commitment.status = "fulfilled";
    o.commitment.history.push({ day: c.day, status: "fulfilled" });
  }
  const box = (c.captain.inbox ??= { version: 1, items: [], processed: [] });
  for (const pid of o.participants) {
    const x = changes[pid]?.[o.attribute];
    if (!x || !Object.values(changes[pid]).some((x) => x.earned > 0)) continue;
    const phrases =
      s.mode === "delegate"
        ? [
            "Got that extra work in. Thanks for setting it up!",
            "Glad we got some practice in. Appreciate you arranging it.",
            "Got some useful reps in today. Thanks for setting aside the time.",
            "Extra practice was a good call, Cap. Appreciate it!",
            "Glad we made time for that session. More of those, please.",
            "Practice done! Thanks for getting that organized.",
          ]
        : tier === "Excellent Session"
          ? [
              "Something clicked out there today! Thanks for making time.",
              "That felt really good, Cap. Glad we put the extra work in!",
              "Best I've felt doing that in a while. Appreciate the help!",
              "Those reps started coming together today. Thanks, Cap!",
              "Leaving that session with a little more confidence. Appreciate you!",
              "Okay, I needed that. Felt like things finally started to click!",
              "Now that's a session worth showing up for. Thanks for the work, Cap!",
              "Really happy with that one. Let's keep building on it!",
            ]
          : [
              "Appreciate you getting out there with me. Those extra touches helped.",
              "Felt better toward the end! Thanks for making time.",
              "Still working on it, but that helped. Thanks, Cap.",
              "Good to get some extra reps in with you. Appreciate the time!",
              "A little better than when we started. I'll take that!",
              "Glad we got out there today. Plenty to keep working on.",
              "Thanks for sticking with me through those reps, Cap.",
              "One session at a time. Appreciate you making room for this.",
            ];
    box.items.push({
      id: `${id}:result:${pid}`,
      playerId: pid,
      season: c.season,
      round: c.round,
      day: c.day,
      kind: "growth",
      read: false,
      text: `${phrases[hash(`${id}:${pid}`) % phrases.length]} ${Object.entries(
        changes[pid],
      )
        .filter(([, v]) => v.earned > 0)
        .map(
          ([attribute, v]) =>
            `${attribute}: ${v.earned} development notches${v.after > v.before ? ` · ${v.before} → ${v.after}` : ""}`,
        )
        .join("; ")}.`,
    });
  }
  const request = box.items.find((i) => i.id === o.requestId);
  if (request) {
    request.outcome = "fulfilled";
    request.followup = "Practice completed.";
  }
  return true;
}

const matchPracticeReplies = {
  Finishing: [
    "Getting on the scoresheet felt good! Glad we made time for {drill}.",
    "Got a goal today, Cap! Nice to have that {drill} session to build on.",
    "Always feels good to put one away. Appreciate the extra work on {drill}.",
    "Happy I could chip in with a goal. Thanks again for making time for {drill}.",
    "A goal and something to keep working toward. Let's keep that {drill} going.",
    "I'll take a goal any day! Glad we got those extra reps in with {drill}.",
    "Good to get on the scoresheet today. That recent {drill} was time well spent.",
    "Pretty happy with that one, Cap. A goal today, and more to build on after {drill}.",
  ],
  Passing: [
    "Felt comfortable moving the ball today. Glad we got some extra touches in with {drill}.",
    "Passing felt good today, Cap. Appreciate the time we put into {drill}.",
    "Happy with how I moved the ball today. Let's keep working on {drill}.",
    "Found a bit of rhythm with my passing. Glad we made room for {drill} recently.",
    "Good day for keeping the ball moving. Thanks again for setting up {drill}.",
    "Felt more settled on the ball today. Those extra reps in {drill} were welcome.",
    "Pretty pleased with my passing today! Still plenty to build on from {drill}.",
    "Nice to string some passes together today. I'd be up for more {drill}.",
    "Enjoyed moving the ball around out there. Appreciate that recent {drill} session, Cap.",
    "Kept things ticking with my passing today. Glad we got that {drill} in.",
  ],
  Tackling: [
    "Won a few balls back today! Glad I spent some time on {drill}.",
    "Happy I could help win possession back. Appreciate the extra work on {drill}.",
    "Got involved winning the ball today, Cap. Let's keep building on {drill}.",
    "Good to come away with the ball a few times. Glad we made time for {drill}.",
    "Felt useful breaking things up today. Thanks again for that {drill} session.",
    "A few balls won back and more to work on. I'd be up for more {drill}.",
    "Pretty happy with my defensive work today. Appreciate you setting up {drill}.",
    "Helped get the ball back today! Nice to have that recent {drill} to build on.",
  ],
};

/** One recent, evidence-backed callback per player; no claim that training caused a result. */
export function trainingMatchFollowups(
  c: Career,
  report: import("./careerSeason.ts").Report,
) {
  if (!c.captain) return;
  const box = (c.captain.inbox ??= { version: 1, items: [], processed: [] });
  const recent = (c.captain.training?.weeks ?? []).filter(
    (w) => w.season === c.season && c.round - w.round <= 2,
  );
  const candidates = new Map<string, { attribute: Attribute; drill: string }>();
  for (const w of recent)
    for (const s of w.sessions) {
      if (!s.completed || !s.result) continue;
      const o = w.opportunities.find((o) => o.id === s.opportunityId)!;
      for (const [id, changes] of Object.entries(s.result.changes))
        if (Object.values(changes).some((x) => x.earned > 0))
          candidates.set(id, { attribute: o.attribute, drill: o.drill });
    }
  let count = 0;
  for (const [id, session] of candidates) {
    if (count >= 2) break;
    if (
      box.items.some(
        (i) =>
          i.id.startsWith("training-match:") &&
          i.playerId === id &&
          i.season === c.season &&
          c.round - i.round < 3,
      )
    )
      continue;
    const name = c.captain.development![id].name,
      e = report.squadEvidence?.[name];
    const goals = report.goals.filter(
      (g) => !g.ownGoal && g.club === 0 && g.player === name,
    ).length;
    const success =
      session.attribute === "Finishing"
        ? goals > 0
        : session.attribute === "Passing"
          ? !!e &&
            e.passesAttempted >= 10 &&
            e.passesCompleted / e.passesAttempted >= 0.8
          : session.attribute === "Tackling"
            ? !!e && e.tackles + (e.interceptions ?? 0) >= 3
            : false;
    if (!success) continue;
    const phrases =
      matchPracticeReplies[
        session.attribute as keyof typeof matchPracticeReplies
      ];
    // Check openings rather than full text so a different drill name does not
    // disguise a repeated reply. Include this batch and recent match callbacks.
    const used = box.items
      .filter((i) => i.id.startsWith("training-match:"))
      .slice(-6);
    const start = hash(`${c.id}:${c.season}:${c.round}:${id}`) % phrases.length;
    const ordered = phrases.map(
      (_, offset) => phrases[(start + offset) % phrases.length],
    );
    const phrase =
      ordered.find(
        (p) => !used.some((i) => i.text.startsWith(p.split("{drill}")[0])),
      ) ?? ordered[0];
    box.items.push({
      id: `training-match:${c.season}:${c.round}:${id}`,
      playerId: id,
      season: c.season,
      round: c.round,
      day: c.day,
      kind: "growth",
      read: false,
      text: phrase.replace("{drill}", session.drill.toLowerCase()),
    });
    recordVibeEvent(
      c,
      id,
      `training-match:${c.season}:${c.round}:${id}`,
      "improved-match-performance",
    );
    count++;
  }
}
