// Shared playable roster for team selection and collection challenges.
export const playableClubNames: readonly string[] = [
  "Turf Burners FC",
  "Fleet Feet FC",
  "One Kick Wonders",
  "Goal Dancers FC",
  "Inter Your Mom",
  "Whiff City FC",
  "Trash Pandas FC",
  "Shooting Stars FC",
  "Orange Slices",
  "Onsider Trading FC",
  "Barely United",
  "Atlético Espresso",
  "Grass Assassins",
  "Net Six & Chill",
  "Crossbar Cowboys",
  "Goal Diggers",
  "Cleatwood Mac",
  "Sweeper Creepers FC"
];

export const rivalClubNames = playableClubNames.filter(name=>name!=='Turf Burners FC');
