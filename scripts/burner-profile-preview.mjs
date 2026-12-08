// Builds an isolated, synthetic profile preview. Does not read or write career slots.
// Usage: node scripts/burner-profile-preview.mjs [/tmp/burner-profile-preview.html]
import { build } from 'esbuild';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
const root = process.cwd();
const data = async file => {
  const mime = {'.png':'image/png','.svg':'image/svg+xml','.jpg':'image/jpeg','.woff2':'font/woff2','.ttf':'font/ttf'}[path.extname(file)] ?? 'application/octet-stream';
  return `data:${mime};base64,${(await readFile(file)).toString('base64')}`;
};
const entry = `
import {openBurnerProfile} from './tbfc-arcade/src/burnerProfile.ts';
import {createCareer} from './tbfc-arcade/src/careerSeason.ts';
import {bios} from './tbfc-arcade/src/lineupRoles.ts';
import {emptyEvidence} from './tbfc-arcade/src/careerPerformance.ts';
import {finalizeSquadDevelopment} from './tbfc-arcade/src/squadDevelopment.ts';
import {initializeVibes,recordVibeEvent} from './tbfc-arcade/src/captainVibe.ts';
import {prepareRecognition,confirmRecognition} from './tbfc-arcade/src/captainRecognition.ts';
import {trainingNotches} from './tbfc-arcade/src/captainTrainingView.ts';
import portrait from './tbfc-arcade/src/art/steven-new-idle.png?url';
const c=createCareer('Pam','beginnerLeague',42,Object.keys(bios),new Set(['Meghan','Pam','Jan','Mandy','Nadia']),6,true,'captain');
const p=c.captain.development['tbfc:10'];initializeVibes(c);
const empty=new URLSearchParams(location.search).has('empty');
if(!empty)for(let i=0;i<7;i++){
 c.round=i;c.day=5;
 const evidence={...emptyEvidence(),minutes:35,humanMinutes:35,activeMinutes:30,positionMinutes:{RW:25,ST:10},passesAttempted:18,passesCompleted:14,humanPassAttempts:18,humanPassCompletions:14,meaningfulPasses:8,humanGoals:1,shots:3,humanShots:3,onTarget:2,humanOnTarget:2,tackles:3,humanTackles:3,interceptions:2,distance:780,sprintSeconds:45};
 const r={score:i%3?[2,1]:[1,3],shots:[5,3],played:['Steven','Pam','Jan'],goals:[{club:0,player:'Steven',minute:20},{club:0,player:'Jan',assist:'Steven',minute:32}],simulated:i===2,context:{opponent:['Orange Slices','Whiff City FC','Peach Passers'][i%3],date:'Thursday · Week '+(i+1)},squadEvidence:{Steven:evidence}};
 finalizeSquadDevelopment(c,r);c.reports.push(r);
 if(i===3){prepareRecognition(c,r);confirmRecognition(c,c.captain.recognition.at(-1).matchId,'tbfc:10');}
 if(i%2===0)recordVibeEvent(c,'tbfc:10','preview:'+i,i===0?'broken-promise':'personal-training');
}
const shell=document.querySelector('#career');
function show(){openBurnerProfile({career:c,player:p,shell,portrait,notches:label=>trainingNotches({progressAfter:p.development.progress[label],progressBefore:p.development.progress[label],earned:0,before:p.attributes[label],after:p.attributes[label]}),onClose:()=>{},onNavigate:(destination)=>{document.querySelector('#preview-status').textContent='Navigation requested: '+destination;}});}
document.querySelector('#open-preview').onclick=show;show();
`;
const output = await build({stdin:{contents:entry,resolveDir:root,sourcefile:'profile-preview.ts',loader:'ts'},write:false,bundle:true,format:'iife',platform:'browser',target:'es2022',logLevel:'silent',plugins:[{
  name:'inline-preview-assets',setup(build){
    build.onLoad({filter:/\.css$/},()=>({contents:'',loader:'js'}));
    build.onResolve({filter:/\?(url|raw)$/},args=>({path:path.resolve(args.resolveDir,args.path.replace(/\?.*$/,'')),namespace:args.path.endsWith('?raw')?'raw':'asset'}));
    build.onLoad({filter:/.*/,namespace:'asset'},async args=>({contents:`export default ${JSON.stringify(await data(args.path))}`,loader:'js'}));
    build.onLoad({filter:/.*/,namespace:'raw'},async args=>({contents:`export default ${JSON.stringify(await readFile(args.path,'utf8'))}`,loader:'js'}));
    build.onLoad({filter:/\.ts$/},async args=>{
      let contents=await readFile(args.path,'utf8');
      for(const match of [...contents.matchAll(/new URL\(\s*["']([^"']+)["'],\s*import.meta.url\s*\)\.href/g)])
        contents=contents.replace(match[0],JSON.stringify(await data(path.resolve(path.dirname(args.path),match[1]))));
      return {contents,loader:'ts'};
    });
  }
}]});
let css=`@font-face{font-family:Upheaval;src:url('${await data(path.join(root,'tbfc-arcade/src/fonts/upheavtt.ttf'))}')}@font-face{font-family:Oxanium;src:url('${await data(path.join(root,'tbfc-arcade/src/fonts/oxanium.ttf'))}')} :root{--burner-orange:#e6612e;--ui-font:Oxanium,system-ui}body{margin:0;background:#15100b}`;
for(const file of ['menuLegend.css','career.css','careerReport.css','captainCareer.css','burnerProfile.css']){
  const filename=path.join(root,'tbfc-arcade/src',file);
  let text=await readFile(filename,'utf8');
  for(const match of [...text.matchAll(/url\(['"]?([^'"\)]+)['"]?\)/g)]){
    if(!match[1].startsWith('data:'))text=text.replace(match[0],`url('${await data(path.resolve(path.dirname(filename),match[1]))}')`);
  }
  css+=text;
}
const out=process.argv[2]??'/tmp/burner-profile-preview.html';
await writeFile(out,`<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Burner Profile · Synthetic Preview</title><style>${css}</style></head><body><main id="career"><p id="preview-status">Synthetic development preview · no saved career data</p><button id="open-preview">Open Burner profile</button></main><script>${output.outputFiles[0].text.replaceAll('</script','<\\/script')}</script></body></html>`);
console.log(out);
