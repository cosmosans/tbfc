import { clubs, clubAccent } from "./opponentSquads";
export function scoreRow(
  a: number,
  b: number,
  score: number[] | null,
  status: string,
  stage = "",
  headline = "vs",
  teams = clubs,
) {
  const club = (i: number) =>
    `<span class="lb-side" style="--team-color:${clubAccent(teams[i])}"><img src="${teams[i].crest}" alt=""><b>${teams[i].name}</b></span>`;
  return `<div class="lb-row">${club(a)}<div class="lb-score"><strong>${score ? score.join(" – ") : headline}</strong><small>${status}</small></div>${club(b)}</div>${stage ? "<small>" + stage + "</small>" : ""}`;
}
export function statRow(label: string, values: (number | string)[]) {
  const [home, away] = values.map((value) => parseFloat(String(value)));
  const gap = home - away;
  const favorable = label === "Fouls" || label === "Yellow cards" ? -gap : gap;
  const side = favorable > 0 ? "home" : "away";
  // One tick per count or percentage point; distance uses tenths of a mile.
  const units = Math.abs(gap) * (label === "Distance (mi)" ? 10 : 1);
  const bar =
    Number.isFinite(gap) && gap !== 0
      ? `<i class="stat-edge ${side}" aria-hidden="true" style="--units:${units}"></i>`
      : "";
  return `<div class="lb-stat"><b className="stat-edge-value ${side}">${values[0]}</b><span style="font-family: 'Oxanium';
    text-transform: uppercase;
    color: white;
    position: relative;
    z-index: 1;
    letter-spacing: 1px;
    font-size: .45vw;
    font-weight: bold;">${label}</span><b>${values[1]}</b>${bar}</div>`;
}
