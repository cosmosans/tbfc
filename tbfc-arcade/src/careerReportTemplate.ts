import { matchHighlights } from "./careerHighlights";
import type { Report } from "./careerSeason";
import ratingStar from "./art/career-rating-star.svg?url";
import ratingHalfStar from "./art/career-rating-half-star.svg?url";

// All report values are text. Escape them before placing them in the HTML template.
const text = (value: unknown) =>
  String(value ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[c]!,
  );
const feedbackList = (items: string[]) =>
  `<ul class="cr-report-feedback-text cr-report-feedback-list" role="list">${items
    .flatMap((item) => item.trim().split(/(?<=[.!?])\s+(?=[A-Z])/u))
    .filter(Boolean)
    .slice(0, 3)
    .map((item) => `<li>${text(item)}</li>`)
    .join("")}</ul>`;
const key = (label: string) =>
  label
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/-$/, "");

/** Display order for statistics. Keys match saved report data. */
export const reportStatOrder = [
  "Goals",
  "Assists",
  "Own goals",
  "Passes attempted",
  "Passes completed",
  "Interceptions",
  "Perfect passes",
  "Passing accuracy",
  "Chances created",
  "Tackles",
  "Fouls",
  "Fouls drawn",
  "Yellow cards",
  "Shots",
  "Shots on target",
  "Distance (metres)",
  "Minutes",
];

export function reportStatTemplate(label: string, value: number | null) {
  const id = key(label);
  const displayLabels: Record<string, string> = {
    "Distance (metres)": "Distance (Miles)",
    Fouls: "Fouls Committed",
    "Passes attempted": "Attempted",
    "Passes completed": "Completed",
    Interceptions: "Interceptions",
    "Passing accuracy": "Accuracy",
    "Shot accuracy": "Accuracy",
  };
  const title =
    displayLabels[label] ?? label.replace(/\b[a-z]/g, (c) => c.toUpperCase());
  const display =
    value === null
      ? "N/A"
      : label === "Distance (metres)"
        ? (value / 1609.344).toFixed(2)
        : `${value}${label === "Passing accuracy" || label === "Shot accuracy" ? "%" : ""}`;
  return `
    <div class="cr-report-stat cr-report-stat--${id}${value != null && value !== 0 ? " cr-report-stat--nonzero" : ""}" data-stat="${id}">
      <span class="cr-report-stat-label">${text(title)}</span>
      <b class="cr-report-stat-value">${text(display)}</b>
    </div>`;
}

export function reportRatingTemplate(stars: number | null, label = "") {
  if (stars === null) return "";
  return `
  <h3>Match Rating</h3>
    <div class="cr-report-rating" role="img" aria-label="Match rating: ${stars} out of 5 stars${label ? ": " + text(label) : ""}">
      <span class="cr-report-stars" aria-hidden="true">
        ${Array.from(
          { length: 5 },
          (_, i) => `
          <span class="cr-report-star">
            <img class="cr-star-empty" src="${ratingStar}" alt="">
            ${
              stars >= i + 1
                ? `<img class="cr-star-filled" src="${ratingStar}" alt="">`
                : stars >= i + 0.5
                  ? `<img class="cr-star-half" src="${ratingHalfStar}" alt="">`
                  : ""
            }
          </span>`,
        ).join("")}
      </span>

      <div style="display:flex; align-items:center; position: relative; top: 5px;">
        <span class="cr-report-rating-value" aria-hidden="true">${stars.toFixed(1)}</span>
        <span class="cr-report-rating-label">${text(label)}</span>
      </div>
    </div>`;
}

export function reportEventTemplate(
  event: NonNullable<Report["individual"]>["events"][number],
) {
  const icon =
    event.kind === "Assist"
      ? "assist"
      : event.kind === "Yellow card"
        ? "yellow"
        : "goal";
  return `
    <li class="cr-report-event cr-report-event--${key(event.kind)}">
      <time class="cr-report-event-minute">${text(event.minute)}′</time>
      <span class="cr-event-icon cr-event-icon-${icon}" aria-hidden="true"></span>
      <strong class="cr-report-event-kind">${text(event.kind)}</strong>
      ${event.related ? `<span class="cr-report-event-related">${event.kind === "Goal" ? "Assisted by" : "Goal scored by"} ${text(event.related)}</span>` : ""}
    </li>`;
}

