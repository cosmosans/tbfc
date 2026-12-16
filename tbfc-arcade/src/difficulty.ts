export const divisionLabels: Record<Division, string> = {
  beginnerLeague: "Beginner's League",
  liga404: "Liga 404",
  terminusPremier: "Terminus Premier",
};
export const divisions = [
  "beginnerLeague",
  "liga404",
  "terminusPremier",
] as const;
export const selectableDivisions = divisions;
export type Division = (typeof divisions)[number];

interface DifficultyProfile {
  label: string;
  reactionDelayMs: number;
  passingError: number;
  shootingError: number;
  laneClearance: number;
  defensiveShape: number;
  keeperTracking: number;
}

export const profiles: Record<Division, DifficultyProfile> = {
  beginnerLeague: {
    label: `${divisionLabels.beginnerLeague} · Learning`,
    reactionDelayMs: 650,
    passingError: 1.25,
    shootingError: 1.3,
    laneClearance: 0.35,
    defensiveShape: 0.3,
    keeperTracking: 0.25,
  },
  liga404: {
    label: `${divisionLabels.liga404} · Recreational (Recommended)`,
    reactionDelayMs: 450,
    passingError: 1.1,
    shootingError: 1.15,
    laneClearance: 0.6,
    defensiveShape: 0.65,
    keeperTracking: 0.35,
  },
  terminusPremier: {
    label: `${divisionLabels.terminusPremier} · Competitive`,
    reactionDelayMs: 300,
    passingError: 1,
    shootingError: 1,
    laneClearance: 0.8,
    defensiveShape: 0.9,
    keeperTracking: 0.45,
  },
};

const preferenceKey = "tbfc.arcade.division";
export function preferredDivision(): Division {
  try {
    const saved = localStorage.getItem(preferenceKey);
    return (
      selectableDivisions.find(
        (division) => division === normalizeDivision(saved ?? ""),
      ) ?? "liga404"
    );
  } catch {
    return "liga404";
  }
}

export function rememberDivision(division: Division) {
  try {
    localStorage.setItem(preferenceKey, division);
  } catch {
    /* Still applies to this match. */
  }
}

/** Legacy names are accepted only at persistence boundaries. */
export function normalizeDivision(value: string): string {
  return (
    (
      {
        beginners: "beginnerLeague",
        d6: "liga404",
        d5: "terminusPremier",
        d4: "terminusPremier",
      } as Record<string, string>
    )[value] ?? value
  );
}
export function divisionLabel(value: string): string {
  return divisionLabels[normalizeDivision(value) as Division] ?? value;
}
/** Migrate division values and dictionary keys in saved careers and season history. */
export function divisionSaveReviver(_key: string, value: unknown): unknown {
  if (typeof value === "string") return normalizeDivision(value);
  if (value && typeof value === "object" && !Array.isArray(value))
    return Object.fromEntries(
      Object.entries(value).map(([key, entry]) => [
        normalizeDivision(key),
        entry,
      ]),
    );
  return value;
}
