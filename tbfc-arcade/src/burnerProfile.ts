import type { Career } from "./careerSeason.ts";
import type {
  SquadPlayerDevelopment,
  SquadGrowth,
} from "./squadDevelopment.ts";
import { ratingLabels } from "./playerRatings.ts";
import { bios } from "./lineupRoles.ts";
import { careerArchetype } from "./careerBiographies.ts";
import {
  vibeMarkup,
  vibeStates,
  vibeLabel,
  vibeEventLabels,
} from "./captainVibe.ts";
import { commitmentSummary } from "./captainInboxView.ts";
import { recognitionHistory } from "./captainRecognition.ts";
import { trainingHistoryView } from "./captainTrainingView.ts";
import { hint, menuBumper, padBadge } from "./screenUI.ts";
import {
  burnerMatches,
  burnerAttributeSeries,
  burnerDevelopmentEvents,
  burnerSeasonSummary,
  type BurnerMatch,
} from "./burnerProfileData.ts";
import type { Attribute } from "./careerDevelopment.ts";
import { readRenderPreferences } from "./renderModes.ts";

const esc = (s: string) =>
  s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll('"', "&quot;");
const tabs = ["Overview", "Attributes", "Match History", "Vibe"] as const;
const number = (value: number | null | undefined) =>
  value == null
    ? "N/A"
    : Number.isInteger(value)
      ? String(value)
      : value.toFixed(1);
const minutesPlayed = (value: number | null | undefined) =>
  value == null ? "N/A" : String(Math.round(value));
const metric = (label: string, value: string | number) =>
  `<div><b>${value}</b><span>${label}</span></div>`;
const seasonMetric = (label: string, value: string | number) =>
  `<div class="cr-report-stat cr-report-stat--summary"><span class="cr-report-stat-label">${esc(label)}</span><b class="cr-report-stat-value">${esc(String(value))}</b></div>`;
const panel = (title: string, content: string) =>
  `<section class="bp-panel">${title ? `<h3>${title}</h3>` : ""}${content}</section>`;

function growthDetails(growth: SquadGrowth | undefined) {
  if (!growth)
    return "<p>No attribute-growth breakdown was recorded for this match.</p>";
  return `<div class="bp-table-wrap"><table><thead><tr><th>Attribute</th><th>Rating</th><th>Earned</th><th>Progress</th><th>Quality</th></tr></thead><tbody>${ratingLabels
    .map((label) => {
      const x = growth.changes[label],
        quality = growth.breakdown[label];
      return `<tr><th>${label}</th><td>${number(x?.before)} → ${number(x?.after)}</td><td>${x ? "+" + x.earned : "N/A"}</td><td>${x ? x.progressAfter + "/8" : "N/A"}</td><td>${quality ? `${quality.quality.toFixed(2)} · ${quality.grade === 3 ? "Great" : quality.grade === 2 ? "Good" : "Poor"}` : "N/A"}</td></tr>`;
    })
    .join("")}</tbody></table></div>`;
}

function matchDetails(row: BurnerMatch) {
  const e = row.evidence;
  return `${panel(
    `${esc(row.report.context?.opponent ?? "Opponent unrecorded")} · ${row.result} ${row.report.score.join("–")}`,
    `<p>${esc(row.report.context?.date ?? `Season ${row.season} · Match ${row.round + 1}`)} · ${row.status}${row.report.pens ? ` · Penalties ${row.report.pens.join("–")}` : ""}</p><p>${esc(row.positions.join(" / ") || "Position unrecorded")} · ${row.role}</p>
    ${row.simulated ? '<p class="bp-note">Simulated match. Available statistics are recorded simulation results.</p>' : row.partial ? '<p class="bp-note">The match includes a simulated remainder. Detailed action stats cover the recorded portion.</p>' : ""}
    <div class="bp-metrics">${metric("Minutes Played", minutesPlayed(row.minutes))}${metric("Goals", row.goals)}${metric("Assists", number(row.assists))}${metric("Match rating", row.grade === null ? "N/A" : row.grade + "/5")}${metric("Passes Completed", number(e?.passesCompleted))}${metric("Passes attempted", number(e?.passesAttempted))}${metric("Tackles", number(e?.tackles))}${metric("Interceptions", number(e?.interceptions))}${metric("Shots", number(e?.shots))}${metric("Shots on target", number(e?.onTarget))}${metric("Chances Created", number(e?.chances))}${metric("Distance · meters", e ? String(Math.round(e.distance)) : "N/A")}</div>
    ${row.grade === null ? '<p class="bp-note">An individual match grade was not recorded.</p>' : ""}
    ${row.award ? `<p class="bp-award">★ Player of the Match · ${esc(row.award.award!.category)}</p>` : ""}`,
  )}
    ${panel("Attribute development", growthDetails(row.growth))}`;
}

