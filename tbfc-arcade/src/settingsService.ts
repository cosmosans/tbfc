import { defaultSettingsValues, normalizeSettings, settingsDefinitions, settingsEvent, settingsStorageKey, type SettingId, type SettingsValues, type SettingsCategory } from './settingsRegistry.ts';
let values = defaultSettingsValues();
try { values = normalizeSettings(JSON.parse(localStorage.getItem(settingsStorageKey) || 'null')); } catch {}
export function setting<K extends SettingId>(key: K): SettingsValues[K] { return values[key]; }
export function setSetting<K extends SettingId>(key: K, value: SettingsValues[K]) {
  values = normalizeSettings({version:1,values:{...values,[key]:value}});
  let saved = true;
  try { localStorage.setItem(settingsStorageKey,JSON.stringify({version:1,values})); } catch { saved = false; }
  window.dispatchEvent(new CustomEvent(settingsEvent,{detail:values}));
  document.querySelectorAll<HTMLIFrameElement>('.menu-broadcast').forEach(f=>f.contentWindow?.postMessage({type:settingsEvent,values},location.origin));
  return saved;
}
export function resetSettings(category?: SettingsCategory) {
  for (const key of Object.keys(settingsDefinitions) as SettingId[]) if (!category || settingsDefinitions[key].category===category) setSetting(key,settingsDefinitions[key].default);
}
window.addEventListener('storage',event=>{ if(event.key===settingsStorageKey || event.key===null) { try { values=normalizeSettings(JSON.parse(localStorage.getItem(settingsStorageKey)||'null')); } catch { values=defaultSettingsValues(); } } });
window.addEventListener('message',event=>{ if(event.origin===location.origin && event.source===window.parent && event.data?.type===settingsEvent) values=normalizeSettings({version:1,values:event.data.values}); });
