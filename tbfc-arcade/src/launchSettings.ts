import { divisionLabel } from "./difficulty.ts";
import { settingsCategories, settingsDefinitions, type SettingId, type SettingsCategory } from './settingsRegistry';
import { setting, setSetting, resetSettings } from './settingsService';
import { readPlayerControlMode, setPlayerControlMode } from './shootingMode';
import { preferredDivision, rememberDivision, selectableDivisions } from './difficulty';
import { cameraOptions, readCamera, saveCamera, type CameraId } from './matchCamera';
import { readRenderPreferences, saveRenderPreferences, defaultRenderPreferences } from './renderModes';
import { mountRenderModeSettings, renderModeSettingsMarkup } from './renderModeSettings';
import { padBadge } from './screenUI';
import type { MenuMusic } from './menuMusic';
import css from './launchSettings.css?inline';

const categoryDescriptions: Record<SettingsCategory,string> = {
  gameplay:'Your preferred match experience. Defaults apply to new setups; existing career rules are preserved.',
  controls:'Configure each local player’s control style and inspect connected controllers. Menu controls always stay available.',
  display:'Browser display and performance information. Native desktop display options will arrive with the Electron build.',
  graphics:'Make it your arcade. Preview the actual live match and tune its presentation without changing the football.',
  audio:'Control the existing music and sound-effects channels.',
  accessibility:'Make the match easier to read. These presentation preferences do not affect physics or Challenge eligibility.',
  system:'Application information, troubleshooting and preference recovery. Career saves and Challenges are kept separately.',
};
const row = (id:string,label:string,value:string,description:string) => `<button type="button" class="settings-row" data-setting="${id}" data-description="${description}"><span>${label}</span><b>${value}</b></button>`;
const optionRow = (id:string,label:string,values:readonly string[],selected:string,description:string) => `<fieldset class="settings-options" data-description="${description}"><legend>${label}</legend><div role="radiogroup" aria-label="${label}">${values.map((value,i)=>`<button role="radio" aria-checked="${value===selected}" data-setting="${id}" data-value-index="${i}">${value}</button>`).join('')}</div><small>${description}</small></fieldset>`;
const action = (id:string,label:string,description:string) => row(id,label,'→',description);
export function launchSettingsMarkup() {
  return `<style>${css}</style><header class="settings-header"><div><small>TURF BURNERS ARCADE / YOUR GAME, YOUR WAY</small><h1 id="menu-title">Settings</h1></div><span data-settings-save>DEVICE & PLAYER PREFERENCES</span></header><nav class="settings-tabbar" aria-label="Settings navigation"><button class="settings-bumper" data-tab-step="-1" aria-label="Previous Settings category">${padBadge('LB')}</button><div class="settings-tabs" role="tablist" aria-label="Settings categories"></div><button class="settings-bumper" data-tab-step="1" aria-label="Next Settings category">${padBadge('RB')}</button></nav><section class="settings-body" role="tabpanel" id="settings-category-panel"></section><aside class="settings-help" aria-label="Setting description"><small data-help-title>MAKE IT YOUR ARCADE</small><p data-settings-help></p></aside><div class="settings-reset"><button data-setting="reset-category">Reset category</button><span data-settings-notice role="status"></span></div><section class="settings-confirm" role="alertdialog" aria-modal="true" aria-label="Confirm settings change" hidden></section>`;
}
export function mountLaunchSettings(shell:HTMLElement, music:MenuMusic, developerButton:string) {
  const tabs = shell.querySelector<HTMLElement>('.settings-tabs')!;
  const body = shell.querySelector<HTMLElement>('.settings-body')!;
  const confirm = shell.querySelector<HTMLElement>('.settings-confirm')!;
  const resize=()=>shell.style.setProperty('--settings-ui-scale',String(Math.min(2,Math.max(1,Math.min(innerWidth/1600,innerHeight/900)))));
  resize();window.addEventListener('resize',resize);
  let category:SettingsCategory = 'gameplay';
  try { const saved=localStorage.getItem('tbfc-settings-tab'); if(settingsCategories.includes(saved as SettingsCategory)) category=saved as SettingsCategory; } catch {}
  let retro:ReturnType<typeof mountRenderModeSettings>|undefined;
  let confirmAction:(()=>void)|undefined;
  let revertDisplay:(()=>void)|undefined;
  let countdown=0, timer=0;
  let disposed=false;
  let volumeEdit:{key:SettingId;initial:number;value:number}|undefined;
  let volumeTime=0, scrollTime=0;
  const help = (text:string,title='ABOUT THIS SETTING') => { shell.querySelector('[data-settings-help]')!.textContent=text; shell.querySelector('[data-help-title]')!.textContent=title; };
  const notice = (text:string) => { shell.querySelector('[data-settings-notice]')!.textContent=text; };
  function genericRows() {
    return (Object.keys(settingsDefinitions) as SettingId[]).filter(key=>settingsDefinitions[key].category===category).map(key=>{
      const def=settingsDefinitions[key]; const index=(def.values as readonly unknown[]).indexOf(setting(key));
      return key.endsWith('Volume') ? `<div class="settings-volume" role="button" tabindex="0" aria-label="Adjust ${def.label}" data-volume-box="${key}" data-cursor-action data-description="${def.description}"><span>${def.label}</span><output>${setting(key)}%</output><input aria-label="${def.label}" type="range" min="0" max="100" step="1" value="${setting(key)}" data-volume="${key}"><small>A: adjust · stick left/right · A: done · B: cancel</small></div>` : `<fieldset class="settings-options" data-description="${def.description} Applies: ${def.policy.toLowerCase()}."><legend>${def.label}</legend><div role="radiogroup" aria-label="${def.label}">${def.values.map((value,i)=>`<button role="radio" aria-checked="${value===setting(key)}" data-setting="${key}" data-value-index="${i}">${def.labels[i]}</button>`).join('')}</div><small>${def.description}</small></fieldset>`;
    }).join('');
  }
  function paint(focus=false) {
    retro?.dispose(); retro=undefined;
    tabs.innerHTML=settingsCategories.map(id=>`<button role="tab" id="settings-tab-${id}" aria-controls="settings-category-panel" aria-selected="${id===category}" data-category="${id}">${id.toUpperCase()}</button>`).join('');
    body.setAttribute('aria-labelledby',`settings-tab-${category}`);
    shell.dataset.settingsCategory=category;
    body.innerHTML=genericRows();
    if(category==='gameplay') body.insertAdjacentHTML('afterbegin',optionRow('difficulty','Default difficulty',selectableDivisions.map(divisionLabel),divisionLabel(preferredDivision()),'Used for new matches. Existing career divisions and current match rules are unchanged.')+row('camera','Preferred camera',cameraOptions.find(c=>c.id===readCamera(false))!.label,'Preferred camera for applicable new matches. Multiplayer and Player Career keep their supported camera restrictions.'));
    if(category==='controls') body.innerHTML=Array.from({length:4},(_,i)=>optionRow(`style-${i+1}`,`Player ${i+1} control style`,['ARCADE','CLASSIC / SIMULATION'],readPlayerControlMode(i+1)==='arcade'?'ARCADE':'CLASSIC / SIMULATION','Arcade uses automatic power. Classic / Simulation preserves manual timing and power. Applies when this player joins a new match.')).join('')+'<button class="settings-row" data-action="controls" data-description="View the established controller and keyboard action guide.">Controller & keyboard guide <b>→</b></button><section class="settings-input-test"><h2>Controller input test</h2><pre data-input-test></pre></section>';
    if(category==='display') body.insertAdjacentHTML('afterbegin',document.fullscreenEnabled ? action('fullscreen',document.fullscreenElement?'Leave fullscreen':'Enter fullscreen','Browser fullscreen. A 15-second confirmation restores the previous display state unless you keep the change.') : '<p class="settings-note">Fullscreen is unavailable in this browser. Window size follows your browser window.</p>');
    if(category==='graphics') {
      body.insertAdjacentHTML('beforeend','<div class="settings-retro">'+renderModeSettingsMarkup()+'</div>');
      const host=body.querySelector<HTMLElement>('.settings-retro')!;
      retro=mountRenderModeSettings(host);
      host.querySelector('.display-header')?.remove();
      host.querySelector('.display-existing')?.remove();
      host.querySelector('[data-render-comfort]')?.setAttribute('hidden','');
      host.querySelectorAll('.display-section-label').forEach((el,i)=>{if(i>0)el.remove();});
      const fixed=['console-16bit','pocket-retro'].includes(readRenderPreferences().mode);
      const scale=body.querySelector<HTMLElement>('[data-setting="renderScale"]')!.closest('fieldset')!;
      scale.disabled=fixed;
      if(fixed) scale.insertAdjacentHTML('afterend','<p class="settings-note">This retro mode uses its own pixel resolution. Your world render scale is saved for other modes.</p>');
    }
    if(category==='audio') body.insertAdjacentHTML('beforeend',row('music','Music',music.musicEnabled?'ON':'OFF','Menu and interval music. Applies immediately; your choice is saved.')+row('sound','Sound effects',music.soundEnabled?'ON':'OFF','Gameplay, stadium and menu sound effects through the existing sound channel. Applies immediately.'));
    if(category==='accessibility') { const p=readRenderPreferences(); body.insertAdjacentHTML('beforeend',row('motion','Reduce display motion',p.reducedMotion?'ON':'SYSTEM','Disables animated retro distortion and tracking lines. System reduced motion is always respected. This currently applies to display effects.')+row('noise','Reduce display noise',p.reducedFlashing?'ON':'OFF','Disables retro grain and tracking sweeps. This currently applies to retro display effects.')); }
    if(category==='system') body.innerHTML='<section class="settings-info"><h2>TBFC Arcade · Browser build</h2><p>Three.js WebGL renderer · Device-local preferences</p><p>Career progression and Challenges are separate from settings resets.</p></section>'+action('diagnostics','Copy diagnostics','Copies browser, viewport and selected presentation settings. Does not include career saves or player data.')+action('safe','Restore safe graphics','Returns to Clean at 100% world render scale and disables the FPS overlay.')+action('reset-all','Reset all supported settings','Resets the settings available on this screen. Career saves, attributes, XP and Challenges are never deleted.')+developerButton+'<button class="settings-row" data-action="changeLog">Change log <b>→</b></button>';
    help(categoryDescriptions[category],category.toUpperCase());
    body.scrollTop=0;
    tabs.querySelector('[aria-selected="true"]')?.scrollIntoView({block:'nearest',inline:'nearest'});
    if(focus) (body.querySelector<HTMLButtonElement>('button:enabled') ?? tabs.querySelector<HTMLButtonElement>('[aria-selected="true"]'))?.focus({preventScroll:true});
    updateInput();
  }
  function dismiss() { if(volumeEdit){setSetting(volumeEdit.key,volumeEdit.initial as never);volumeEdit=undefined;paint(true);notice('Volume adjustment cancelled.');return true;} if(confirm.hidden)return false; clearInterval(timer); const revert=revertDisplay; revertDisplay=undefined; revert?.(); confirmAction=undefined; confirm.hidden=true; body.inert=false; tabs.parentElement!.inert=false; if(!disposed)paint(true); return true; }
  function ask(text:string,run:()=>void) {
    confirmAction=run; confirm.hidden=false; body.inert=true; tabs.parentElement!.inert=true;
    confirm.innerHTML=`<h2>Confirm change</h2><p>${text}</p><button data-setting="cancel">Cancel</button><button data-setting="confirm">Confirm</button>`;
    confirm.querySelector<HTMLButtonElement>('button')!.focus();
  }
  function reset(categoryToReset?:SettingsCategory) {
    resetSettings(categoryToReset);
    if(!categoryToReset||categoryToReset==='gameplay') { rememberDivision('liga404');saveCamera('sideline'); }
    if(!categoryToReset||categoryToReset==='controls') for(let i=1;i<=4;i++)setPlayerControlMode(i,'arcade');
    if(!categoryToReset) saveRenderPreferences(defaultRenderPreferences());
    else if(categoryToReset==='graphics') {const p=readRenderPreferences();saveRenderPreferences({...p,mode:'clean',intensity:.7,overrides:{}});}
    else if(categoryToReset==='accessibility') {const p=readRenderPreferences();saveRenderPreferences({...p,reducedMotion:false,reducedFlashing:false});}
    if(!categoryToReset||categoryToReset==='audio'){if(!music.musicEnabled)music.toggleMusic();if(!music.soundEnabled)music.toggleSound();}
    notice('Preferences reset. Progression preserved.');
  }
  async function change(id:string,direction=1,valueIndex?:number) {
    const cycle=<T,>(options:readonly T[],current:T)=>options[(options.indexOf(current)+direction+options.length)%options.length];
    if(id==='cancel'){dismiss();return;}
    if(id==='confirm'){const run=confirmAction;revertDisplay=undefined;dismiss();run?.();paint(true);return;}
    if(!confirm.hidden)return;
    if(id in settingsDefinitions){const key=id as SettingId; const def=settingsDefinitions[key]; const saved=setSetting(key,(valueIndex===undefined?cycle(def.values as readonly SettingsValuesUnion[],setting(key)):def.values[valueIndex]) as never);notice(saved?'Saved':'Storage unavailable · applied for this session');}
    else if(id==='difficulty')rememberDivision(valueIndex===undefined?cycle(selectableDivisions,preferredDivision()):selectableDivisions[valueIndex]);
    else if(id==='camera')saveCamera(cycle(cameraOptions.filter(c=>c.id!=='spectator').map(c=>c.id),readCamera(false)) as CameraId);
    else if(id.startsWith('style-')){const i=Number(id.slice(6));setPlayerControlMode(i,valueIndex===undefined?(readPlayerControlMode(i)==='arcade'?'simulation':'arcade'):(valueIndex===0?'arcade':'simulation'));}
    else if(id==='music')music.toggleMusic();
    else if(id==='sound')music.toggleSound();
    else if(id==='motion'||id==='noise'){const p=readRenderPreferences();const key=id==='motion'?'reducedMotion':'reducedFlashing';saveRenderPreferences({...p,[key]:!p[key]});}
    else if(id==='reset-category'||id==='reset-all'){ask(`Restore ${id==='reset-all'?'all supported preferences':category+' preferences'} to defaults? Career saves and Challenges will be preserved.`,()=>reset(id==='reset-all'?undefined:category));return;}
    else if(id==='safe'){setSetting('renderScale',1);setSetting('fpsCounter',false);saveRenderPreferences({...readRenderPreferences(),mode:'clean'});notice('Safe graphics restored.');}
    else if(id==='diagnostics'){try {await navigator.clipboard.writeText(JSON.stringify({app:'TBFC Arcade',platform:'browser',userAgent:navigator.userAgent,viewport:[innerWidth,innerHeight],dpr:devicePixelRatio,renderMode:readRenderPreferences().mode,renderScale:setting('renderScale')},null,2));notice('Diagnostics copied.');}catch{notice('Clipboard unavailable in this browser.');}return;}
    else if(id==='fullscreen') {
      const previous=!!document.fullscreenElement;
      try {if(previous)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}
      catch{notice('Fullscreen was not available.');return;}
      const revert=()=>{if(previous&&!document.fullscreenElement)void document.documentElement.requestFullscreen().catch(()=>notice('Use your browser fullscreen control to restore the previous state.'));else if(!previous&&document.fullscreenElement)void document.exitFullscreen().catch(()=>{});};
      if(disposed){revert();return;}
      ask('Keep this display change? Reverting in 15 seconds.',()=>notice('Display change kept.'));
      revertDisplay=revert;countdown=15;timer=window.setInterval(()=>{countdown--;confirm.querySelector('p')!.textContent=`Keep this display change? Reverting in ${countdown} seconds.`;if(countdown<=0)dismiss();},1000);return;
    } else return;
    paint();body.querySelector<HTMLButtonElement>(`[data-setting="${id}"]`)?.focus({preventScroll:true});
  }
  type SettingsValuesUnion=string|number|boolean;
  const click=(event:MouseEvent)=>{const el=(event.target as HTMLElement).closest<HTMLElement>('[data-setting],[data-category],[data-tab-step],[data-volume-box]');if(!el)return;event.stopPropagation();if(el.dataset.volumeBox){if((event.target as HTMLElement).matches('input'))return;beginVolume(el.dataset.volumeBox as SettingId);return;}if(el.dataset.tabStep){step(Number(el.dataset.tabStep));return;}if(el.dataset.category){if(!confirm.hidden)return;category=el.dataset.category as SettingsCategory;rememberTab();paint(true);}else void change(el.dataset.setting!,1,el.dataset.valueIndex===undefined?undefined:Number(el.dataset.valueIndex));};
  const describe=(event:Event)=>{const el=(event.target as HTMLElement).closest<HTMLElement>('[data-description],[data-render-action]');if(el?.dataset.description)help(el.dataset.description);else if(el?.dataset.renderAction)help(el.getAttribute('aria-label') || `${el.textContent?.trim()}. Changes apply immediately to the live match preview.`,'GRAPHICS / LIVE PREVIEW');};
  function rememberTab(){try{localStorage.setItem('tbfc-settings-tab',category);}catch{}}
  function step(direction:number){if(!confirm.hidden)return;volumeEdit=undefined;category=settingsCategories[(settingsCategories.indexOf(category)+direction+settingsCategories.length)%settingsCategories.length];rememberTab();paint(true);}
  const keys=(event:KeyboardEvent)=>{const box=(event.target as HTMLElement).closest<HTMLElement>('[data-volume-box]');if(box&&event.target===box&&['Enter',' '].includes(event.key)){event.preventDefault();beginVolume(box.dataset.volumeBox as SettingId);return;}if(['[',']','PageUp','PageDown'].includes(event.key)){event.preventDefault();event.stopPropagation();step(event.key==='['||event.key==='PageUp'?-1:1);}};
  const renderChanged=()=>{if(category!=='graphics')return;const fixed=['console-16bit','pocket-retro'].includes(readRenderPreferences().mode);const scale=body.querySelector('[data-setting="renderScale"]')?.closest('fieldset');if(scale){scale.disabled=fixed;scale.title=fixed?'Overridden by this mode’s fixed pixel resolution':'';}};
  function updateInput(){const test=body.querySelector('[data-input-test]');if(!test)return;try {const pads=Array.from(navigator.getGamepads?.()??[]).filter((p):p is Gamepad=>!!p);test.textContent=pads.length?pads.map(p=>`DEVICE ${p.index+1} · ${p.id}\n${p.connected?'CONNECTED':'DISCONNECTED'} · ${p.mapping||'NONSTANDARD'}\nAxes: ${p.axes.map(v=>v.toFixed(2)).join('  ')}\nButtons: ${p.buttons.map((b,i)=>b.value>.01?`${i}: ${b.value.toFixed(2)}`:'').filter(Boolean).join('  ')||'released'}`).join('\n\n'):'Connect a controller and press a button to test input.';}catch{test.textContent='Controller access is unavailable in this browser.';}}
  function beginVolume(key:SettingId) {
    if(volumeEdit?.key===key){finishVolume();return;}
    volumeEdit={key,initial:Number(setting(key)),value:Number(setting(key))};volumeTime=performance.now();
    body.querySelectorAll('.settings-volume').forEach(el=>el.classList.toggle('is-adjusting',(el as HTMLElement).dataset.volumeBox===key));
    help('Move the stick left or right to adjust. Press A to finish, or B to restore the previous value.',settingsDefinitions[key].label.toUpperCase());
  }
  function finishVolume(){if(!volumeEdit)return false;volumeEdit=undefined;body.querySelector('.is-adjusting')?.classList.remove('is-adjusting');notice('Volume set.');return true;}
  function controller(pad:Gamepad|undefined,now:number){
    const scrollDt=scrollTime?Math.min(.05,Math.max(0,(now-scrollTime)/1000)):1/60;
    scrollTime=now;
    if(confirm.hidden && pad){
      const y=pad.axes[3]||0;
      const amount=Math.max(0,(Math.abs(y)-.18)/.82);
      if(amount>0)body.scrollTop+=Math.sign(y)*amount**1.5*body.clientHeight*1.5*scrollDt;
    }
    if(!volumeEdit)return false;
    const dt=Math.min(.05,Math.max(0,(now-volumeTime)/1000));volumeTime=now;
    if(!pad)return true;
    const x=pad.buttons[14]?.pressed?-1:pad.buttons[15]?.pressed?1:(pad.axes[0]||0);
    if(Math.abs(x)>.18){volumeEdit.value=Math.max(0,Math.min(100,volumeEdit.value+Math.sign(x)*(Math.abs(x)-.18)/.82*45*dt));const value=Math.round(volumeEdit.value);if(value!==setting(volumeEdit.key)){setSetting(volumeEdit.key,value as never);const el=body.querySelector(`[data-volume-box="${volumeEdit.key}"]`)!;el.querySelector('output')!.textContent=`${value}%`;el.querySelector('input')!.value=String(value);}}
    return true;
  }
  const volumeInput=(event:Event)=>{const input=event.target as HTMLInputElement;if(!input.dataset.volume)return;const saved=setSetting(input.dataset.volume as SettingId,Number(input.value) as never);input.parentElement!.querySelector('output')!.textContent=`${input.value}%`;notice(saved?'Saved':'Storage unavailable · applied for this session');};
  shell.addEventListener('input',volumeInput);
  const inputTimer=window.setInterval(updateInput,100);
  shell.addEventListener('click',click);shell.addEventListener('menu-cursor-hover',describe);shell.addEventListener('focusin',describe);shell.addEventListener('pointerover',describe);shell.addEventListener('keydown',keys);window.addEventListener('tbfc-render-change',renderChanged);
  paint();
  return {step,dismiss,controller,finishVolume, surface:()=>confirm.hidden?shell:confirm, compare:(active:boolean)=>retro?.compare(active), adjust(direction:number){if(!confirm.hidden)return;const range=document.activeElement as HTMLInputElement;if(range?.dataset.volume){range.value=String(Math.max(0,Math.min(100,Number(range.value)+direction)));range.dispatchEvent(new Event('input',{bubbles:true}));return;}const el=document.activeElement as HTMLElement;if(el?.dataset.setting)void change(el.dataset.setting,direction);else retro?.adjust(direction);},dispose(){disposed=true;window.removeEventListener('resize',resize);shell.removeEventListener('input',volumeInput);dismiss();retro?.dispose();clearInterval(inputTimer);shell.removeEventListener('click',click);shell.removeEventListener('menu-cursor-hover',describe);shell.removeEventListener('focusin',describe);shell.removeEventListener('pointerover',describe);shell.removeEventListener('keydown',keys);window.removeEventListener('tbfc-render-change',renderChanged);}};
}
