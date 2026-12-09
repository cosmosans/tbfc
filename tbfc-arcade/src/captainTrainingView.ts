import { renderMarkup } from "./templates/renderMarkup.ts";
import cardTemplate from "./templates/captain-training/card.html?raw";
import nameTemplate from "./templates/captain-training/name.html?raw";
import participantTemplate from "./templates/captain-training/participant.html?raw";
import currentNotchTemplate from "./templates/captain-training/current-notch.html?raw";
import bookingTemplate from "./templates/captain-training/booking.html?raw";
import buttonTemplate from "./templates/captain-training/button.html?raw";
import status_detailTemplate from "./templates/captain-training/status-detail.html?raw";
import resultTemplate from "./templates/captain-training/result.html?raw";
import metricTemplate from "./templates/captain-training/metric.html?raw";
import result_playerTemplate from "./templates/captain-training/result-player.html?raw";
import result_attributeTemplate from "./templates/captain-training/result-attribute.html?raw";
import rating_changeTemplate from "./templates/captain-training/rating-change.html?raw";
import empty_resultTemplate from "./templates/captain-training/empty-result.html?raw";
import type { TrainingResult } from "./captainTraining.ts";
import type { Career } from "./careerSeason.ts";
import { calendarDate } from "./careerSeason.ts";
import {
  currentTraining,
  allocatedSessions,
  dueTraining,
  type PracticeOpportunity,
  type PracticeSession,
} from "./captainTraining.ts";
import { vibeMarkup, vibeConfig } from "./captainVibe.ts";
const esc = (s: string) =>
  s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll('"', "&quot;");
const num = (n: number) => Number(n.toFixed(2));
// Templates own the markup; this file only prepares data and action availability.
const render = renderMarkup;
function trainingButton(
  kind: string,
  action: string,
  label: string,
  disabled = false,
  pressed?: boolean,
) {
  return render(buttonTemplate, {
    kind: esc(kind),
    action: esc(action),
    label: esc(label),
    attributes: `${disabled ? "disabled" : ""} ${pressed === undefined ? "" : `aria-pressed="${pressed}"`}`,
  });
}
const detail = (kind: string, text: string) =>
  render(status_detailTemplate, { kind: esc(kind), text: esc(text) });

export function trainingResultView(
  c: Career,
  o: PracticeOpportunity,
  s: PracticeSession,
) {
  const r = s.result;
  if (!r) return "";
  const finishing = o.attribute === "Finishing";
  const metric = (key: string, value: number, label: string) =>
    render(metricTemplate, { key, value, label });
  const metrics = [
    metric(
      "attempts",
      r.metrics.attempts,
      finishing ? "attempts" : "exercises",
    ),
    metric(
      "successes",
      finishing
        ? r.metrics.deliveries
        : (r.metrics.successes ?? r.metrics.deliveries),
      finishing ? "accurate services" : "successful repetitions",
    ),
    ...(finishing
      ? [
          metric("shots", r.metrics.shots, "shots"),
          metric("goals", r.metrics.goals, "goals"),
        ]
      : []),
  ].join(" · ");
  const players = Object.entries(r.changes)
    .map(([id, changes]) =>
      render(result_playerTemplate, {
        playerId: esc(id),
        name: esc(c.captain!.development![id].name),
        attributes:
          Object.entries(changes)
            .filter(([, x]) => x.earned > 0)
            .map(([attribute, x]) =>
              render(result_attributeTemplate, {
                attribute: esc(attribute),
                before: x.before,
                after:
                  x.after > x.before
                    ? render(rating_changeTemplate, { after: x.after })
                    : "",
                earned: num(x.earned),
                progressBefore: num(x.progressBefore),
                progressAfter: num(x.progressAfter),
                notches: trainingNotches(x),
              }),
            )
            .join("") || empty_resultTemplate,
      }),
    )
    .join("");
  return render(resultTemplate, {
    tier: r.valid === false ? "Failed · no notches earned" : esc(r.tier),
    mode: s.mode === "delegate" ? "Delegated" : "Led personally",
    date: esc(calendarDate({ ...c, season: r.season, round: r.round }, r.day)),
    xp: num(r.xp),
    metrics,
    simulated: r.simulated ? detail("result-simulated", "Simulated") : "",
    players,
  });
}

