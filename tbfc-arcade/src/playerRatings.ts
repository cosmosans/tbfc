export const ratingLabels = ['Passing', 'Pace', 'Tackling', 'Finishing', 'Dribbling', 'Stamina'] as const
type Ratings = readonly [number, number, number, number, number, number]

// Matchday design ratings, keyed by shirt number so display-name changes are safe.
export const playerRatings: Partial<Record<number, Ratings>> = {
  1: [78, 82, 92, 76, 79, 80],
  3: [83, 79, 88, 78, 81, 92],
  4: [79, 73, 85, 72, 76, 81],
  5: [86, 83, 82, 80, 84, 78],
  6: [83, 83, 90, 89, 84, 95],
  7: [88, 78, 84, 81, 83, 76],
  8: [79, 75, 82, 86, 79, 80],
  9: [80, 89, 88, 75, 82, 86],
  10: [90, 94, 76, 88, 91, 96],
  11: [80, 78, 79, 80, 79, 76],
  12: [82, 86, 79, 84, 84, 76],
  13: [89, 77, 81, 80, 83, 78],
  15: [89, 80, 81, 92, 86, 79],
  16: [79, 81, 84, 81, 80, 98],
  17: [82, 86, 79, 84, 84, 76],
  // Provisional baseline until Felipe's individual design ratings arrive.
  18: [75, 75, 75, 75, 75, 75],
  27: [93, 82, 86, 95, 90, 82],
  47: [79, 75, 85, 72, 76, 81],
}
