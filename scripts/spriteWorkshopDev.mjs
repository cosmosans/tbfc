import {readFile,writeFile,mkdir,rename,access,realpath,stat} from 'node:fs/promises';
import {resolve,dirname,sep} from 'node:path';
import {createHash,randomUUID} from 'node:crypto';
import {inflateSync} from 'node:zlib';
export const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const folders=['away-preview','sweeper-secondary','wonders-secondary','dancers-secondary','grass-secondary','espresso-secondary','onsider-secondary','net-secondary','diggers-secondary','barely-secondary','mac-secondary','pandas-secondary','stars-secondary','whiff-secondary','orange-secondary','inter-secondary','crossbar-secondary','fleet-secondary'];
const teamNames=['Turf Burners FC','Sweeper Creepers FC','One Kick Wonders','Goal Dancers FC','Grass Assassins','Atlético Espresso','Onsider Trading FC','Net Six & Chill','Goal Diggers','Barely United','Cleatwood Mac','Trash Pandas FC','Shooting Stars FC','Whiff City FC','Orange Slices','Inter Your Mom','Crossbar Cowboys','Fleet Feet FC'];
export function validatePng(bytes,original){
 const signature=Buffer.from([137,80,78,71,13,10,26,10]);
 if(bytes.length<45||!bytes.subarray(0,8).equals(signature)||bytes.toString('ascii',12,16)!=='IHDR')throw Error('Invalid PNG.');
 const width=bytes.readUInt32BE(16),height=bytes.readUInt32BE(20);
 if(width!==original.readUInt32BE(16)||height!==original.readUInt32BE(20))throw Error('Keep the original sheet dimensions.');
 let offset=8,ended=false;const data=[];
 while(offset+12<=bytes.length){const length=bytes.readUInt32BE(offset),type=bytes.toString('ascii',offset+4,offset+8);if(offset+12+length>bytes.length)throw Error('Truncated PNG.');if(type==='IDAT')data.push(bytes.subarray(offset+8,offset+8+length));offset+=12+length;if(type==='IEND'){ended=true;break}}
 if(!ended||!data.length)throw Error('Incomplete PNG.');
 inflateSync(Buffer.concat(data),{maxOutputLength:Math.max(1024,(width*8+1)*height)});
 return bytes;
}
export async function buildCatalog(root){
 const src=resolve(root,'tbfc-arcade/src'),art=await realpath(resolve(src,'art'));
 const catalog=JSON.parse(await readFile(resolve(src,'spriteCatalogData.json'),'utf8'));
 const reactions=JSON.parse(await readFile(resolve(src,'vibeReactionCatalog.json'),'utf8'));
 const entries=[];
 for(const team of catalog.teams)for(const player of team.players){
 const animations={...player.animations};
 if(team.name===teamNames[0]){for(const [label,spec] of Object.entries(reactions[player.name]??{}))animations[label]={...spec,status:'Individual',reaction:true};if(player.name==='José')animations['Bicycle kick']={file:'jose-overhead.png',cell:48,rows:8,columns:9,status:'Individual'}}
 for(const kit of ['Primary','Secondary'])for(const [label,spec] of Object.entries(animations)){
 let file=spec.file,secondary=false;
 if(file&&kit==='Secondary'){const folder=folders[teamNames.indexOf(team.name)];if(folder){try{await access(resolve(art,folder,file));file=folder+'/'+file;secondary=true}catch{}}}
 const dimensions=spec.cell?spec:catalog.dimensions[spec.file]??(spec.file==='spencer-goal-stand.png'?{cell:68,rows:8,columns:11}:null);
 const rotation=!spec.reaction&&dimensions?.rows===1&&dimensions?.columns===8&&['Idle (rotations)','Standing celebration','Keeper idle'].includes(label);
 entries.push({id:JSON.stringify([team.name,player.name,kit,label]),team:team.name,player:player.name,kit,label,file,dimensions:dimensions?{cell:dimensions.cell,columns:dimensions.columns,rows:dimensions.rows}:null,frames:spec.reaction?spec.frames:rotation?1:dimensions?.columns??0,directions:spec.reaction?1:rotation?8:dimensions?.rows??1,rotation,reaction:!!spec.reaction,fps:spec.fps??12,status:spec.status,note:spec.note??'',fallback:kit==='Secondary'&&!secondary});
 }}
 const valid=new Set();for(const e of entries){if(!e.file)continue;const path=resolve(art,e.file);if(!path.startsWith(art+sep))throw Error('Invalid catalog path');try{const actual=await realpath(path);if(!actual.startsWith(art+sep))throw Error('Invalid asset');valid.add(e.file)}catch{e.file=null}}
 return {entries,valid,art};
}
export function spriteWorkshopDev(){let root,cache,queue=Promise.resolve();const editorWrites=new Map();return {name:'sprite-workshop',apply:'serve',configResolved(c){root=c.root},handleHotUpdate(ctx){if(ctx.file.includes('/sprite-workshop/')||(editorWrites.get(ctx.file)??0)>Date.now())return []},configureServer(server){
 server.middlewares.use(async(req,res,next)=>{
 const url=new URL(req.url??'/', 'http://localhost');if(!url.pathname.startsWith('/__sprite-workshop/'))return next();
 const send=(status,value)=>{res.statusCode=status;res.setHeader('Content-Type','application/json');res.setHeader('Cache-Control','no-store');res.end(JSON.stringify(value))};
 const host=req.headers.host??'';if(!/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(host)||req.headers.origin&&!['http://'+host,'https://'+host].includes(req.headers.origin))return send(403,{error:'Open Sprite Workshop on localhost.'});
 const run=async()=>{try{
 // Discover newly added secondary sheets when the Workshop reloads.
 if(!cache || (req.method==='GET' && url.pathname.endsWith('/catalog')))cache=await buildCatalog(root);
 const {entries,valid,art}=cache;
 const statePath=resolve(root,'tbfc-arcade/sprite-workshop/launch-ready.json');
 const state=await readFile(statePath,'utf8').then(JSON.parse).catch(e=>{if(e.code==='ENOENT')return {};throw e});
 if(req.method==='GET'&&url.pathname.endsWith('/catalog')){
 const revisions={};await Promise.all([...valid].map(async f=>{revisions[f]=hash(await readFile(resolve(art,f)))}));return send(200,{entries,revisions,ready:state});}
 const file=url.searchParams.get('file');if(!valid.has(file))throw Error('Unknown sprite sheet.');
 const path=resolve(art,file),original=await readFile(path),revision=hash(original);
 if(req.method==='GET'&&url.pathname.endsWith('/sheet'))return send(200,{png:original.toString('base64'),revision,updatedAt:(await stat(path)).mtime.toISOString()});
 let size=0,chunks=[];for await(const chunk of req){size+=chunk.length;if(size>24*1024*1024)throw Error('Sheet exceeds 24 MB.');chunks.push(chunk)}const input=JSON.parse(Buffer.concat(chunks).toString());
 if(input.revision!==revision)return send(409,{error:'This sheet changed elsewhere. Reload it before saving.'});
 if(req.method==='PUT'&&url.pathname.endsWith('/sheet')){
 const bytes=validatePng(Buffer.from(input.png,'base64'),original);
 if(input.markReady&&!entries.some(e=>e.id===input.markReady&&e.file===file))throw Error('Unknown animation.');
 const backup=resolve(root,'tbfc-arcade/sprite-workshop/backups',file+'.'+revision+'.png');await mkdir(dirname(backup),{recursive:true});await writeFile(backup,original,{flag:'wx'}).catch(e=>{if(e.code!=='EEXIST')throw e});
 const temp=path+'.'+randomUUID()+'.tmp';editorWrites.set(path,Date.now()+10000);editorWrites.set(temp,Date.now()+10000);await writeFile(temp,bytes);await rename(temp,path);
 if(input.markReady){state[input.markReady]={revision:hash(bytes),at:new Date().toISOString()};await mkdir(dirname(statePath),{recursive:true});const stateTemp=statePath+'.tmp';await writeFile(stateTemp,JSON.stringify(state,null,2)+'\n');await rename(stateTemp,statePath);}
 return send(200,{ready:state,revision:hash(bytes),updatedAt:(await stat(path)).mtime.toISOString()});
 }
 if(req.method==='PUT'&&url.pathname.endsWith('/ready')){
 const entry=entries.find(e=>e.id===input.id&&e.file===file);if(!entry)throw Error('Unknown animation.');
 if(input.ready)state[entry.id]={revision,at:new Date().toISOString()};else delete state[entry.id];
 await mkdir(dirname(statePath),{recursive:true});const temp=statePath+'.tmp';await writeFile(temp,JSON.stringify(state,null,2)+'\n');await rename(temp,statePath);return send(200,{ready:state});
 }
 send(405,{error:'Unsupported action.'});
 }catch(e){send(400,{error:e.message??'Unable to save.'})}};
 // Serialize writes and reads so revision checks cannot race other saves.
 queue=queue.then(run,run);await queue;
 });}}}
