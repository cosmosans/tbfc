import { padBadge } from "./screenUI.ts";
import { vibeMarkup } from "./captainVibe.ts";
import type { Career, Report } from "./careerSeason.ts";
import type { SquadPlayerDevelopment } from "./squadDevelopment.ts";
import { ratingLabels } from "./playerRatings.ts";

const escape = (s: string) =>
  s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll('"', "&quot;");
export function captainXpBreakdown(report?: Report) {
  const xp = report?.captainExperience;
  return xp
    ? `<div class="cc-xp-breakdown">${[
        ["Match result", xp.result],
        ["Team goals", xp.teamGoals],
        ["Attribute notches", xp.notches],
        ["Attribute upgrades", xp.attributePoints],
        ["Players improved", xp.playersImproved],
      ]
        .map(([label, value]) => `<span>${label}<b>+${value} XP</b></span>`)
        .join("")}</div>`
    : "";
}
/** Includes baseline and fractional notch progress; no fabricated pre-tracking history. */
export function growthChart(
  players: SquadPlayerDevelopment[],
  stat: number,
  tall = false,
) {
  const label = ratingLabels[stat] ?? "Passing";
  const keys = [
    ...new Set(players.flatMap((p) => p.history.map((h) => h.fixtureId))),
  ].sort((a, b) => {
    const [as, ar] = a.split(":").map(Number),
      [bs, br] = b.split(":").map(Number);
    return as - bs || ar - br;
  });
  const values = new Map(
    players.map((p) => [p.development.rosterId, p.development.start[label]]),
  );
  const average = () =>
    [...values.values()].reduce((a, b) => a + b, 0) / Math.max(1, values.size);
  const points = [
    {
      label: "Start of tracking",
      value: average(),
      season: Number(keys[0]?.split(":")[0] ?? 1),
    },
  ];
  for (const key of keys) {
    for (const p of players) {
      const h = p.history.find((h) => h.fixtureId === key),
        change = h?.changes[label];
      if (change)
        values.set(
          p.development.rosterId,
          change.after + change.progressAfter / 8,
        );
    }
    const [season, round] = key.split(":").map(Number);
    points.push({
      season,
      label: `Season ${season} · Match ${round + 1}`,
      value: average(),
    });
  }
  const low = Math.floor(Math.min(...points.map((p) => p.value))) - 1,
    high = Math.max(
      low + 3,
      Math.ceil(Math.max(...points.map((p) => p.value))) + 1,
    );
  const groups: { season: number; first: number; last: number }[] = [];
  points.forEach((point, i) => {
    const group = groups.at(-1);
    if (group?.season === point.season) group.last = i;
    else groups.push({ season: point.season, first: i, last: i });
  });
  const pointX = (i: number) => 40 + (i * 720) / Math.max(1, points.length - 1);
  const range = high - low;
  const step = range <= 6 ? 1 : range <= 12 ? 2 : range <= 30 ? 5 : 10;
  const ticks = Array.from(
    { length: Math.floor(high / step) - Math.ceil(low / step) + 1 },
    (_, i) => (Math.ceil(low / step) + i) * step,
  );
  const bottom = tall ? 780 : 160;
  const position = (i: number, value: number) =>
    `${40 + (i * 720) / Math.max(1, points.length - 1)},${bottom - ((value - low) / (high - low)) * (bottom - 30)}`;
  return `<div class="cc-growth-chart">${tall ? `<header class="cc-squad-chart-heading"><h3>${label}</h3><span>TEAMWIDE AVG RATING</span></header>` : `<p>${label} · ${players.length === 1 ? "Player" : "Roster average"} rating, including notch progress</p>`}<svg ${tall ? 'preserveAspectRatio="none"' : ""} viewBox="0 0 800 ${bottom + 30}" role="img" aria-label="${label} growth from ${points[0].value.toFixed(2)} to ${points.at(-1)!.value.toFixed(2)}">${ticks.map((value) => `<text x="0" y="${bottom - ((value - low) / (high - low)) * (bottom - 30)}" dominant-baseline="middle">${value}</text>`).join("")}<path d="M40 20 V${bottom} H780" fill="none" stroke="#766c55"/><polyline class="cc-growth-line" points="${points.map((p, i) => position(i, p.value)).join(" ")}" fill="none" stroke="var(--burner-orange)" stroke-width="4" pathLength="1"/>${points
    .map((p, i) => {
      const [x, y] = position(i, p.value).split(",");
      return `<rect x="${Number(x) - 5}" y="${Number(y) - 5}" width="10" height="10" fill="#ffc28a"><title>${p.label}: ${p.value.toFixed(2)}</title></rect>`;
    })
    .join("")}${
    tall
      ? groups
          .map((group, i) => {
            const left = i ? pointX(group.first - 0.5) : 40;
            const right =
              i < groups.length - 1 ? pointX(group.last + 0.5) : 780;
            return `${i ? `<line x1="${left}" x2="${left}" y1="20" y2="${bottom}" stroke="#766c55" stroke-width="1" opacity=".5"/>` : ""}<text class="cc-season-label" x="${(left + right) / 2}" y="${bottom + 22}" text-anchor="middle">Season ${group.season}</text>`;
          })
          .join("")
      : ""
  }</svg>${tall ? "" : `<div class="cc-chart-values">${points.map((p) => `<span tabindex="0" data-cursor-action>${p.label}<b>${p.value.toFixed(2)}</b></span>`).join("")}</div>`}${keys.length ? "" : "<p>Play a match to record the first growth snapshot.</p>"}</div>`;
}
export function teamPerformanceChart(c: Career, points: boolean, tall = false) {
  let cumulative = 0;
  const rows = c.reports.map((r, i) => {
    const result = r.pens ?? r.score;
    cumulative += result[0] > result[1] ? 3 : result[0] === result[1] ? 1 : 0;
    return {
      label: `Match ${i + 1} · ${escape(r.context?.opponent ?? "Opponent")}`,
      value: points ? cumulative : r.score[0],
      against: r.score[1],
    };
  });
  const maximum = Math.max(
    3,
    ...rows.flatMap((r) => [r.value, points ? 0 : r.against]),
  );
  const bottom = tall ? 780 : 160;
  const pos = (i: number, v: number) =>
    `${40 + (i * 720) / Math.max(1, rows.length - 1)},${bottom - (v / maximum) * (bottom - 30)}`;
  return `<div class="cc-growth-chart"><p>${points ? "Season results · Cumulative result points (win 3, draw 1)" : "Season goals · Orange: scored · Cream: conceded"}</p><svg viewBox="0 0 800 ${bottom + 30}" role="img" aria-label="${points ? "Cumulative match result points" : "Goals scored and conceded by match"}"><text x="0" y="30">${maximum}</text><text x="0" y="${bottom}">0</text><path d="M40 20 V${bottom} H780" fill="none" stroke="#766c55"/>${(points
    ? [false]
    : [false, true]
  )
    .map(
      (against) =>
        `<polyline class="cc-growth-line" points="${rows.map((r, i) => pos(i, against ? r.against : r.value)).join(" ")}" fill="none" stroke="${against ? "#ffe4bb" : "var(--burner-orange)"}" stroke-width="4" pathLength="1"/>${rows
          .map((r, i) => {
            const v = against ? r.against : r.value,
              [x, y] = pos(i, v).split(",");
            return `<rect x="${Number(x) - 5}" y="${Number(y) - 5}" width="10" height="10" fill="${against ? "#ffe4bb" : "var(--burner-orange)"}"><title>Match ${i + 1}: ${v}</title></rect>`;
          })
          .join("")}`,
    )
    .join(
      "",
    )}</svg><div class="cc-chart-values">${rows.map((r) => `<span tabindex="0" data-cursor-action>${r.label}<b>${points ? r.value + " points" : r.value + " scored · " + r.against + " conceded"}</b></span>`).join("")}</div>${rows.length ? "" : "<p>Complete a match to see team performance.</p>"}</div>`;
}
export function rosterDevelopment(
  c: Career,
  face: (name: string) => string,
  notches: (
    p: SquadPlayerDevelopment,
    label: (typeof ratingLabels)[number],
  ) => string,
  stat: number,
) {
  const players = Object.values(c.captain?.development ?? {});
  const teammates = players.filter(
    (p) => p.development.rosterId !== c.captain?.playerId,
  );
  return `<div class="cc-growth-layout"><section class="cr-panel cc-growth-graph-panel"><h2>Squad Growth</h2><div class="cc-growth-controls"><button class="cc-growth-trigger" data-action="growth-stat-${(stat + ratingLabels.length - 1) % ratingLabels.length}" aria-label="Previous graph attribute">${padBadge("LT")}</button>${ratingLabels.map((label, i) => `<button data-action="growth-stat-${i}" aria-pressed="${stat === i}">${label}</button>`).join("")}<button class="cc-growth-trigger" data-action="growth-stat-${(stat + 1) % ratingLabels.length}" aria-label="Next graph attribute">${padBadge("RT")}</button></div>${growthChart(players, stat, true)}</section><section class="cr-panel cc-growth-cards-panel" aria-label="Squad players"><div class="cc-growth-roster">${teammates.map((p) => `<button class="cc-growth-player" data-action="growth-player-${p.development.rosterId.split(":")[1]}"><span class="cr-dev-table-player">${face(p.name)}<b>${escape(p.name)}</b></span>${p.development.rosterId !== c.captain?.playerId ? vibeMarkup(c.captain?.vibes?.[p.development.rosterId], { hideCount: true }) : ""}${ratingLabels.map((label) => `<div class="cc-growth-attribute" data-growth-attribute="${label}"><span>${label}</span><b>${p.attributes[label]} <small>+${p.attributes[label] - p.development.start[label]}</small></b>${notches(p, label)}</div>`).join("")}</button>`).join("")}</div></section></div>`;
}
export function playerGrowthHistory(p: SquadPlayerDevelopment, stat: number) {
  return `${growthChart([p], stat)}<div class="cc-growth-history">${
    [...p.history]
      .reverse()
      .map(
        (h) =>
          `<section><h3>Season ${h.season} · Match ${h.round + 1} · ${escape(h.opponent)}</h3><p>${h.minutes.toFixed(1)} minutes recorded</p><table><thead><tr><th>Attribute</th><th>Rating</th><th>Notches earned</th><th>Progress</th><th>Quality</th></tr></thead><tbody>${ratingLabels
            .map((label) => {
              const x = h.changes[label],
                b = h.breakdown[label];
              return `<tr><th>${label}</th><td>${x?.before} <span class="upgrade-arrow">→</span> ${x?.after}</td><td>+${x?.earned}</td><td>${x?.progressAfter}/8</td><td>${b.quality.toFixed(2)} (${b.grade === 3 ? "Great" : b.grade === 2 ? "Good" : "Poor"})</td></tr>`;
            })
            .join("")}</tbody></table></section>`,
      )
      .join("") || "<p>No recorded match growth yet.</p>"
  }</div>`;
}