function concerns(c: Career, id: string) {
  const requests = (c.captain?.inbox?.items ?? []).filter(
    (i) =>
      i.playerId === id &&
      i.kind === "opportunity" &&
      !i.outcome &&
      i.response !== "decline" &&
      i.season === c.season &&
      i.round === c.round,
  );
  const practice = (c.captain?.training?.weeks ?? []).flatMap((w) =>
    w.opportunities.filter(
      (o) =>
        o.playerId === id &&
        !o.expired &&
        (o.requestId || o.commitment) &&
        o.commitment?.status !== "fulfilled" &&
        !w.sessions.some(
          (s) =>
            s.opportunityId === o.id &&
            s.completed &&
            s.result?.valid !== false &&
            s.result?.tier !== "Failed",
        ),
    ),
  );
  return {
    requests,
    practice,
    markup: `${commitmentSummary(c, id)}${requests
      .filter((i) => i.response !== "accept")
      .map((i) => `<p>${esc(i.text)}</p>`)
      .join(
        "",
      )}${practice.map((o) => `<p>${esc(o.drill)} · ${o.commitment ? esc(o.commitment.status.charAt(0).toUpperCase() + o.commitment.status.slice(1)) : "Practice requested"}</p>`).join("")}`,
  };
}

function vibeChart(c: Career, id: string) {
  const state = c.captain?.vibes?.[id];
  const events =
    state?.events.filter(
      (e) =>
        e.before !== undefined &&
        e.after !== undefined &&
        e.adjustment !== undefined,
    ) ?? [];
  if (!events.length) return "<p>No historical Vibe values recorded yet.</p>";
  const points = [events[0].before!, ...events.map((e) => e.after!)];
  const x = (i: number) => 160 + (i * 570) / Math.max(1, points.length - 1);
  const y = (value: number) => 260 - (value - 1) * 16;
  const colors = ["#747b84", "#cc783a", "#c3a544", "#82a67d", "#54b86b"];
  return `<svg class="bp-vibe-chart" viewBox="0 0 760 290" role="img" aria-label="Recorded Vibe history from ${points[0]} to ${points.at(-1)} of 15">${vibeStates.map((tier, i) => `<rect x="155" y="${y(i * 3 + 3) - 8}" width="590" height="48" fill="${colors[i]}" opacity=".18"/><text x="4" y="${y(i * 3 + 2) + 4}" fill="${colors[i]}">${tier}</text>`).join("")}
    <path d="${points.map((v, i) => (i === 0 ? `M${x(i)},${y(v)}` : `H${x(i)} V${y(v)}`)).join(" ")}" fill="none" stroke="#ffe6bd" stroke-width="3"/>
    ${points.map((v, i) => `<rect x="${x(i) - 4}" y="${y(v) - 4}" width="8" height="8" fill="#fff"><title>${i === 0 ? "Before first recorded event" : esc(events[i - 1].date ?? `Season ${events[i - 1].season} · Week ${events[i - 1].round + 1}`)} · ${v}/15</title></rect>`).join("")}</svg>`;
}

