/** Browser-supported preferences; progression is deliberately outside this schema. */
export const settingsCategories = ['gameplay','controls','display','graphics','audio','accessibility','system'] as const;
export type SettingsCategory = typeof settingsCategories[number];
const volume = (label:string,description:string) => ({category:'audio',label,description,default:100,values:Array.from({length:101},(_,i)=>i),labels:Array.from({length:101},(_,i)=>`${i}%`),policy:'Immediate',scope:'player'} as const);
export const settingsDefinitions = {
  masterVolume: volume('Master volume','Overall audio level. Individual channel settings are retained.'),
  musicVolume: volume('Music volume','Menu and interval music level.'),
  gameplayVolume: volume('Gameplay effects','Kicks, tackles, whistles and other match action.'),
  ambienceVolume: volume('Stadium ambience','Looping stadium crowd and introduction soundtracks.'),
  menuVolume: volume('Menu effects','Navigation, start cues and development feedback.'),
  challengeVolume: volume('Challenge sounds','Challenge completion fanfares. Tracking and unlocks continue at zero volume.'),
  celebrationVolume: volume('Celebration sounds','Goal crowd and goal fire sound effects.'),
  muteUnfocused: {category:'audio',label:'Mute when unfocused',description:'Mutes the mixer while this window is unfocused, then restores your selected levels.',default:true,values:[true,false],labels:['ON','OFF'],policy:'Immediate',scope:'player'},
  halfSpeed: {category:'gameplay',label:'Default half length',description:'Used for new match setups. Existing career match rules remain unchanged.',default:10,values:[20,10,5],labels:['2 MIN','3.5 MIN','5 MIN'],policy:'Next match',scope:'player'},
  autoReplay: {category:'gameplay',label:'Automatic goal replays',description:'Play the existing replay after a goal. Manual highlights remain available.',default:true,values:[true,false],labels:['ON','OFF'],policy:'Immediate',scope:'player'},
  celebrations: {category:'gameplay',label:'Goal celebrations',description:'Full preserves the original sequence. Short returns after four seconds; Skip advances through the normal goal transition.',default:'full',values:['full','short','skip'],labels:['FULL','SHORT','SKIP'],policy:'Immediate',scope:'player'},
  renderScale: {category:'graphics',label:'World render scale',description:'Lower resolution reduces rendering work while menus stay sharp. 16-Bit Console and Pocket Retro use their own fixed pixel resolution instead.',default:1,values:[.5,.75,1,1.25],labels:['50%','75%','100%','125%'],policy:'Immediate',scope:'device'},
  fpsCounter: {category:'display',label:'FPS counter',description:'Shows measured render frequency during gameplay. It does not change match simulation or claim GPU timing.',default:false,values:[false,true],labels:['OFF','ON'],policy:'Immediate',scope:'device'},
  enhancedBall: {category:'accessibility',label:'Enhanced ball visibility',description:'Adds a contrasting ring at the rendered ball position. Collision size and ball physics stay unchanged.',default:false,values:[false,true],labels:['OFF','ON'],policy:'Immediate',scope:'player'},
  teamSymbols: {category:'accessibility',label:'Team identification',description:'Adds circle and diamond markers for the two teams. Pocket Retro always keeps its identification symbols.',default:false,values:[false,true],labels:['STANDARD','SYMBOLS'],policy:'Immediate',scope:'player'},
} as const;
export type SettingId = keyof typeof settingsDefinitions;
export type SettingsValues = { [K in SettingId]: typeof settingsDefinitions[K]['values'][number] };
export const settingsStorageKey = 'tbfc-settings-v1';
export const settingsEvent = 'tbfc-settings-change';
export function defaultSettingsValues(): SettingsValues { return Object.fromEntries(Object.entries(settingsDefinitions).map(([key,def])=>[key,def.default])) as SettingsValues; }
export function normalizeSettings(value: unknown): SettingsValues {
  const result = defaultSettingsValues();
  if (!value || typeof value !== 'object' || (value as {version?:unknown}).version !== 1) return result;
  const values = (value as {values?:Record<string,unknown>}).values;
  for (const key of Object.keys(settingsDefinitions) as SettingId[]) {
    const v = values?.[key];
    if ((settingsDefinitions[key].values as readonly unknown[]).includes(v)) (result as Record<string,unknown>)[key] = v;
  }
  return result;
}