export function trainingCard(
  c: Career,
  o: PracticeOpportunity,
  face: (n: string) => string = () => "",
  compact = false,
) {
  const w = currentTraining(c)!,
    s = w.sessions.find((s) => s.opportunityId === o.id);
  const locked =
    !["scheduled", "missed", "canceled"].includes(s?.status ?? "scheduled") ||
    c.day >= 5 ||
    c.reports.length !== c.round;
  const full =
    allocatedSessions(w) >= 3 &&
    (!s || ["missed", "canceled"].includes(s.status));
  const participants = o.participants.map((id) => c.captain!.development![id]);
  const completed = Boolean(s?.result && s.result.valid !== false);
  const button = (
    kind: string,
    label: string,
    disabled = false,
    pressed?: boolean,
  ) =>
    trainingButton(kind, `training-${kind}-${o.id}`, label, disabled, pressed);

  const hasPromises = Boolean(o.requestId && !s?.completed && !locked);
  const booking = completed
    ? ""
    : render(bookingTemplate, {
        benefit: "1–2",
        lead: button("lead", "Lead Drill", locked || full, s?.status === "scheduled" && s.mode === "lead"),
        personal: hasPromises
          ? button(
              "personal",
              "Promise to Lead",
              false,
              s?.status !== "scheduled" && o.commitment?.kind === "personal",
            )
          : "",
        delegate: button(
          "delegate",
          "Delegate",
          locked || full,
          s?.status === "scheduled" && s.mode === "delegate",
        ),
        arrange: hasPromises
          ? button(
              "arrange",
              "Promise to Arrange",
              false,
              s?.status !== "scheduled" && o.commitment?.kind === "arrange",
            )
          : "",
      });

  return render(cardTemplate, {
    id: esc(o.id),
    status: esc(s?.status ?? "available"),
    names: participants
      .map((p) =>
        render(nameTemplate, {
          portrait: face(p.name),
          name: esc(p.name),
          vibe: vibeMarkup(c.captain?.vibes?.[p.development.rosterId], {preview: !completed && o.requestId && p.development.rosterId === o.playerId && s?.status === "scheduled" ? (s.mode === "lead" ? vibeConfig.adjustments["personal-training"] : vibeConfig.adjustments["delegated-training"]) : 0, from: completed ? c.captain?.vibes?.[p.development.rosterId]?.events.find(e => e.id === `${o.id}:completed`)?.before : undefined}),
        }),
      )
      .join(""),
    source: esc(o.source),
    drill: esc(o.drill),
    reason: esc(o.reason) + (o.requestId && !completed ? '<span class="cc-vibe-request-note">Unanswered request: −1 Vibe at week’s end. Broken promise: −2, including the unanswered-request penalty.</span>' : ""),
    participants: participants
      .map((p) =>
        render(participantTemplate, {
          playerId: esc(p.development.rosterId),
          name: esc(p.name),
          attribute: esc(o.attribute),
          rating: p.attributes[o.attribute],
          progress: num(p.development.progress[o.attribute]),
          ratingFraction:
            Math.max(0, Math.min(100, p.attributes[o.attribute])) / 100,
          notches: Array.from({ length: 8 }, (_, i) =>
            render(currentNotchTemplate, {
              fill:
                Math.max(
                  0,
                  Math.min(1, p.development.progress[o.attribute] - i),
                ) * 100,
            }),
          ).join(""),
        }),
      )
      .join(""),
    statusLabel: esc(s?.status ?? "Available"),
    date: "",
    commitment: o.commitment
      ? detail("commitment", `Practice promise: ${o.commitment.status}`)
      : "",
    results: s?.result ? trainingResultView(c, o, s) : "",
    booking,
  });
}
export function trainingView(
  c: Career,
  face: (n: string) => string = () => "",
) {
  const w = currentTraining(c);
  if (!w) return "";
  const completed = w.sessions.filter((s) => s.completed).length,
    allocated = allocatedSessions(w),
    reserved = allocated - completed;
  return `<section class="cr-panel cc-training"><h2>Weekly Practice Opportunities</h2><p>You've got time for 3 practice sessions this week. Lead any drill yourself or delegate. Practice sessions return you to the same career day.</p><div class="cc-training-allocation" aria-label="${completed} completed, ${reserved} reserved, ${3 - allocated} available">${Array.from({ length: 3 }, (_, i) => `<span class="${i < completed ? "completed" : i < allocated ? "reserved" : "available"}">${i < completed ? "Completed" : i < allocated ? "Reserved" : "Available"}</span>`).join("")}</div><p>${3 - allocated} / 3 sessions available · ${completed} completed</p><div class="cc-training-options">${w.opportunities.map((o) => trainingCard(c, o, face)).join("")}</div><button data-action="training-start" ${allocated !== 3 || !dueTraining(c).length || c.day >= 5 ? "disabled" : ""}>${completed === 3 ? "Practice Complete" : w.started ? "Continue Practice" : "Begin Selected Sessions"}</button>${w.recap?.players.length ? '<button data-action="training-report">View Training Recap</button>' : ""}</section>`;
}
export function trainingHistoryView(c: Career, id: string, showHeading = true) {
  const entries =
    c.captain?.training?.weeks.flatMap((w) =>
      w.sessions
        .filter((s) => s.result?.changes[id])
        .map((s) => ({
          s,
          o: w.opportunities.find((o) => o.id === s.opportunityId)!,
        })),
    ) ?? [];
  return `<section>${showHeading ? '<h3>Recent Training</h3>' : ''}${
    entries
      .reverse()
      .map(({ s, o }) => `<h4>${o.drill}</h4>${trainingResultView(c, o, s)}`)
      .join("") || "<p>No completed training yet.</p>"
  }</section>`;
}
export function trainingSummary(c: Career) {
  const w = currentTraining(c);
  if (!w) return "";
  return `<button data-action="tab3" class="cc-training-summary">Team Practice · ${3 - allocatedSessions(w)} sessions available${dueTraining(c).length ? ` · ${dueTraining(c).length} ready to practice` : ""}</button>`;
}

export function trainingNotches(
  x: NonNullable<TrainingResult["changes"][string]["Passing"]>,
) {
  if (!x) return "";
  return `<div class="cr-next-development" data-notch-count="${x.progressAfter}" data-notch-before="${x.progressBefore}" data-notch-earned="${x.earned}" data-notch-upgrades="${x.after - x.before}" data-notch-segments="8" data-notch-mode="match" data-notch-max="${x.after >= 99}"><div class="cr-next-progress cr-notch-track" style="--segments:8" role="progressbar" aria-label="Development progress" aria-valuemin="0" aria-valuemax="8" aria-valuenow="${x.progressAfter}">${Array.from({ length: 8 }, (_, i) => `<span class="cr-notch-slot"><span class="cr-notch-brick" style="opacity:${i < x.progressAfter ? 1 : 0}"></span></span>`).join("")}</div></div>`;
}
