export const divisionLabels: Record<Division, string> = {
  beginnerLeague: "BEGINNER'S LEAGUE",
  liga404: "LIGA 404",
  terminusPremier: "TERMINUS PREMIER",
}
export const divisions = ['beginnerLeague', 'liga404', 'terminusPremier'] as const
export const selectableDivisions = divisions
export type Division = typeof divisions[number]

interface DifficultyProfile {
  label: string
  reactionDelayMs: number
  passingError: number
  shootingError: number
  laneClearance: number
  defensiveShape: number
  keeperTracking: number
}

export const profiles: Record<Division, DifficultyProfile> = {
  beginnerLeague: { label: `${divisionLabels.beginnerLeague} · Learning`, reactionDelayMs: 650, passingError: 1.25, shootingError: 1.30, laneClearance: .35, defensiveShape: .30, keeperTracking: .25 },
  liga404: { label: `${divisionLabels.liga404} · Recreational (Recommended)`, reactionDelayMs: 450, passingError: 1.10, shootingError: 1.15, laneClearance: .60, defensiveShape: .65, keeperTracking: .35 },
  terminusPremier: { label: `${divisionLabels.terminusPremier} · Competitive`, reactionDelayMs: 300, passingError: 1, shootingError: 1, laneClearance: .80, defensiveShape: .90, keeperTracking: .45 }
}

const preferenceKey = 'tbfc.arcade.division'
export function preferredDivision(): Division {
  try {
    const saved = localStorage.getItem(preferenceKey)
    return selectableDivisions.find(division => division === normalizeDivision(saved ?? "")) ?? 'liga404'
  } catch { return 'liga404' }
}

export function rememberDivision(division: Division) {
  try { localStorage.setItem(preferenceKey, division) } catch { /* Still applies to this match. */ }
}

/** Legacy names are accepted only at persistence boundaries. */
export function normalizeDivision(value: string): string {
  return ({beginners: 'beginnerLeague', d6: 'liga404', d5: 'terminusPremier', d4: 'terminusPremier'} as Record<string,string>)[value] ?? value
}
export function divisionLabel(value: string): string {
  return divisionLabels[normalizeDivision(value) as Division] ?? value
}
/** Migrate division values and dictionary keys in saved careers and season history. */
export function divisionSaveReviver(_key: string, value: unknown): unknown {
  if (typeof value === 'string') return normalizeDivision(value)
  if (value && typeof value === 'object' && !Array.isArray(value))
    return Object.fromEntries(Object.entries(value).map(([key, entry])=>[normalizeDivision(key), entry]))
  return value
}
