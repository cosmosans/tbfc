import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,writeFile,readFile,readdir,rm,realpath} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {Readable} from 'node:stream';
import {deflateSync} from 'node:zlib';
import {buildCatalog,hash,spriteWorkshopDev,validatePng} from '../../scripts/spriteWorkshopDev.mjs';
function crc(bytes){let c=0xffffffff;for(const byte of bytes){c^=byte;for(let i=0;i<8;i++)c=(c>>>1)^((c&1)?0xedb88320:0)}return (c^0xffffffff)>>>0}
function chunk(type,data){const t=Buffer.from(type),b=Buffer.alloc(data.length+12);b.writeUInt32BE(data.length);t.copy(b,4);data.copy(b,8);b.writeUInt32BE(crc(Buffer.concat([t,data])),b.length-4);return b}
function png(red=0,w=1){const ihdr=Buffer.alloc(13);ihdr.writeUInt32BE(w);ihdr.writeUInt32BE(1,4);ihdr[8]=8;ihdr[9]=6;return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',ihdr),chunk('IDAT',deflateSync(Buffer.from([0,...Array.from({length:w},()=>[red,0,0,255]).flat()]))),chunk('IEND',Buffer.alloc(0))])}
test('PNG validation rejects resized, truncated and corrupt sheets',()=>{const original=png();assert.deepEqual(validatePng(png(255),original),png(255));assert.throws(()=>validatePng(png(0,2),original),/dimensions/);assert.throws(()=>validatePng(png().subarray(0,45),original));const broken=png();broken[42]^=255;assert.throws(()=>validatePng(broken,original))});
test('workshop saves source, keeps recovery backup, detects conflicts and persists readiness',async()=>{
 const root=await mkdtemp(join(tmpdir(),'sprite-workshop-test-'));try{
 const src=join(root,'tbfc-arcade/src');await mkdir(join(src,'art'),{recursive:true});await writeFile(join(src,'art/test.png'),png());
 await writeFile(join(src,'spriteCatalogData.json'),JSON.stringify({teams:[{name:'Turf Burners FC',players:[{name:'Test',animations:{Run:{file:'test.png',status:'Individual'}}}]}],dimensions:{'test.png':{cell:1,columns:1,rows:1}}}));await writeFile(join(src,'vibeReactionCatalog.json'),'{}');
 const plugin=spriteWorkshopDev();plugin.configResolved({root});let handler;plugin.configureServer({middlewares:{use(fn){handler=fn}}});
 async function request(url,body,headers={}){const req=Readable.from(body?[Buffer.from(JSON.stringify(body))]:[]);req.url=url;req.method=body?'PUT':'GET';req.headers={host:'127.0.0.1:5173',...headers};let code,result;const res={set statusCode(v){code=v},setHeader(){},end(v){result=JSON.parse(v)}};await handler(req,res,()=>{throw Error('unexpected route')});return {code,result}}
 const {result:catalog}=await request('/__sprite-workshop/catalog');assert.equal(catalog.entries.length,2);assert.equal(catalog.entries[1].fallback,true);
 const id=catalog.entries[0].id,revision=hash(png());
 assert.equal((await request('/__sprite-workshop/ready?file=test.png',{id,revision,ready:true})).code,200);
 const updated=png(255),saved=await request('/__sprite-workshop/sheet?file=test.png',{revision,png:updated.toString('base64')});assert.equal(saved.code,200);assert.deepEqual(await readFile(join(src,'art/test.png')),updated);
 const backupDir=join(root,'tbfc-arcade/sprite-workshop/backups');assert.equal((await readdir(backupDir)).length,1);assert.deepEqual(await readFile(join(backupDir,'test.png.'+revision+'.png')),png());
 assert.equal((await request('/__sprite-workshop/sheet?file=test.png',{revision,png:png().toString('base64')})).code,409);
 const fresh=await request('/__sprite-workshop/catalog');assert.notEqual(fresh.result.ready[id].revision,fresh.result.revisions['test.png']);
 assert.equal((await request('/__sprite-workshop/ready?file=test.png',{id,revision:saved.result.revision,ready:false})).code,200);
 assert.deepEqual((await request('/__sprite-workshop/catalog')).result.ready,{});
 const marked=await request('/__sprite-workshop/sheet?file=test.png',{revision:saved.result.revision,png:png().toString('base64'),markReady:id});assert.equal(marked.code,200);assert.equal(marked.result.ready[id].revision,marked.result.revision);
 assert.deepEqual(plugin.handleHotUpdate({file:await realpath(join(src,'art/test.png'))}),[]);
 assert.equal(plugin.handleHotUpdate({file:join(src,'main.ts')}),undefined);
 assert.equal((await request('/__sprite-workshop/sheet?file=../outside.png')).code,400);
 assert.equal((await request('/__sprite-workshop/catalog',null,{origin:'https://outside.example'})).code,403);
 }finally{await rm(root,{recursive:true,force:true})}
});
test('all catalogued editable assets match their frame boundaries',async()=>{const c=await buildCatalog(process.cwd());assert.ok(c.entries.length>4000);for(const e of c.entries){if(!e.file)continue;assert.ok(e.dimensions,e.file);const bytes=await readFile(join(c.art,e.file)),d=e.dimensions;assert.equal(bytes.readUInt32BE(16),d.cell*d.columns,e.file);assert.equal(bytes.readUInt32BE(20),d.cell*d.rows,e.file);assert.ok(e.frames>0);assert.ok(e.directions>0)}});
