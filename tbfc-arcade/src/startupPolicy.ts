/** Mode transitions reload play.html too; only a fresh launch gets the ident. */
export function shouldPlayStudioIdent(search: string, state: Record<string, unknown> | null) {
  if (new URLSearchParams(search).get('broadcast') === '1') return false;
  return !state || !(
    state.menuReturnLoading || state.careerReturnLoading || state.arcadeMenu ||
    state.arcadeCareer !== undefined || state.careerLaunch || state.streetRematch ||
    state.kickoffMenu || state.practiceMenu || state.houseEdit
  );
}
