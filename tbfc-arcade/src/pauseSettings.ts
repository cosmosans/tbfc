import {launchSettingsMarkup,mountLaunchSettings} from './launchSettings';
import type {MenuMusic} from './menuMusic';
import {menuCursor} from './menuCursor';
import {menuPad} from './menuPad';
import {padBadge} from './screenUI';
import css from './mainMenu.css?inline';
import changeLog from './changeLog.html?raw';

/** A nested modal keeps the pause promise pending until Settings is closed. */
export function pauseSettings(music:MenuMusic):Promise<void>{
 return new Promise(resolve=>{
  const dialog=document.createElement('dialog');dialog.id='main-menu';dialog.dataset.screen='settings';dialog.setAttribute('aria-label','Paused match settings');
  dialog.style.cssText='width:100vw;height:100dvh;max-width:none;max-height:none;margin:0;padding:0;border:0;background:#080b0de8';
  const style=document.createElement('style');style.textContent=css;
  const shell=document.createElement('div');shell.className='menu-shell';shell.innerHTML=launchSettingsMarkup()+`<div class="menu-legend controller-legend"><button data-close-settings>${padBadge('B')} Back to Pause</button><span>${padBadge('LS')} Cursor</span><span>${padBadge('RS')} Scroll</span><span>${padBadge('A')} Select</span><span>${padBadge('LB')} ${padBadge('RB')} Category</span><button data-setting="reset-category">${padBadge('Y', 'Backspace')} Reset to Defaults</button></div>`;
  dialog.append(style,shell);document.body.append(dialog);dialog.showModal();
  const settings=mountLaunchSettings(shell,music,'');
  const cursor=menuCursor(dialog);
  let frame=0,detail:HTMLDialogElement|undefined;
  const state=()=>{const p=menuPad();return [0,1,4,5,2].map(i=>!!p?.buttons[i]?.pressed)};
  let previous=state();
  function back(){
   if(detail){detail.close();detail.remove();detail=undefined;return}
   if(settings.dismiss())return;
   cancelAnimationFrame(frame);settings.compare(false);settings.dispose();cursor.destroy();dialog.close();dialog.remove();resolve();
  }
  dialog.oncancel=e=>{e.preventDefault();back()};
  shell.addEventListener('click',e=>{
   const button=(e.target as Element).closest('button');
   if(button?.matches('[data-close-settings]'))back();
   if(button?.dataset.action==='controls'||button?.dataset.action==='changeLog'){
    detail=document.createElement('dialog');detail.className='menu-controls-modal';detail.style.cssText='max-height:85dvh;overflow:auto;background:#171413;color:#fff3df;padding:24px;max-width:900px';
    detail.innerHTML=button.dataset.action==='changeLog'?changeLog:'<h2>Controls</h2><p>LS · Move　LB · Change Player　RT · Sprint</p><p>A · Pass　B · Shoot　X · Cross/Lob　Y · Through Ball</p><p>Right stick · Select teammate　Menu · Pause</p><p>ARCADE: tap to pass or shoot with automatic power. RB + B adds shot curve.</p><p>CLASSIC: hold to charge; sweep the stick while holding B for shot curve.</p>';
    detail.querySelectorAll('button').forEach(b=>b.remove());
    const close=document.createElement('button');close.textContent='Back';close.onclick=back;detail.append(close);detail.oncancel=e=>{e.preventDefault();e.stopPropagation();back()};dialog.append(detail);detail.showModal();close.focus();
   }
  });
  dialog.addEventListener('keydown',e=>{
   e.stopPropagation();
   if(e.key==='Escape'){e.preventDefault();if(!e.repeat)back()}
   else if(!detail&&(e.key==='ArrowLeft'||e.key==='ArrowRight')){e.preventDefault();settings.adjust(e.key==='ArrowLeft'?-1:1)}
  });
  function poll(now:number){
   const p=menuPad(),pressed=state();
   if(detail){cursor.update(p,now,detail);if(p)detail.scrollTop+=(p.axes[3]??0)*28}
   else if(!settings.controller(p,now))cursor.update(p,now,settings.surface());
   if(pressed[1]&&!previous[1])back();
   else if(pressed[0]&&!previous[0]){if(detail||!settings.finishVolume())cursor.click()}
   if(!detail){if(pressed[2]&&!previous[2])settings.step(-1);if(pressed[3]&&!previous[3])settings.step(1);if(pressed[4]!==previous[4])settings.compare(pressed[4])}
   previous=pressed;if(dialog.isConnected)frame=requestAnimationFrame(poll);
  }
  shell.querySelector<HTMLButtonElement>('button')?.focus();frame=requestAnimationFrame(poll);
 });
}
