import type { Career } from "./careerSeason.ts";

export const careerStadiumNames = {
  school: "Grant Park",
  westend: "West End",
  southside: "Old 4th Ward",
  mill: "Cabbagetown",
  eastside: "Kirkwood",
  topdeck: "Midtown",
} as const;
export type CareerStadium = keyof typeof careerStadiumNames;

/** Six fields, with repeat pairs at weeks 1/4 and 5/8. Independent of weather and gameplay RNG. */
export function seasonStadiums(
  id: string,
  season: number,
  previous?: CareerStadium,
): CareerStadium[] {
  let state = 2166136261;
  for (const ch of `${id}:${season}:stadiums`)
    state = Math.imul(state ^ ch.charCodeAt(0), 16777619) >>> 0;
  const fields = Object.keys(careerStadiumNames) as CareerStadium[];
  for (let i = fields.length - 1; i > 0; i--) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    const j = Math.floor((state / 4294967296) * (i + 1));
    [fields[i], fields[j]] = [fields[j], fields[i]];
  }
  if (fields[0] === previous) [fields[0], fields[1]] = [fields[1], fields[0]];
  return [
    fields[0],
    fields[1],
    fields[2],
    fields[0],
    fields[3],
    fields[4],
    fields[5],
    fields[3],
  ];
}
export function careerStadium(c: Career): CareerStadium {
  c.seasonStadiums ??= seasonStadiums(
    c.id,
    c.season,
    c.history.at(-1)?.reports.at(-1)?.stadium,
  );
  return c.seasonStadiums[c.round];
}
