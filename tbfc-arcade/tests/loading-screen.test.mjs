import test from 'node:test';
import assert from 'node:assert/strict';
import {validateLoadingContent,imageExtension} from '../../scripts/loadingScreenDev.mjs';
import {chooseLoadingContent} from '../src/loadingContent.ts';
const content=()=>({version:1,images:[{id:'one',name:'West End',file:'west-end.jpg',enabled:true},{id:'two',name:'The Gulch',file:'gulch.png',enabled:false}],tips:[{id:'tip',text:'Find space.',enabled:true},{id:'off',text:'Disabled tip.',enabled:false}]});
test('random selection excludes disabled screenshots and tips',()=>{for(const value of [0,.2,.99999]){const choice=chooseLoadingContent(content(),()=>value);assert.equal(choice.image.id,'one');assert.equal(choice.tip.id,'tip')}});
test('independent random draws can choose every enabled image and tip',()=>{const data=content();data.images[1].enabled=data.tips[1].enabled=true;const values=[.99,0];const result=chooseLoadingContent(data,()=>values.shift());assert.equal(result.image.id,'two');assert.equal(result.tip.id,'tip')});
test('empty pools degrade safely',()=>{assert.deepEqual(chooseLoadingContent({images:[],tips:[]}),{image:undefined,tip:undefined})});
test('saved library requires usable pools and rejects unsafe filenames',()=>{const data=content();assert.equal(validateLoadingContent(data).images.length,2);data.images[0].enabled=false;assert.throws(()=>validateLoadingContent(data),/at least one/);data.images[0].enabled=true;data.images[0].file='../../private.jpg';assert.throws(()=>validateLoadingContent(data),/filename/)});
test('tips cannot be blank or oversized and IDs must be unique',()=>{const data=content();data.tips[0].text=' ';assert.throws(()=>validateLoadingContent(data));data.tips[0].text='x'.repeat(301);assert.throws(()=>validateLoadingContent(data));data.tips[0].text='Keep moving';data.tips[1].id='tip';assert.throws(()=>validateLoadingContent(data),/unique/)});
test('uploads are checked by their actual file signature',()=>{assert.equal(imageExtension(Buffer.from([255,216,255,224])),'jpg');assert.equal(imageExtension(Buffer.from([137,80,78,71,13,10,26,10])),'png');assert.throws(()=>imageExtension(Buffer.from('<svg onload="alert(1)">')),/JPEG/)});

import {loadingScreenDev} from '../../scripts/loadingScreenDev.mjs';
import {mkdtemp,mkdir,writeFile,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {Readable} from 'node:stream';
test('local library API persists edits, prevents stale saves and rejects cross-origin writes',async()=>{
 const root=await mkdtemp(join(tmpdir(),'loading-editor-'));
 try{
  await mkdir(join(root,'tbfc-arcade/src'),{recursive:true});await mkdir(join(root,'public/arcade-loading'),{recursive:true});
  const path=join(root,'tbfc-arcade/src/loadingScreenData.json');await writeFile(path,JSON.stringify(content()));
  await writeFile(join(root,'public/arcade-loading/west-end.jpg'),'fixture');await writeFile(join(root,'public/arcade-loading/gulch.png'),'fixture');
  const plugin=loadingScreenDev();plugin.configResolved({root});let handle;plugin.configureServer({middlewares:{use(fn){handle=fn}}});
  async function request(method,url,input,origin='http://localhost:5173'){
   const bytes=Buffer.isBuffer(input)?input:Buffer.from(input?JSON.stringify(input):'');
   const req=Readable.from([bytes]);Object.assign(req,{method,url,headers:{host:'localhost:5173',origin}});
   let result;const res={statusCode:200,setHeader(){},end(text){result={status:this.statusCode,...JSON.parse(text)}}};
   await handle(req,res,()=>assert.fail('unexpected route'));return result;
  }
  const original=await request('GET','/__loading-screen/library');assert.equal(original.status,200);
  original.data.tips[0].text='Saved from editor';
  const saved=await request('PUT','/__loading-screen/library',original);assert.equal(saved.status,200);assert.equal(JSON.parse(await readFile(path)).tips[0].text,'Saved from editor');
  assert.equal((await request('PUT','/__loading-screen/library',original)).status,409);
  assert.equal((await request('PUT','/__loading-screen/library',saved,'https://unrelated.example')).status,403);
  const upload=await request('POST','/__loading-screen/images',Buffer.from([255,216,255,224]));assert.equal(upload.status,201);assert.match(upload.file,/\.jpg$/);assert.equal((await readFile(join(root,'public/arcade-loading',upload.file))).length,4);
  assert.equal((await request('POST','/__loading-screen/images',Buffer.from('<html>'))).status,400);
 }finally{await rm(root,{recursive:true,force:true})}
});

test('tip rotation excludes the last ten seen tips across many draws',()=>{
 const data=content();data.tips=Array.from({length:61},(_,i)=>({id:`tip-${i}`,text:`Tip ${i}`,enabled:true}));
 const recent=[];
 for(let i=0;i<200;i++){
  const {tip}=chooseLoadingContent(data,()=>.1,recent);
  assert.ok(!recent.includes(tip.id));recent.push(tip.id);if(recent.length>10)recent.shift();
 }
});
test('small tip libraries release oldest tips and ignore disabled or removed history',()=>{
 const data=content();data.tips=[{id:'a',text:'A',enabled:true},{id:'b',text:'B',enabled:true},{id:'off',text:'Off',enabled:false}];
 assert.equal(chooseLoadingContent(data,()=>0,['a','off','removed','b']).tip.id,'a');
 data.tips[1].enabled=false;
 assert.equal(chooseLoadingContent(data,()=>0,['a']).tip.id,'a');
 data.tips[0].enabled=false;
 assert.equal(chooseLoadingContent(data,()=>0,['a']).tip,undefined);
});
test('tip history survives reload and stays bounded',async()=>{
 const saved=new Map();globalThis.localStorage={getItem:key=>saved.get(key)??null,setItem:(key,value)=>saved.set(key,value)};
 try{
  const history=await import('../src/loadingTipHistory.ts?first');
  for(let i=0;i<15;i++)history.rememberLoadingTip(`tip-${i}`);
  assert.equal(history.recentLoadingTips().length,10);
  const reloaded=await import('../src/loadingTipHistory.ts?reloaded');
  assert.deepEqual(reloaded.recentLoadingTips(),history.recentLoadingTips());
  globalThis.localStorage.setItem=()=>{throw Error('storage unavailable')};
  reloaded.rememberLoadingTip('next');assert.equal(reloaded.recentLoadingTips().at(-1),'next');
 }finally{delete globalThis.localStorage}
});