const chartObservers = new WeakMap<HTMLElement, ResizeObserver>();
export function fitSquadGraph(root: HTMLElement) {
  chartObservers.get(root)?.disconnect();
  const svg = root.querySelector<SVGSVGElement>(".cc-growth-graph-panel svg");
  if (!svg) return;
  const original = svg.innerHTML;
  const observer = new ResizeObserver(() => {
    const { width, height } = svg.getBoundingClientRect();
    if (!width || !height) return;
    svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
    svg.removeAttribute("preserveAspectRatio");
    svg.innerHTML = original;
    const scale =
      Number(
        getComputedStyle(root).getPropertyValue("--career-canvas-scale"),
      ) || 1;
    const x = (n: number) =>
      40 * scale + ((n - 40) / 740) * (width - 55 * scale);
    const y = (n: number) =>
      20 * scale + ((n - 20) / 760) * (height - 65 * scale);
    svg.querySelectorAll("text").forEach((t) => {
      if (t.classList.contains("cc-season-label")) {
        t.setAttribute("x", String(x(Number(t.getAttribute("x")))));
        t.setAttribute("y", String(height - 15 * scale));
      } else t.setAttribute("y", String(y(Number(t.getAttribute("y")))));
    });
    svg.querySelectorAll("line").forEach((l) => {
      for (const a of ["x1", "x2"])
        l.setAttribute(a, String(x(Number(l.getAttribute(a)))));
      l.setAttribute("y1", String(20 * scale));
      l.setAttribute("y2", String(height - 45 * scale));
      l.setAttribute("stroke-width", String(scale));
    });
    svg
      .querySelector("path")
      ?.setAttribute(
        "d",
        `M${40 * scale} ${20 * scale} V${height - 45 * scale} H${width - 15 * scale}`,
      );
    svg.querySelector("path")?.setAttribute("stroke-width", String(scale));
    const line = svg.querySelector("polyline");
    line?.setAttribute("stroke-width", String(4 * scale));
    if (line)
      line.setAttribute(
        "points",
        line
          .getAttribute("points")!
          .split(" ")
          .map((pair) => {
            const [a, b] = pair.split(",").map(Number);
            return `${x(a)},${y(b)}`;
          })
          .join(" "),
      );
    svg.querySelectorAll("rect").forEach((r) => {
      r.setAttribute(
        "x",
        String(x(Number(r.getAttribute("x")) + 5) - 5 * scale),
      );
      r.setAttribute(
        "y",
        String(y(Number(r.getAttribute("y")) + 5) - 5 * scale),
      );
      r.setAttribute("width", String(10 * scale));
      r.setAttribute("height", String(10 * scale));
    });
  });
  observer.observe(svg);
  chartObservers.set(root, observer);
}
