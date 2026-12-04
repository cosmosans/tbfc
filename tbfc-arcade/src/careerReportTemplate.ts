import type { Report } from "./careerSeason";
import ratingStar from "./art/career-rating-star.png?url";
import ratingHalfStar from "./art/career-rating-half-star.png?url";

// All report values are text. Escape them before placing them in the HTML template.
const text = (value: unknown) => String(value ?? "").replace(/[&<>"']/g, c => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
})[c]!);
const key = (label: string) => label.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/-$/, "");

/** Reorder this list to change the stat-card order. Keys match saved report data. */
export const reportStatOrder = [
  "Goals", "Assists", "Own goals", "Passes attempted", "Passes completed",
  "Perfect passes", "Passing accuracy", "Chances created", "Tackles", "Fouls",
  "Yellow cards", "Shots", "Shots on target", "Distance (metres)", "Minutes",
];

export function reportStatTemplate(label: string, value: number | null) {
  const id = key(label);
  const title = label === "Distance (metres)" ? "Distance (Miles)" : label.replace(/\b[a-z]/g, c => c.toUpperCase());
  const display = value === null ? "N/A" : label === "Distance (metres)"
    ? (value / 1609.344).toFixed(2) : `${value}${label === "Passing accuracy" ? "%" : ""}`;
  return `
    <div class="cr-report-stat cr-report-stat--${id}" data-stat="${id}">
      <span class="cr-report-stat-label">${text(title)}</span>
      <b class="cr-report-stat-value">${text(display)}</b>
    </div>`;
}

export function reportRatingTemplate(stars: number | null) {
  if (stars === null) return "";
  return `
    <div class="cr-report-rating" role="img" aria-label="Match rating: ${stars} out of 5 stars">
      <span class="cr-report-stars" aria-hidden="true">
        ${Array.from({length: 5}, (_, i) => `
          <span class="cr-report-star">
            <img class="cr-star-empty" src="${ratingStar}" alt="">
            ${stars >= i + 1 ? `<img class="cr-star-filled" src="${ratingStar}" alt="">`
              : stars >= i + .5 ? `<img class="cr-star-half" src="${ratingHalfStar}" alt="">` : ""}
          </span>`).join("")}
      </span>
      <strong class="cr-report-rating-value" aria-hidden="true">${stars.toFixed(1)} <small class="cr-report-rating-max">/ 5</small></strong>
    </div>`;
}

export function reportEventTemplate(event: NonNullable<Report["individual"]>["events"][number]) {
  const icon = event.kind === "Assist" ? "assist" : event.kind === "Yellow card" ? "yellow" : "goal";
  return `
    <li class="cr-report-event cr-report-event--${key(event.kind)}">
      <time class="cr-report-event-minute">${text(event.minute)}′</time>
      <span class="cr-event-icon cr-event-icon-${icon}" aria-hidden="true"></span>
      <strong class="cr-report-event-kind">${text(event.kind)}</strong>
      ${event.related ? `<span class="cr-report-event-related">${event.kind === "Goal" ? "Assisted by" : "Goal scored by"} ${text(event.related)}</span>` : ""}
    </li>`;
}

/** Main layout: move any section or individual field below to rearrange the report. */
export function careerReportTemplate(latest: Report | undefined, player: string) {
  const report = latest?.individual;
  if (!latest || !report) return `
    <section class="cr-panel cr-full-report">
      <h2 class="cr-report-title">Last Match Report</h2>
      <p class="cr-report-empty">Your first finalized match report will appear here.</p>
    </section>`;

  // Named display variables: formatting only; source career/audit data stays unchanged.
  const matchday = latest.context?.matchday ?? "—";
  const opponent = latest.context?.opponent ?? "Opponent";
  const date = latest.context?.date ?? "";
  const score = latest.score.join(" – ");
  const result = latest.score[0] > latest.score[1] ? "Win" : latest.score[0] < latest.score[1] ? "Loss" : "Draw";
  const position = report.position;
  const performance = report.label;
  const mode = latest.mode === "burner" ? "Play as Burner" : latest.mode === "team" ? "Play as Team" : "Simulate Match";
  const statKeys = [...reportStatOrder.filter(label => label in report.stats),
    ...Object.keys(report.stats).filter(label => !reportStatOrder.includes(label))];

  return `
    <section class="cr-panel cr-full-report">
      <h2 class="cr-report-title">Last Match Report</h2>
      <header class="cr-report-header">
        <p class="cr-report-fixture">
          <span class="cr-report-matchday">Matchday ${text(matchday)}</span>
          <span class="cr-report-opponent">${text(opponent)}</span>
          <span class="cr-report-date">${text(date)}</span>
          <span class="cr-report-score">${text(score)}</span>
          <span class="cr-report-result cr-report-result--${result.toLowerCase()}">${result}</span>
        </p>
        <p class="cr-report-summary">
          <span class="cr-report-position">${text(position)}</span>
          <span class="cr-report-performance">${text(performance)}</span>
          <span class="cr-report-mode">${mode}</span>
          ${latest.simulatedFrom !== undefined ? `<span class="cr-report-simulated-from">Simulated from ${Math.floor(latest.simulatedFrom)}′</span>` : ""}
          ${!latest.played.includes(player) ? '<span class="cr-report-did-not-play">Did Not Play</span>' : ""}
        </p>
        ${reportRatingTemplate(report.stars)}
      </header>
      <p class="cr-report-coverage">Goals, assists and events cover the whole fixture. Other statistics and the performance rating cover the played portion; unavailable statistics show N/A. Automatic development only credits your human-controlled actions.</p>
      <div class="cr-report-stats">
        ${statKeys.map(label => reportStatTemplate(label, report.stats[label])).join("")}
      </div>
      <section class="cr-report-events">
        <h3 class="cr-report-events-title">Your Match Events</h3>
        ${report.events.length ? `<ol class="cr-individual-events" aria-label="Your match events">${report.events.map(reportEventTemplate).join("")}</ol>` : '<p class="cr-report-events-empty">No individual events recorded.</p>'}
      </section>
      <div class="cr-report-feedback">
        ${report.feedback.map((line, i) => `
          <section class="cr-report-feedback-section cr-report-feedback--${i === 0 ? "positive" : "opportunity"}">
            <h3 class="cr-report-feedback-title">${i === 0 ? "What Went Well" : "Development Opportunity"}</h3>
            <p class="cr-report-feedback-text">${text(line)}</p>
          </section>`).join("")}
      </div>
    </section>`;
}
