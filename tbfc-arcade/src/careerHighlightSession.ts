import type {Career} from './careerSeason.ts';

// Deliberately session-only for the first pass: no scene objects enter career JSON.
type Package = {careerId:string;season:number;reportNumber:number;play:()=>Promise<void>;dispose:()=>void};
let retained:Package|undefined;
export function retainCareerHighlights(value:Package) {
  retained?.dispose();
  retained=value;
}
export function hasCareerHighlights(c:Career) {
  const season=c.reports.length?c:c.history.at(-1);
  return !!retained && retained.careerId===c.id && retained.season===season?.season && retained.reportNumber===season?.reports.length;
}
export async function watchCareerHighlights(c:Career) {
  if(hasCareerHighlights(c)) await retained!.play();
}
export function clearCareerHighlights(c?:Career) {
  if(!retained || (c && retained.careerId!==c.id))return;
  const previous=retained;retained=undefined;previous.dispose();
}
