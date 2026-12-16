import './confirmation.css'
import './menuLegend.css'
const menuKeys: Record<string, string> = {
 A:'Enter', B:'Esc', X:'X', Y:'Y', LB:'[', RB:']', LT:'Q', RT:'E',
 LS:'Mouse', RS:'Wheel', Menu:'Enter', View:'Tab',
};
const escapeKey = (key:string) => key.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
export function padBadge(button:string, keyboard = menuKeys[button] ?? button){
 const glyph:Record<string,string>={Menu:'☰',View:'⧉'};
 return `<kbd class="key-hint" data-key="${escapeKey(keyboard)}">${escapeKey(keyboard)}</kbd><kbd class="pad-hint" data-pad="${button}" aria-label="${button==='Menu'?'Start':button==='DPadRight'?'D-pad Right':button}">${button==='DPadRight'?'':glyph[button]??button}</kbd>`;
}
export function hint(key:string,pad:string){
 const [button,direction]=pad.split(" ");
 return `${padBadge(button,key)}${direction ? `<span class="pad-direction">${direction}</span>` : ""}`;
}

// Shared device state also covers screens that render their legends only once.
if (typeof document !== 'undefined' && typeof navigator !== 'undefined') {
 const updateInput = () => {
  let connected = false;
  try { connected = Array.from(navigator.getGamepads?.() ?? []).some(pad => !!pad?.connected); } catch {}
  const input = connected ? 'controller' : 'keyboard';
  if (document.documentElement.dataset.legendInput !== input) document.documentElement.dataset.legendInput = input;
 };
 const markSelectionPrompts = () => {
  document.querySelectorAll<HTMLElement>('.controller-legend > :is(span,button), .menu-legend > :is(span,button)').forEach(item => {
   if (!item.querySelector('[data-pad="A"]')) return;
   const copy = item.cloneNode(true) as HTMLElement;
   copy.querySelectorAll('kbd').forEach(key => key.remove());
   if (/^select$/i.test(copy.textContent?.trim() ?? '')) item.dataset.legendSelect = 'true';
  });
 };
 updateInput();
 window.addEventListener('gamepadconnected', updateInput);
 window.addEventListener('gamepaddisconnected', updateInput);
 window.setInterval(updateInput, 500);
 let pending = false;
 new MutationObserver(() => {
  if (pending) return;
  pending = true;
  requestAnimationFrame(() => { pending = false; markSelectionPrompts(); });
 }).observe(document.documentElement, {childList:true,subtree:true});
 markSelectionPrompts();
}

// A repeating ordered-dither tile reveals opaque square pixels in eight passes.
const order=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5]
let masks:Keyframe[]|undefined
export function reveal(root:HTMLElement,selector=':scope > *',duration=260,direction:PlaybackDirection='normal'){
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return
 if(!masks){
  masks=Array.from({length:9},(_,i)=>{
   const cv=document.createElement('canvas');cv.width=cv.height=32
   const ctx=cv.getContext('2d')!
   order.forEach((n,k)=>{if(n<i*2)ctx.fillRect(k%4*8,Math.floor(k/4)*8,8,8)})
   return {maskImage:'url('+cv.toDataURL()+')',maskSize:'32px 32px',maskRepeat:'repeat',easing:'steps(1,end)'}
  })
 }
 const animation=root.animate(masks,{duration,direction})
 // The whole legend enters with the screen. Its interactive prompts share that timing.
 const targets=Array.from(root.querySelectorAll<HTMLElement>(selector))
  .filter(el=>!el.closest('.controller-legend'))
 targets.forEach((el,i)=>el.animate(masks!,{duration:300,delay:i*72,fill:'backwards'}))
 return animation
}

export function menuBumper(direction:'previous'|'next',label:string,attributes:string,pad?:string){
 const previous=direction==='previous'
 return `<button class="menu-bumper" ${attributes} aria-label="${label}">${hint(pad==='LT'?'Q':pad==='RT'?'E':previous?'[':']',pad??(previous?'LB':'RB'))}</button>`
}
