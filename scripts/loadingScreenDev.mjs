import {readFile,writeFile,mkdir,rename,stat} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {createHash,randomUUID} from 'node:crypto';

export function validateLoadingContent(value){
 if(value?.version!==1||!Array.isArray(value.images)||!Array.isArray(value.tips))throw Error('Invalid loading-screen library.');
 if(value.images.length>100||value.tips.length>200)throw Error('Use up to 100 images and 200 tips.');
 for(const [items,field,max] of [[value.images,'name',100],[value.tips,'text',300]]){
  const ids=new Set();
  for(const item of items){
   if(typeof item.id!=='string'||!/^[a-zA-Z0-9-]{1,80}$/.test(item.id)||ids.has(item.id))throw Error('Each entry needs a unique ID.');
   ids.add(item.id);
   if(typeof item[field]!=='string'||!item[field].trim()||item[field].length>max||typeof item.enabled!=='boolean')throw Error(`Check the ${field==='name'?'image names':'tips'}.`);
  }
  if(!items.some(item=>item.enabled))throw Error('Keep at least one image and one tip enabled.');
 }
 for(const image of value.images)if(typeof image.file!=='string'||! /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,120}\.(jpg|jpeg|png|webp)$/.test(image.file))throw Error('Unsupported image filename.');
 return {version:1,images:value.images.map(({id,name,file,enabled})=>({id,name:name.trim(),file,enabled})),tips:value.tips.map(({id,text,enabled})=>({id,text:text.trim(),enabled}))};
}
export function imageExtension(bytes){
 if(bytes[0]===255&&bytes[1]===216&&bytes[2]===255)return 'jpg';
 if(bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])))return 'png';
 if(bytes.toString('ascii',0,4)==='RIFF'&&bytes.toString('ascii',8,12)==='WEBP')return 'webp';
 throw Error('Choose a JPEG, PNG, or WebP image.');
}
const revision=bytes=>createHash('sha256').update(bytes).digest('hex');
async function body(req,limit){const chunks=[];let size=0;for await(const chunk of req){size+=chunk.length;if(size>limit)throw Error('This file is too large. Maximum image size is 16 MB.');chunks.push(chunk)}return Buffer.concat(chunks)}
export function loadingScreenDev(options = {}){
 const prefix=options.prefix ?? "/__loading-screen", manifestPath=options.manifest ?? "tbfc-arcade/src/loadingScreenData.json", imagePath=options.images ?? "public/arcade-loading", validate=options.validate ?? validateLoadingContent;
 let root;
 return {name:options.name ?? 'loading-screen-library',apply:'serve',configResolved(config){root=config.root},
 handleHotUpdate(ctx){if(ctx.file===resolve(root,manifestPath))return []},
 configureServer(server){
  const manifest=resolve(root,manifestPath),images=resolve(root,imagePath);
  server.middlewares.use(async(req,res,next)=>{
   const path=req.url?.split('?')[0];
   if(path!==prefix+'/library'&&path!==prefix+'/images')return next();
   const send=(status,value)=>{res.statusCode=status;res.setHeader('Content-Type','application/json');res.setHeader('Cache-Control','no-store');res.end(JSON.stringify(value))};
   const host=req.headers.host??'';
   if(!/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(host))return send(403,{error:'The editor is only available on localhost.'});
   if(req.headers.origin&&req.headers.origin!==`http://${host}`&&req.headers.origin!==`https://${host}`)return send(403,{error:'Open the editor from this game’s local address.'});
   try{
    if(path.endsWith('/library')&&req.method==='GET'){
     const bytes=await readFile(manifest);return send(200,{data:JSON.parse(bytes),revision:revision(bytes)});
    }
    if(path.endsWith('/library')&&req.method==='PUT'){
     const input=JSON.parse((await body(req,200000)).toString());
     const data=validate(input.data),current=await readFile(manifest);
     if(input.revision!==revision(current))return send(409,{error:'The library changed elsewhere. Reopen this editor before saving.'});
     for(const image of data.images)if(!(await stat(join(images,image.file))).isFile())throw Error('An image is missing from the library.');
     const bytes=JSON.stringify(data,null,2)+'\n',temp=manifest+'.'+randomUUID()+'.tmp';
     await writeFile(temp,bytes);await rename(temp,manifest);
     return send(200,{data,revision:revision(bytes)});
    }
    if(path.endsWith('/images')&&req.method==='POST'){
     const bytes=await body(req,16*1024*1024),extension=imageExtension(bytes);
     const file=`capture-${randomUUID()}.${extension}`;
     await mkdir(images,{recursive:true});await writeFile(join(images,file),bytes,{flag:'wx'});
     return send(201,{file});
    }
    send(405,{error:'Unsupported action.'});
   }catch(error){send(400,{error:error.message??'Unable to save the library.'})}
  });
 }};
}
