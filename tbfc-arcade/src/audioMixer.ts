import { setting } from './settingsService';
import { settingsEvent } from './settingsRegistry';
export type AudioChannel = 'musicVolume'|'gameplayVolume'|'ambienceVolume'|'menuVolume'|'challengeVolume'|'celebrationVolume';
let focused = document.hasFocus();
const subscribers = new Set<()=>void>();
const notify = () => subscribers.forEach(fn=>fn());
window.addEventListener('focus',()=>{focused=true;notify();});
window.addEventListener('blur',()=>{focused=false;notify();});
document.addEventListener('visibilitychange',notify);
window.addEventListener(settingsEvent,notify);
export function audioLevel(channel:AudioChannel) {
  return setting('muteUnfocused') && (!focused || document.hidden) ? 0 : setting('masterVolume')/100 * setting(channel)/100;
}
export function onMixerChange(listener:()=>void) {subscribers.add(listener);return ()=>subscribers.delete(listener);}
