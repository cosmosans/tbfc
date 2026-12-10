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
  planner = false,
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
    names: planner && participants.length > 1 ? `${participants.length} players · ${esc(o.attribute)}` : participants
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
    reason: esc(o.reason || (!o.requestId ? `Focused training could help ${participants.map(p => p.name).join(", ")} improve ${o.attribute.toLowerCase()}.` : "")) + (o.requestId && !completed ? '<span class="cc-vibe-request-note">Unanswered request: −1 Vibe at week’s end. Broken promise: −2, including the unanswered-request penalty.</span>' : ""),
    participants: participants
      .map((p) =>
        (planner && participants.length > 1 ? `<div class="cc-planner-group-player"><div class="cc-planner-card-heading">${face(p.name)}<strong>${esc(p.name)}</strong></div>${vibeMarkup(c.captain?.vibes?.[p.development.rosterId], {hideCount:true})}` : "") + render(participantTemplate, {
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
        }) + (planner && participants.length > 1 ? "</div>" : ""),
      )
      .join(""),
    statusLabel: esc(s?.status ?? "Available"),
    date: "",
    commitment: o.commitment
      ? detail("commitment", `Practice promise: ${o.commitment.status}`)
      : "",
    results: s?.result ? (planner ? `<div class="cc-training-result"><strong>${esc(s.result.valid === false ? 'Failed · no growth earned' : s.result.tier)}</strong><p>${s.result.xp} XP · ${s.mode === 'lead' ? 'Led personally' : 'Delegated'}</p>${Object.entries(s.result.changes).map(([id, changes]) => `<p>${esc(c.captain!.development![id].name)}: ${Object.entries(changes).filter(([,x]) => x.earned > 0).map(([attribute,x]) => `+${num(x.earned)} ${esc(attribute)}`).join(', ') || 'No attribute growth'}</p>`).join('')}</div>` : trainingResultView(c, o, s)) : "",
    booking,
  });
}
export function trainingInspector(c: Career, id: string, face: (n: string) => string, portraits: Record<string, string> = {}) {
  const o = currentTraining(c)?.opportunities.find(o => o.id === id);
  if (!o) return "";
  const people = o.participants.map(id => c.captain!.development![id]);
  const hero = people.length === 1 ? `<div class="cc-planner-stage" data-player="${esc(people[0].name)}" data-score="${c.captain?.vibes?.[o.playerId]?.score ?? 11}"><span class="cc-planner-sprite" style="background-image:url('${esc(portraits[people[0].name] ?? '')}')"></span></div>` : "";
  return `<section class="cr-panel cc-planner-inspector ${people.length > 1 ? 'is-group' : ''}" data-inspection="${esc(id)}" aria-label="Practice details">${hero}<div class="cc-planner-detail">${trainingCard(c, o, face, false, true)}</div></section>`;
}
export function trainingView(
  c: Career,
  face: (n: string) => string = () => "",
  selected = "",
  portraits: Record<string, string> = {},
) {
  const w = currentTraining(c);
  if (!w) return "";
  const id = w.opportunities.some(o => o.id === selected) ? selected : w.opportunities[0]?.id;
  const sessions = w.sessions.filter(s => ["scheduled", "inProgress", "completed"].includes(s.status));
  const completed = sessions.filter(s => s.completed).length;
  const cards = w.opportunities.map(o => {
    const people = o.participants.map(id => c.captain!.development![id]);
    const session = sessions.find(s => s.opportunityId === o.id);
    return `<button class="cc-planner-opportunity" data-action="training-inspect-${esc(o.id)}" aria-pressed="${o.id === id}"><span class="cc-planner-card-heading"><span class="cc-planner-heads">${people.map(p => face(p.name)).join('')}</span><strong>${people.length === 1 ? esc(people[0].name) : `${people.length} players`}</strong><small>${esc(session?.status ?? (o.commitment ? 'Promised' : o.source))}</small></span><span class="cc-planner-drill">${esc(o.drill)}<span class="cc-planner-card-focus">${esc(o.attribute)}${people.length === 1 ? ` · ${people[0].attributes[o.attribute]}` : ""}</span></span>${people.length === 1 ? vibeMarkup(c.captain?.vibes?.[o.playerId], {hideCount:true}) : `<span>${people.length} participants · ${esc(o.attribute)} focus</span>`}</button>`;
  }).join('');
  const slots = Array.from({length:3}, (_, i) => {
    const session = sessions[i], o = w.opportunities.find(o => o.id === session?.opportunityId);
    if (!session || !o) return `<div class="cc-planner-slot empty"><span>+</span><strong>Available Session</strong><small>Choose an opportunity above</small></div>`;
    return `<div class="cc-planner-slot ${session.completed ? 'completed' : 'reserved'}" data-slot-opportunity="${esc(o.id)}"><div class="cc-planner-card-heading"><span class="cc-planner-heads">${o.participants.map(id => face(c.captain!.development![id].name)).join('')}</span><strong>${esc(o.name)}</strong></div><b>${esc(o.drill)}</b><small>${session.completed ? `Completed · ${esc(session.result?.tier ?? '')} · ${session.result?.xp ?? 0} XP` : session.mode === 'lead' ? 'Led personally' : 'Delegated'}</small><div class="cr-actions">${trainingButton('inspect', `training-inspect-${o.id}`, session.completed ? 'View Result' : 'Modify')}${session.status === 'scheduled' ? trainingButton('cancel', `training-cancel-${o.id}`, 'Remove') : ''}</div></div>`;
  }).join('');
  return `<section class="cc-practice-planner"><div class="cc-planner-top"><section class="cr-panel cc-planner-list"><header><h2>Practice Opportunities</h2><small>${3-sessions.length} sessions available · ${completed} completed</small></header><div class="cc-planner-opportunities">${cards}</div></section>${trainingInspector(c,id,face,portraits)}</div><section class="cc-planner-plan" aria-label="This week's practice sessions"><div class="cc-planner-slots">${slots}</div><button class="cc-planner-begin" data-action="training-start" ${!dueTraining(c).length || c.day >= 5 || c.reports.length !== c.round ? 'disabled' : ''}>${completed === 3 ? 'Practice Complete' : 'Begin Selected Sessions'}</button>${w.recap?.players.length ? '<button class="cc-planner-recap" data-action="training-report">View Training Recap</button>' : ''}</section></section>`;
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