/** Main layout: move any section or individual field below to rearrange the report. */
export function careerReportTemplate(
  latest: Report | undefined,
  player: string,
  resultDisplay = "",
  highlightsAvailable = false,
) {
  const report = latest?.individual;
  if (!latest || !report)
    return `
    <section class="cr-panel cr-full-report">
      <h2 class="cr-report-title">Last Match Report</h2>
      <p class="cr-report-empty">Your first finalized match report will appear here.</p>
    </section>`;

  // Named display variables: formatting only; source career/audit data stays unchanged.
  const fullySimulated =
    (latest.mode === "sim" || latest.simulated) &&
    (latest.simulatedFrom === undefined || latest.simulatedFrom === 0);
  const matchday = latest.context?.matchday ?? "—";
  const opponent = latest.context?.opponent ?? "Opponent";
  const date = latest.context?.date ?? "";
  const score = latest.score.join(" – ");
  const result =
    latest.score[0] > latest.score[1]
      ? "Win"
      : latest.score[0] < latest.score[1]
        ? "Loss"
        : "Draw";
  const overall = report.overall ?? report.feedback[0] ?? "";
  const highlights =
    report.highlights ??
    matchHighlights(report.fixtureId, report.stats, report.events);
  const opportunities = report.opportunities ?? report.feedback[1] ?? "";
  const position = report.position;
  const performance = report.label;
  const mode =
    latest.mode === "burner"
      ? "Play as Burner"
      : latest.mode === "team"
        ? "Play as Team"
        : "Simulated Match";
  const shots = report.stats.Shots;
  const onTarget = report.stats["Shots on target"];
  const stats = {
    ...report.stats,
    "Shot accuracy":
      shots == null || onTarget == null
        ? null
        : shots > 0
          ? Math.round((onTarget / shots) * 100)
          : 0,
  };
  const attacking = {
    title: "Shooting",
    labels: [
      "Goals",
      "Assists",
      "Shots",
      "Shots on target",
      "Shot accuracy",
      "Own goals",
    ],
  };
  const passing = {
    title: "Passing",
    labels: [
      "Passes attempted",
      "Passes completed",
      "Interceptions",
      "Perfect passes",
      "Passing accuracy",
      "Chances created",
    ],
  };
  const defending = {
    title: "Defending",
    labels: [
      "Tackles",
      "Fouls",
      "Fouls drawn",
      "Yellow cards",
      "Distance (metres)",
      "Minutes",
    ],
  };
  const groups =
    position === "Defender" || position === "Goalkeeper"
      ? [defending, passing, attacking]
      : [attacking, passing, defending];

  return `
    <section class="cr-panel cr-full-report">
      <h2 class="cr-report-title">Last Match Report</h2>
      <header class="cr-report-header">
        <p class="cr-report-matchday">
          <span>Matchday ${text(matchday)}</span>
          <span class="cr-report-mode">${mode}</span>
          ${latest.simulatedFrom !== undefined ? `<span class="cr-report-simulated-from">Simulated from ${Math.floor(latest.simulatedFrom)}′</span>` : ""}
          ${!latest.played.includes(player) ? '<span class="cr-report-did-not-play">Did Not Play</span>' : ""}
        </p>
        ${
          resultDisplay
            ? `<div class="cr-report-result-display">${resultDisplay}</div>`
            : `
        <p class="cr-report-fixture">
           <span class="cr-report-opponent">${text(opponent)}</span>
          <span class="cr-report-date">${text(date)}</span>
          <span class="cr-report-score">${text(score)}</span>
          <span class="cr-report-result cr-report-result--${result.toLowerCase()}">${result}</span>
        </p>
        `
        }
      </header>

      ${
        fullySimulated
          ? ""
          : `
      <div class="cr-report-body">
        <section class="cr-report-feedback-section-star-rating">
          ${reportRatingTemplate(report.stars, performance)}
          <p class="cr-report-overall">${text(overall)}</p>
        </section>

      <div class="cr-report-stat-groups-container">
        ${groups
          .map(
            (group) =>
              `<section class="cr-report-stat-group"><h3>${group.title}</h3><div class="cr-report-stats">${[
                ...group.labels,
              ]
                .sort(
                  (a, b) =>
                    Number(stats[b] != null && stats[b] !== 0) -
                    Number(stats[a] != null && stats[a] !== 0),
                )
                .map((label) => reportStatTemplate(label, stats[label] ?? null))
                .join("")}</div></section>`,
          )
          .join("")}
      </div>

        ${highlightsAvailable ? '<div class="cr-report-highlights"><button data-action="watch-career-highlights">Watch Highlights</button></div>' : ""}
        <div class="cr-report-feedback-row">
          <section class="cr-report-feedback-section cr-report-feedback--positive">
            <h3 class="cr-report-feedback-title">What Went Well</h3>
            ${feedbackList(highlights.length ? highlights : ["The Captain couldn't identify any specific standout moments during your playtime."])}
          </section>
          <section class="cr-report-feedback-section cr-report-feedback--opportunity">
            <h3 class="cr-report-feedback-title">Development Opportunity</h3>
            ${feedbackList([opportunities])}
          </section>
        </div>
        ${
          report.events.length
            ? `<section class="cr-report-events">
          <h3 class="cr-report-events-title">Your Match Events</h3>
          <ol class="cr-individual-events" aria-label="Your match events">${report.events.map(reportEventTemplate).join("")}</ol>
        </section>`
            : ""
        }
        <p class="cr-report-coverage">Goals, assists and events cover the whole fixture. Other statistics and the performance rating cover the played portion; Zero values remain visible; unavailable statistics are marked N/A. Automatic development only credits your human-controlled actions.</p>
      </div>
      `
      }

    </section>`;
}
