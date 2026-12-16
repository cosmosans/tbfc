import {hint} from './screenUI';
import {menuCursor} from './menuCursor';
/** Await a styled confirmation without changing the caller's action or save flow. */
export function confirmAction(title:string, message:string, primary='Confirm'):Promise<boolean> {
 const previous=document.activeElement as HTMLElement|null;
 const dialog=document.createElement('dialog');
 dialog.className='tb-confirm';dialog.setAttribute('aria-label',title);
 const heading=document.createElement('h2');heading.textContent=title;
 const text=document.createElement('p');text.textContent=message;
 const actions=document.createElement('div');actions.className='tb-confirm-actions';
 const cancel=document.createElement('button');cancel.type='button';cancel.innerHTML=hint('Esc','B')+' Cancel';
 const accept=document.createElement('button');accept.type='button';accept.dataset.confirmPrimary='';accept.innerHTML=hint('Enter','A')+' ';
 accept.append(document.createTextNode(primary));actions.append(cancel,accept);dialog.append(heading,text,actions);
 document.body.append(dialog);dialog.showModal();cancel.focus();
 const cursor=menuCursor(dialog);
 return new Promise(resolve=>{
  let done=false,frame=0,held=true;
  const finish=(answer:boolean)=>{if(done)return;done=true;cancelAnimationFrame(frame);cursor.destroy();dialog.close();dialog.remove();previous?.focus({preventScroll:true});resolve(answer)};
  cancel.onclick=()=>finish(false);accept.onclick=()=>finish(true);
  dialog.onkeydown=event=>event.stopPropagation();
  dialog.oncancel=event=>{event.preventDefault();finish(false)};
  const tick=()=>{
   const pad=Array.from(navigator.getGamepads?.()??[]).find(p=>p?.connected);
   cursor.update(pad ?? undefined,performance.now(),dialog);
   const a=!!pad?.buttons[0]?.pressed,b=!!pad?.buttons[1]?.pressed;
   if(!held&&b){finish(false);return}
   if(!held&&a){cursor.click();if(done)return}
   held=a||b;frame=requestAnimationFrame(tick);
  };frame=requestAnimationFrame(tick);
 });
}
