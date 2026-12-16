import {confirmAction} from './confirmation';
import {environmentCapture} from './environmentCapture';
import {getMenuPhotos,setMenuPhotos,menuPhotoTiles,menuPhotoUrl,type MenuPhotos} from './mainMenuPhotos';
import css from './loadingWorkshop.css?inline';

export function mainMenuPhotoWorkshop(host:HTMLElement,onClose:()=>void){
 const style=document.createElement('style');style.textContent=css;
 const root=document.createElement('section');root.className='loading-workshop';
 root.innerHTML=`<header class="workshop-header"><div><h1 id="menu-title">Main Menu Photos</h1><p>Explore a level, capture a 2K shot, and choose its home on the main menu.</p></div><div class="workshop-actions"><button data-save disabled>Save changes</button><button data-close>Back to Debug</button></div></header><p data-message role="status">Opening photos…</p><div class="workshop-actions"><label>Assign photo to <select data-tile aria-label="Main menu tile"></select></label><button data-reset>Use default photo</button></div><div class="photo-review" style="display:flex;gap:24px;align-items:center;flex-wrap:wrap;margin:20px 0"><div data-preview style="position:relative;width:420px;max-width:100%;aspect-ratio:1.4;background:#211c18 center/cover;border:2px solid #c87947"><strong data-title style="position:absolute;bottom:0;left:0;right:0;padding:40px 20px 20px;background:linear-gradient(transparent,#100c09);font:30px Upheaval,monospace"></strong></div><p>Tile crop preview · Images fill the tile from the center.<br>Keep your subject near the center and leave room for the title below.<br>Capture first, then save when you’re happy with the assignment.</p></div><div data-capture></div>`;
 host.replaceChildren(style,root);
 const select=root.querySelector<HTMLSelectElement>('[data-tile]')!,preview=root.querySelector<HTMLElement>('[data-preview]')!,message=root.querySelector<HTMLElement>('[data-message]')!,save=root.querySelector<HTMLButtonElement>('[data-save]')!;
 for(const [id,label] of Object.entries(menuPhotoTiles))select.add(new Option(label,id));
 let data=getMenuPhotos(),revision='',dirty=false,disposed=false,busy=false,cleanup:(()=>void)|undefined,pendingUrl:string|undefined;
 const say=(text:string)=>message.textContent=text;
 const fallback:Record<string,string>={kick:'maynard',career:'grant-park-career',practice:'westend',achievements:'topdeck',settings:'cottonmill'};
 const defaults=import.meta.glob('./art/stadium-previews/*.jpg',{eager:true,query:'?url',import:'default'}) as Record<string,string>;
 async function api(path:string,init?:RequestInit){const response=await fetch('/__menu-photos/'+path,init);const value=await response.json();if(!response.ok)throw Error(value.error??'Unable to save photos.');return value}
 function render(){const photo=data.images.find(p=>p.id===select.value);preview.style.backgroundImage=`url("${photo?menuPhotoUrl(photo.file):defaults[`./art/stadium-previews/${fallback[select.value]}.jpg`]}")`;root.querySelector('[data-title]')!.textContent=menuPhotoTiles[select.value as keyof typeof menuPhotoTiles]}
 function changed(){dirty=true;save.disabled=!revision;say('Unsaved photo assignments. Save changes to update the main menu.')}
 select.onchange=render;
 root.querySelector<HTMLButtonElement>('[data-reset]')!.onclick=()=>{data.images=data.images.filter(p=>p.id!==select.value);changed();render()};
 root.querySelector<HTMLButtonElement>('[data-close]')!.onclick=async()=>{if(!busy&&(!dirty||await confirmAction('Discard unsaved changes?', 'Discard unsaved menu photo assignments?', 'Discard')))onClose()};
 save.onclick=async()=>{busy=true;root.inert=true;save.disabled=true;try{const result=await api('library',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({data,revision})});if(disposed)return;data=result.data as MenuPhotos;revision=result.revision;setMenuPhotos(data);dirty=false;say('Saved. Your photos now appear on the main menu and will be included in the next build.')}catch(error){say((error as Error).message)}finally{busy=false;root.inert=false;save.disabled=!dirty||!revision}};
 void api('library').then(result=>{if(disposed)return;data=result.data;revision=result.revision;render();say('Photos are saved into the project. Choose a tile, then capture its new image.');cleanup=environmentCapture(root.querySelector('[data-capture]')!,async blob=>{
  const id=select.value;busy=true;select.disabled=true;save.disabled=true;
  try{if(pendingUrl)URL.revokeObjectURL(pendingUrl);pendingUrl=URL.createObjectURL(blob);preview.style.backgroundImage=`url("${pendingUrl}")`;const {file}=await api('images',{method:'POST',headers:{'Content-Type':blob.type},body:blob});if(disposed)return;data.images=data.images.filter(p=>p.id!==id);data.images.push({id,file});changed();render()}catch(error){render();say((error as Error).message);throw error}finally{busy=false;select.disabled=false;save.disabled=!dirty||!revision}
 },{width:2048,height:1152,label:'Capture for selected tile',success:'Photo assigned. Review the tile crop above, then Save changes.'})}).catch(error=>say('Photo editor unavailable: '+error.message));
 const unload=(e:BeforeUnloadEvent)=>{if(dirty){e.preventDefault();e.returnValue=''}};window.addEventListener('beforeunload',unload);
 return ()=>{disposed=true;cleanup?.();if(pendingUrl)URL.revokeObjectURL(pendingUrl);window.removeEventListener('beforeunload',unload);style.remove()};
}
