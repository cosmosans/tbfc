// Development-only, offline fixture inspector. Never reads or writes browser saves.
// node --experimental-strip-types scripts/captain-brief-preview.mjs [output.html]
import {writeFileSync,readFileSync} from 'node:fs';
import {createCareer} from '../tbfc-arcade/src/careerSeason.ts';
import {previewCaptainBrief} from '../tbfc-arcade/src/captainBrief.ts';
const roster=['Meghan','Pam','Jan','Mandy','Jeremy','Chris','Sean','Stubbs','José','Steven','Daniel','Nelson','Nadia'];
const women=new Set(['Meghan','Pam','Jan','Mandy','Nadia']);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const c=createCareer('Daniel','beginnerLeague',17,roster,women,6,false,'player');c.day=5;
const own=c.schedule[0].find(g=>g.a===0||g.b===0), rival=c.leagueClubs[own.a||own.b];
function historical(scores){return {season:0,division:c.division,place:3,points:0,leagueClubs:[0,rival],schedule:scores.map(score=>[{a:0,b:1,score}]),reports:scores.map(score=>({score,goals:[],shots:[0,0],played:['Daniel'],simulated:false}))};}
const scenarios=[];
function add(name,edit=()=>{}){const s=structuredClone(c);edit(s);scenarios.push({name,preview:previewCaptainBrief(s)});}
add('First meeting');
add('Familiar opponent',s=>s.history=[historical([[2,1],[1,2],[1,1]])]);
add('Difficult opponent',s=>s.history=[historical([[0,3],[1,4],[0,2]])]);
add('Qualification decider',s=>{s.round=5;s.reports=Array.from({length:5},()=>({score:[1,0],goals:[],shots:[0,0],played:[],simulated:true}));s.schedule=Array.from({length:6},()=>[]);s.schedule[0]=[{a:0,b:1,score:[1,0]},{a:2,b:3,score:[1,0]},{a:4,b:5,score:[1,0]}];s.schedule[5]=[{a:0,b:1},{a:2,b:3},{a:4,b:5}];});
add('Strong individual performance',s=>{s.history=[historical([[3,1]])];s.history[0].reports[0].individual={stars:4.5,minutes:40,stats:{Goals:3},changes:{}};});
add('Support after a poor game',s=>{s.history=[historical([[0,2]])];s.history[0].reports[0].individual={stars:1.5,minutes:35,stats:{Goals:0},changes:{}};});
add('Limited substitutes',s=>s.week.events=roster.slice(0,8).map(name=>({name,day:5,answer:'Yes',message:''})));
const css=readFileSync('tbfc-arcade/src/career.css','utf8');
const portrait='data:image/png;base64,'+readFileSync('tbfc-arcade/src/art/headshots/steven.png').toString('base64');
const content=scenarios.map(({name,preview:p})=>`<article class="cr-panel cr-match-card"><h2>${esc(name)}</h2><div class="matchup">TURF BURNERS FC <span>VS</span> ${esc(p.context.opponent)}</div><section class="cr-captain-brief"><h3>Captain's Match Brief</h3><div class="cr-captain-identity"><img src="${portrait}" alt="Steven"><span><strong>Steven</strong><small>CAPTAIN · ${esc(p.context.date)}</small></span></div><p>${esc(p.text)}</p></section><div class="cr-actions"><button>Start Matchday</button></div><details><summary>Developer diagnostics</summary><pre>${esc(JSON.stringify(p,null,2))}</pre></details></article>`).join('');
writeFileSync(process.argv[2]??'/tmp/tbfc-captain-brief-preview.html',`<!doctype html><html><meta charset="utf-8"><title>Captain's Brief — Developer Preview</title><style>${css}\nbody{margin:0;background:#101b21;color:#fff5e7;font-family:Arial,sans-serif}#career{position:static;display:block;height:auto;overflow:visible;padding:24px;box-sizing:border-box}#career h1{font-size:26px}main{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,430px),1fr));gap:24px}#career .cr-panel{margin:0;padding:20px;min-width:0}#career h2{font-size:22px;margin:0 0 15px;color:#f4783b}.matchup{background:#bf4a20;padding:18px;text-align:center;font-weight:bold;line-height:1.6}.matchup span{margin:0 8px}#career .cr-actions button{font:700 18px Arial;width:100%;padding:16px;color:#fff5e7;background:#a94221;border:2px solid #e28e60}details{margin-top:16px;font-size:13px;color:#cdb9a3}pre{white-space:pre-wrap;overflow-wrap:anywhere}#career .cr-captain-brief p{font-size:18px}#career .cr-captain-identity img{width:48px;height:48px}*{box-sizing:border-box}</style><body><div id="career"><h1>Captain's Match Brief · Player Career preview</h1><p>Generated examples. Manager Career intentionally excluded. Open diagnostics to inspect context and profile selection.</p><main>${content}</main></div><script>document.body.dataset.overflow=String(document.documentElement.scrollWidth>innerWidth);</script></body></html>`);
console.log(`${scenarios.length} scenarios; ${scenarios[0].preview.profileCount} profiles; ${scenarios[0].preview.variantCount} phrase variants`);