export function openBurnerProfile(options: {
  career: Career;
  player: SquadPlayerDevelopment;
  shell: HTMLElement;
  portrait: string;
  notches: (attribute: Attribute) => string;
  onClose: () => void;
  onNavigate: (destination: "Messages" | "Practice", id: string) => void;
}) {
  const { career: c, player: p, shell } = options;
  const id = p.development.rosterId;
  let activeTab = 0,
    attribute: Attribute = "Passing",
    seasonOnly = true,
    selectedMatch: string | undefined,
    selectedPoint = -1;
  const matches = burnerMatches(c, p);
  const summary = burnerSeasonSummary(c, p);
  const needs = concerns(c, id);
  const dialog = document.createElement("dialog");
  dialog.className = "cc-growth-dialog bp-dialog";
  dialog.classList.toggle(
    "bp-reduced-motion",
    readRenderPreferences().reducedMotion,
  );
  dialog.setAttribute("aria-labelledby", "bp-player-name");
  dialog.innerHTML = `<div class="bp-modal"><div class="bp-layout"><aside class="bp-identity" aria-label="Player identity"><div class="bp-sprite-stage"><span class="bp-sprite" style="background-image:url('${options.portrait}')" role="img" aria-label="${esc(p.name)}"></span></div><h2 id="bp-player-name" class="bp-player-name">${esc(p.name)}</h2><small class="bp-player-position">#${bios[p.name]?.[0] ?? ""} · ${esc(bios[p.name]?.[1] ?? "")}</small><div class="cr-player-archetype">${careerArchetype(p.name)}</div>${id !== c.captain?.playerId ? vibeMarkup(c.captain?.vibes?.[id], { expanded: true }) : "<p>Team Captain</p>"}<h3>Season ${c.season}</h3><div class="cr-report-stats bp-identity-stats">${seasonMetric("Appearances", summary.appearances)}${seasonMetric("Minutes Played", minutesPlayed(summary.minutes) + (summary.minutesComplete ? "" : "+"))}</div><p class="bp-award">★ ${summary.awards} Player of the Match ${summary.awards === 1 ? "award" : "awards"} this season</p>${needs.requests.length || needs.practice.length ? `<div class="bp-concern">${needs.requests.length + needs.practice.length} outstanding ${needs.requests.length + needs.practice.length === 1 ? "request" : "requests"}<button data-profile="concerns">View concerns</button></div>` : '<p class="bp-note">No outstanding requests.</p>'}</aside><div class="bp-content"><nav class="cr-sections bp-tabs" aria-label="Player profile sections"></nav><article class="bp-scroll" tabindex="0" aria-label="Player profile content"></article></div></div></div><footer class="cr-help menu-legend controller-legend bp-legend"><button data-profile="back">${hint("Esc", "B")} Back</button><span>${hint("PgUp/PgDn", "RS")} Scroll</span><span>${hint("Arrows", "LS")} Move</span><span>${hint("Enter", "A")} Select</span><span>${padBadge("LB")} / ${padBadge("RB")} Tabs</span><span class="bp-subtab-hint">${padBadge("LT")} / ${padBadge("RT")} Attributes</span></footer>`;
  const body = dialog.querySelector<HTMLElement>(".bp-scroll")!;

  function attributeTiles() {
    return `<div class="bp-attributes">${ratingLabels
      .map((label) => {
        const baseline = burnerAttributeSeries(c, p, label, true);
        const gain = p.attributes[label] - baseline.start;
        return `<button data-profile="attribute" data-value="${label}" aria-label="View ${label} development"><span>${label}</span><b>${p.attributes[label]}</b><small>${baseline.recorded ? `+${gain} this season` : "No season history"}</small>${options.notches(label)}</button>`;
      })
      .join("")}</div>`;
  }

  function overview() {
    const activity = [
      ...burnerDevelopmentEvents(c, p).map((e) => ({
        season: e.season,
        round: e.round,
        day: e.day,
        text: e.title,
      })),
      ...(c.captain?.vibes?.[id]?.events ?? [])
        .filter((e) => e.adjustment !== undefined)
        .map((e) => ({
          ...e,
          text: vibeEventLabels[e.kind] ?? "Vibe update",
        })),
    ]
      .sort((a, b) => b.season - a.season || b.round - a.round || b.day - a.day)
      .slice(0, 6);
    const firstGoal = matches.find((r) => r.goals > 0),
      firstAssist = matches.find((r) => (r.assists ?? 0) > 0);
    const milestone = (label: string, row: BurnerMatch) =>
      `<p>${label} · Season ${row.season}, Week ${row.round + 1}</p>`;
    const recognition = recognitionHistory(c, id, false);
    return `${panel("Current attributes", attributeTiles())}
      ${panel("Requests & commitments", needs.markup || "<p>No outstanding requests or commitments.</p>")}
      ${panel("Personal milestones", (firstGoal ? milestone("First Recorded Career Goal", firstGoal) : "") + (firstAssist ? milestone("First Recorded Career Assist", firstAssist) : "") || "<p>No goals or assists recorded yet.</p>")}
      ${recognition ? panel("", recognition) : ""}${panel("Training", trainingHistoryView(c, id, false))}${panel("Recent activity", activity.map((e) => `<p><small>S${e.season} · Week ${e.round + 1}</small> ${esc(e.text)}${"adjustment" in e && typeof e.adjustment === "number" ? `<strong class="bp-vibe-change${e.adjustment < 0 ? " bp-vibe-loss" : e.adjustment > 0 ? " cc-vibe-3" : ""}">${e.adjustment > 0 ? "+" : ""}${e.adjustment} Vibe</strong>` : ""}</p>`).join("") || "<p>Your recorded activity will appear here.</p>")}`;
  }

  function attributes() {
    const series = burnerAttributeSeries(c, p, attribute, seasonOnly);
    const low = Math.floor(Math.min(...series.points.map((p) => p.value))) - 1;
    const high = Math.max(
      low + 3,
      Math.ceil(Math.max(...series.points.map((p) => p.value))) + 1,
    );
    const position = (value: number, index: number) =>
      `${45 + (index * 680) / Math.max(1, series.points.length - 1)},${225 - ((value - low) / (high - low)) * 195}`;
    const selected = series.points[selectedPoint]?.event;
    const change = selected?.changes[attribute];
    return `<div class="bp-switches bp-attribute-tabs" aria-label="Attribute">${menuBumper("previous", "Previous attribute", 'data-profile="previous-stat"', "LT")}${ratingLabels.map((label) => `<button data-profile="stat" data-value="${label}" aria-pressed="${label === attribute}">${label}</button>`).join("")}${menuBumper("next", "Next attribute", 'data-profile="next-stat"', "RT")}</div>
    ${panel(
      "",
      `<header class="bp-development-heading"><h3>${attribute} Development</h3><div class="bp-development-ratings"><b>${series.start}</b><span aria-label="to">→</span><b>${p.attributes[attribute]}</b></div></header><svg class="bp-attribute-chart" viewBox="0 0 760 260" role="img" aria-label="${attribute} development including fractional notch progress"><text x="0" y="30">${high}</text><text x="0" y="225">${low}</text><path d="M45 20 V225 H740" fill="none" stroke="#78664f"/><polyline class="cc-growth-line" points="${series.points.map((p, i) => position(p.value, i)).join(" ")}" fill="none" stroke="var(--burner-orange)" stroke-width="4" pathLength="1"/>${series.points
        .map((p, i) => {
          const [x, y] = position(p.value, i).split(",");
          return `<rect x="${Number(x) - 5}" y="${Number(y) - 5}" width="10" height="10" fill="#ffe5b5"><title>${esc(p.label)} · ${p.value.toFixed(2)}</title></rect>`;
        })
        .join(
          "",
        )}</svg><div class="bp-switches" aria-label="History range"><button data-profile="range" data-value="season" aria-pressed="${seasonOnly}">This Season</button><button data-profile="range" data-value="career" aria-pressed="${!seasonOnly}">Entire Career</button></div>`,
    )}
    ${selected ? panel(esc(selected.title), `<p>Season ${selected.season} · Week ${selected.round + 1}</p>${change ? `<p>${attribute} ${change.before} → ${change.after} · +${change.earned} notches · ${change.progressAfter}/8 toward next rating</p>` : ""}${selected.growth ? growthDetails(selected.growth) : "<p>Completed practice development is included in this point.</p>"}`) : ""}`;
  }

  function history() {
    const row = matches.find((r) => r.key === selectedMatch);
    if (row)
      return `<button class="bp-back-to-list" data-profile="match-list">← All matches</button>${matchDetails(row)}`;
    return panel(
      "Individual match history",
      `${
        matches.length
          ? `<div class="bp-match-list">${[...matches]
              .reverse()
              .map(
                (r) =>
                  `<button data-profile="match" data-value="${r.key}"><span class="bp-result bp-result-${r.result}">${r.result}</span><span><b>${esc(r.report.context?.opponent ?? "Opponent unrecorded")}</b><small>${esc(r.report.context?.date ?? `Season ${r.season} · Match ${r.round + 1}`)} · S${r.season}</small><small>${r.status} · ${esc(r.positions.join("/") || "Position N/A")}</small></span><span class="bp-score">${r.report.score.join("–")}<small>${r.award ? "★ Captain’s award" : ""}</small></span><span>${minutesPlayed(r.minutes)}<small>minutes</small></span><span>${r.goals}<small>goals</small></span><span>${number(r.assists)}<small>assists</small></span><span>${r.grade === null ? "N/A" : r.grade + "/5"}<small>grade</small></span></button>`,
              )
              .join("")}</div>`
          : "<p>No matches recorded yet.</p>"
      }`,
    );
  }

  function vibe() {
    const state = c.captain?.vibes?.[id];
    const events = [...(state?.events ?? [])].reverse();
    return `${panel("How they’re feeling", vibeMarkup(state, { expanded: true }) + vibeChart(c, id))}${panel("Concerns & next steps", `${needs.markup || "<p>No outstanding requests or commitments.</p>"}<div class="bp-switches"><button data-profile="messages">Open ${esc(p.name)}’s Messages</button>${needs.practice.length ? '<button data-profile="practice">Go to Practice</button>' : ""}</div>`)}${panel("Vibe event history", events.length ? `<div class="bp-vibe-events">${events.map((e) => `<div><span><b>${esc(vibeEventLabels[e.kind] ?? "Vibe update")}</b><small>${esc(e.date ?? `Season ${e.season} · Week ${e.round + 1}`)}</small></span><strong>${e.adjustment === undefined ? "Unrecorded" : `${e.adjustment > 0 ? "+" : ""}${e.adjustment}`}</strong><span>${e.after === undefined ? "Historical value unavailable" : `${e.after}/15 · ${vibeLabel({ score: e.after, events: [] })}`}</span></div>`).join("")}</div>` : "<p>No Vibe adjustments recorded yet.</p>")}`;
  }

  function render(focus?: string) {
    dialog.querySelector(".bp-tabs")!.innerHTML =
      menuBumper("previous", "Previous player tab", 'data-profile="previous"') +
      tabs
        .map(
          (label, i) =>
            `<button data-profile="tab" data-value="${i}" aria-current="${activeTab === i ? "page" : "false"}">${label}</button>`,
        )
        .join("") +
      menuBumper("next", "Next player tab", 'data-profile="next"');
    dialog.querySelector<HTMLElement>(".bp-subtab-hint")!.hidden =
      activeTab !== 1;
    body.innerHTML = [overview, attributes, history, vibe][activeTab]();
    body.scrollTop = 0;
    if (focus)
      dialog.querySelector<HTMLElement>(focus)?.focus({ preventScroll: true });
  }
  function switchTab(step: number) {
    activeTab = (activeTab + step + tabs.length) % tabs.length;
    render(`[data-profile="tab"][data-value="${activeTab}"]`);
  }
  function switchAttribute(step: number) {
    if (activeTab !== 1) return;
    attribute =
      ratingLabels[
        (ratingLabels.indexOf(attribute) + step + ratingLabels.length) %
          ratingLabels.length
      ];
    selectedPoint = -1;
    render(`[data-profile="stat"][data-value="${attribute}"]`);
    dialog
      .querySelector(`[data-profile="stat"][data-value="${attribute}"]`)
      ?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }
  function back() {
    if (activeTab === 2 && selectedMatch) {
      selectedMatch = undefined;
      render('[data-profile="match"]');
    } else dialog.close();
  }
  dialog.addEventListener("profile-tab", (event) =>
    switchTab((event as CustomEvent<number>).detail),
  );
  dialog.addEventListener("profile-subtab", (event) =>
    switchAttribute((event as CustomEvent<number>).detail),
  );
  dialog.addEventListener("profile-back", back);
  dialog.addEventListener("cancel", (event) => {
    event.preventDefault();
    back();
  });
  dialog.addEventListener("keydown", (event) => {
    if (event.key === "[" || event.key === "]") {
      event.preventDefault();
      event.stopPropagation();
      switchTab(event.key === "[" ? -1 : 1);
    }
    if (event.key.toLowerCase() === "q" || event.key.toLowerCase() === "e") {
      event.preventDefault();
      event.stopPropagation();
      switchAttribute(event.key.toLowerCase() === "q" ? -1 : 1);
    }
    if (event.key === "PageUp" || event.key === "PageDown") {
      event.preventDefault();
      event.stopPropagation();
      body.scrollBy(
        0,
        body.clientHeight * 0.8 * (event.key === "PageUp" ? -1 : 1),
      );
    }
  });
  dialog.addEventListener("click", (event) => {
    const button = (event.target as Element).closest<HTMLElement>(
      "[data-profile]",
    );
    if (!button) return;
    event.stopPropagation();
    const action = button.dataset.profile,
      value = button.dataset.value!;
    if (action === "back") {
      back();
      return;
    }
    if (action === "previous" || action === "next") {
      switchTab(action === "previous" ? -1 : 1);
      return;
    }
    if (action === "previous-stat" || action === "next-stat") {
      switchAttribute(action === "previous-stat" ? -1 : 1);
      return;
    }
    if (action === "messages" || action === "practice") {
      dialog.close();
      options.onNavigate(action === "messages" ? "Messages" : "Practice", id);
      return;
    }
    let focus: string | undefined;
    if (action === "tab") {
      activeTab = Number(value);
      focus = `[data-profile="tab"][data-value="${value}"]`;
    }
    if (action === "concerns") activeTab = 3;
    if (action === "stat" || action === "attribute") {
      attribute = value as Attribute;
      selectedPoint = -1;
      activeTab = 1;
      focus = `[data-profile="stat"][data-value="${value}"]`;
    }
    if (action === "range") {
      seasonOnly = value === "season";
      selectedPoint = -1;
      focus = `[data-profile="range"][data-value="${value}"]`;
    }
    if (action === "point") {
      selectedPoint = Number(value);
      focus = `[data-profile="point"][data-value="${value}"]`;
    }
    if (action === "match") {
      selectedMatch = value;
      activeTab = 2;
      focus = '[data-profile="match-list"]';
    }
    if (action === "match-list") {
      const previous = selectedMatch;
      selectedMatch = undefined;
      focus = `[data-profile="match"][data-value="${previous}"]`;
    }
    const scroll = body.scrollTop;
    render(focus);
    if (action === "point") body.scrollTop = scroll;
  });
  dialog.onclose = () => {
    dialog.remove();
    options.onClose();
  };
  render();
  shell.append(dialog);
  dialog.showModal();
  dialog.querySelector<HTMLElement>('[data-profile="tab"]')?.focus();
  return dialog;
}
