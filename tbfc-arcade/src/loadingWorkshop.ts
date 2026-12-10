import {confirmAction} from './confirmation';
import {loadingScreen,getLoadingContent,setLoadingContent} from './loading';
import {loadingImageUrl,type LoadingContent,type LoadingImage,type LoadingTip} from './loadingContent';
import css from './loadingWorkshop.css?inline';

export function loadingWorkshop(host:HTMLElement,onClose:()=>void){
 const style=document.createElement('style');style.textContent=css;
 const root=document.createElement('section');root.className='loading-workshop';
 root.innerHTML=`<header class="workshop-header"><div><h1 id="menu-title">Loading screens</h1><p>Choose the environments and tips players see while the game loads.</p></div><div class="workshop-actions"><button data-preview>Full-screen preview</button><button data-save disabled>Save changes</button><button data-close>Back to Debug</button></div></header><p class="workshop-message" role="status">Opening library…</p><div class="workshop-tabs" role="tablist" aria-label="Loading screen editor"><button role="tab" data-tab="preview">Preview</button><button role="tab" data-tab="images">Images</button><button role="tab" data-tab="tips">Tips</button><button role="tab" data-tab="capture">Capture environment</button></div><div data-panel role="tabpanel"></div>`;
 host.replaceChildren(style,root);
 let data=getLoadingContent(),revision='',dirty=false,disposed=false,tab='preview',cleanupCapture:(()=>void)|undefined,generation=0;
 let previewImage:LoadingImage|undefined,previewTip:LoadingTip|undefined;
 const panel=root.querySelector<HTMLElement>('[data-panel]')!,message=root.querySelector<HTMLElement>('[role=status]')!,save=root.querySelector<HTMLButtonElement>('[data-save]')!;
 let dialog:HTMLDialogElement|undefined;
 const say=(text:string)=>{message.textContent=text};
 function changed(){dirty=true;save.disabled=!revision;say('Unsaved changes. Save to update the game’s loading screens.')}
 const copy=()=>structuredClone(data);
 async function api(path:string,init?:RequestInit){const response=await fetch('/__loading-screen/'+path,init);const value=await response.json();if(!response.ok)throw Error(value.error??'Unable to save.');return value}
 async function upload(blob:Blob,name:string){
  const {file}=await api('images',{method:'POST',headers:{'Content-Type':blob.type},body:blob});
  if(disposed)return;
  data.images.push({id:crypto.randomUUID(),name:name.slice(0,100),file,enabled:true});changed();
 }
 function showFull(image?:LoadingImage,tip?:LoadingTip){
  if(dialog)return;
  const previous=document.activeElement as HTMLElement|null;
  dialog=document.createElement('dialog');dialog.className='loading-preview-dialog';dialog.setAttribute('aria-label','Loading screen preview');
  dialog.append(loadingScreen({preview:true,content:copy(),image,tip}));
  const close=document.createElement('button');close.className='preview-close';close.textContent='Close preview · Esc';
  const finish=()=>{dialog?.close();dialog?.remove();dialog=undefined;previous?.focus()};
  close.onclick=finish;dialog.oncancel=e=>{e.preventDefault();finish()};dialog.append(close);document.body.append(dialog);dialog.showModal();close.focus();
 }
 function button(text:string,action:()=>void){const b=document.createElement('button');b.type='button';b.textContent=text;b.onclick=action;return b}
 function toggle(checked:boolean,label:string,action:(checked:boolean)=>void){const wrap=document.createElement('label'),input=document.createElement('input');input.type='checkbox';input.checked=checked;input.onchange=()=>{action(input.checked);changed()};wrap.append(input,document.createTextNode(label));return wrap}
 function renderPreview(){
  const bar=document.createElement('div');bar.className='workshop-actions';
  const imageSelect=document.createElement('select');imageSelect.setAttribute('aria-label','Preview image');imageSelect.add(new Option('Random enabled image',''));
  for(const image of data.images)imageSelect.add(new Option(image.name+(image.enabled?'':' (disabled)'),image.id));
  const tipSelect=document.createElement('select');tipSelect.setAttribute('aria-label','Preview tip');tipSelect.add(new Option('Random enabled tip',''));
  for(const tip of data.tips)tipSelect.add(new Option(tip.text,tip.id));
  const imageLabel=document.createElement('label');imageLabel.textContent='Image';imageLabel.append(imageSelect);
  const tipLabel=document.createElement('label');tipLabel.textContent='Tip';tipLabel.append(tipSelect);
  const frame=document.createElement('div');frame.className='workshop-preview-frame';
  const draw=()=>{previewImage=data.images.find(i=>i.id===imageSelect.value);previewTip=data.tips.find(t=>t.id===tipSelect.value);frame.replaceChildren(loadingScreen({preview:true,content:copy(),image:previewImage,tip:previewTip}))};
  imageSelect.onchange=tipSelect.onchange=draw;
  bar.append(imageLabel,tipLabel,button('Shuffle preview',draw));panel.append(bar,frame);
  const hint=document.createElement('p');hint.className='workshop-help';hint.textContent='Each loading screen independently picks one enabled image, one enabled tip, and an animated runner. Preview also lets you inspect disabled entries.';panel.append(hint);draw();
 }
 function images(){
  const label=document.createElement('label');label.className='workshop-upload';label.textContent='Add screenshots';
  const input=document.createElement('input');input.type='file';input.accept='image/jpeg,image/png,image/webp';input.multiple=true;input.setAttribute('aria-label','Add screenshots');label.append(input);panel.append(label);
  input.onchange=async()=>{input.disabled=true;try{for(const file of Array.from(input.files??[])){if(file.size>16*1024*1024)throw Error('Choose images smaller than 16 MB.');await upload(file,file.name.replace(/\.[^.]+$/,''))}if(!disposed&&tab==='images')drawTab()}catch(error){say((error as Error).message)}finally{input.disabled=false}};
  const grid=document.createElement('div');grid.className='workshop-image-grid';panel.append(grid);
  for(const image of data.images){
   const card=document.createElement('article');card.className='workshop-card';const img=document.createElement('img');img.src=loadingImageUrl(image.file);img.alt=image.name;img.loading='lazy';
   const name=document.createElement('input');name.value=image.name;name.maxLength=100;name.setAttribute('aria-label','Image name');name.oninput=()=>{image.name=name.value;changed()};
   const actions=document.createElement('div');actions.className='workshop-actions';actions.append(toggle(image.enabled,'Include',value=>image.enabled=value),button('Preview',()=>showFull(image)),button('Remove',()=>{data.images=data.images.filter(i=>i.id!==image.id);changed();drawTab()}));
   card.append(img,name,actions);grid.append(card);
  }
  if(!data.images.length){const empty=document.createElement('p');empty.textContent='Add a screenshot or capture an environment to get started.';panel.append(empty)}
 }
 function tips(){
  panel.append(button('Add tip',()=>{data.tips.push({id:crypto.randomUUID(),text:'',enabled:true});changed();drawTab();panel.querySelector<HTMLTextAreaElement>('.workshop-tip:last-child textarea')?.focus()}));
  for(const tip of data.tips){
   const row=document.createElement('div');row.className='workshop-tip';const text=document.createElement('textarea');text.value=tip.text;text.maxLength=300;text.placeholder='Write a short, helpful gameplay tip…';text.setAttribute('aria-label','Tip text');text.oninput=()=>{tip.text=text.value;changed()};
   row.append(toggle(tip.enabled,'Include',value=>tip.enabled=value),text,button('Remove',()=>{data.tips=data.tips.filter(t=>t.id!==tip.id);changed();drawTab()}));panel.append(row);
  }
 }
 function drawTab(){
  const current=++generation;cleanupCapture?.();cleanupCapture=undefined;panel.replaceChildren();
  for(const b of root.querySelectorAll<HTMLButtonElement>('[data-tab]')){b.setAttribute('aria-selected',String(b.dataset.tab===tab));b.tabIndex=b.dataset.tab===tab?0:-1}
  if(tab==='preview')renderPreview();else if(tab==='images')images();else if(tab==='tips')tips();
  else {panel.textContent='Opening environment camera…';void import('./environmentCapture').then(({environmentCapture})=>{if(disposed||generation!==current)return;cleanupCapture=environmentCapture(panel,upload)}).catch(error=>say(error.message))}
 }
 for(const b of root.querySelectorAll<HTMLButtonElement>('[data-tab]'))b.onclick=()=>{tab=b.dataset.tab!;drawTab()};
 const tabs=root.querySelector<HTMLElement>('[role=tablist]')!;
 tabs.onkeydown=e=>{if(!['ArrowLeft','ArrowRight'].includes(e.key))return;e.preventDefault();const buttons=Array.from(tabs.querySelectorAll<HTMLButtonElement>('button'));const current=buttons.indexOf(document.activeElement as HTMLButtonElement);const next=buttons[(current+(e.key==='ArrowRight'?1:buttons.length-1))%buttons.length];next.click();next.focus()};
 root.querySelector<HTMLButtonElement>('[data-preview]')!.onclick=()=>showFull(tab==='preview'?previewImage:undefined,tab==='preview'?previewTip:undefined);
 root.querySelector<HTMLButtonElement>('[data-close]')!.onclick=async()=>{if(!dirty||await confirmAction('Discard unsaved changes?', 'Discard unsaved loading-screen changes?', 'Discard'))onClose()};
 save.onclick=async()=>{
  save.disabled=true;root.inert=true;
  try{const result=await api('library',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({data,revision})});data=result.data;revision=result.revision;setLoadingContent(data);dirty=false;say('Saved to the project. The main loading screen now uses this library.');}
  catch(error){say((error as Error).message)}finally{root.inert=false;save.disabled=!dirty||!revision}
 };
 const unload=(e:BeforeUnloadEvent)=>{if(dirty){e.preventDefault();e.returnValue=''}};window.addEventListener('beforeunload',unload);
 void api('library').then(result=>{if(disposed)return;data=result.data;revision=result.revision;setLoadingContent(data);say('Saved images and tips are included in the next game build.');drawTab()}).catch(error=>{say('Library unavailable: '+error.message)});
 return ()=>{disposed=true;generation++;cleanupCapture?.();dialog?.close();dialog?.remove();window.removeEventListener('beforeunload',unload);style.remove()};
}
