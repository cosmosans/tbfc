import { celebrationSprites as sprites } from "./celebrationSprites";
import { createCareer } from './careerSeason';
import { bios } from './lineupRoles';
import { initializeVibes, vibeLabel } from './captainVibe';
import { showRecognition } from './captainRecognitionView';
import { careerCanvasCss } from './careerCanvasCss';
import careerCss from './career.css?inline';
import playHtml from '../play.html?raw';
import captainCss from './captainCareer.css?inline';
import { menuCursor } from './menuCursor';
import { menuPad } from './menuPad';
import { audio } from './matchAudio';
import { readRenderPreferences } from './renderModes';
import './menuScale';
import './potmTest.css';

const heads = import.meta.glob('./art/headshots/*.png', { eager: true, query: '?url', import: 'default' }) as Record<string,string>;
const face = (name: string) => `<img class="cr-face cr-headshot" alt="" src="${heads[`./art/headshots/${name.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()}.png`] ?? ''}">`;
const root = document.querySelector<HTMLElement>('#career')!;
const shell = root.querySelector<HTMLElement>('.cr-shell')!;
// Load the same global game styles, including controller glyphs, without running the game.
const baseStyle = document.createElement('style');
baseStyle.textContent = Array.from(new DOMParser().parseFromString(playHtml, 'text/html').querySelectorAll('head style')).map(s=>s.textContent).join('\n');
document.head.append(baseStyle);
const style = document.createElement('style');
style.textContent = careerCanvasCss(careerCss + '\n' + captainCss) + `
#career { --career-pixel:min(0.0260416667vw,0.0462962963dvh); --menu-scale:2.4; --career-header-scale:2.4; inset:0; margin:auto; width:min(100vw,177.7777778dvh); height:min(56.25vw,100dvh); }
`;
root.prepend(style);
const size = new ResizeObserver(() => root.style.setProperty('--career-canvas-scale', String(root.clientWidth / 3840)));
size.observe(root);
const tools = document.querySelector<HTMLElement>('#potm-tools')!;
tools.innerHTML = `<h1>Player of the Match Playground</h1><p>Live Career markup, styles, sound, and award logic. No career saves are read or written.</p><label>Player <select id="potm-player">${Object.keys(sprites).map(n=>`<option ${n==='Pam'?'selected':''}>${n}</option>`).join('')}</select></label><label>Starting Vibe <select id="potm-vibe">${Array.from({length:15},(_,i)=>`<option value="${i+1}" ${i===11?'selected':''}>${i+1}/15 · ${vibeLabel({score:i+1,events:[]})}</option>`).join('')}</select></label><div><button id="potm-reveal">Play Celebration</button><button id="potm-nominate">Open Nominations</button></div><p>Try 3, 6, 9, or 12 for a tier change; 15 for maximum Vibe. Close with B/Escape, then launch again to replay.</p><a href="./play.html">Back to game</a>`;
const motionStatus = document.createElement('p');
motionStatus.id = 'potm-motion-status';
tools.append(motionStatus);
function updateMotionStatus() {
  const prefs = readRenderPreferences();
  const system = matchMedia('(prefers-reduced-motion: reduce)').matches;
  motionStatus.textContent = `Fanfare: ${prefs.reducedMotion || prefs.reducedFlashing || system ? 'STATIC (accessibility settings)' : 'ANIMATED'} · Game reduced motion: ${prefs.reducedMotion ? 'ON' : 'OFF'} · Reduced flashing/noise: ${prefs.reducedFlashing ? 'ON' : 'OFF'} · System reduced motion: ${system ? 'ON' : 'OFF'}`;
}
updateMotionStatus();
function launch(celebrate: boolean) {
  updateMotionStatus();
  root.querySelector<HTMLDialogElement>('dialog[open]')?.close();
  audio.setCrowdEnabled(false);
  audio.unlock();
  const name = (tools.querySelector('#potm-player') as HTMLSelectElement).value;
  const before = Number((tools.querySelector('#potm-vibe') as HTMLSelectElement).value);
  const captain = name === 'Felipe' ? 'Pam' : 'Felipe';
  const c = createCareer(captain, 'beginnerLeague', 42, Object.keys(bios), new Set(['Meghan','Pam','Jan','Mandy','Nadia']), 6, true, 'captain');
  initializeVibes(c);
  const players = Object.entries(c.captain!.development!);
  const nominees = [name, ...Object.keys(sprites).filter(n=>n!==name&&n!==captain).slice(0,2)].map(n=> {
    const id = players.find(([,p])=>p.name===n)![0];
    c.captain!.vibes![id].score = before;
    return {playerId:id,name:n,category:'Clinical Finisher',stats:{Goals:2,Shots:2},reason:'Two goals in the test match.',message:`Great work out there, ${n}! You earned this one. #TasteTheTurf`,weight:1};
  });
  c.captain!.recognition = [{matchId:'potm-playground',date:'THU, MAR 18',season:c.season,round:c.round,opponent:'Goal Diggers',captainId:c.captain!.playerId,nominees,selected:nominees[0].playerId,status:'pending'}];
  showRecognition(c, shell, face, () => {}, () => {}, n=>sprites[n]);
  if (celebrate) root.querySelector<HTMLButtonElement>('[data-recognition="award"]')?.click();
}
tools.querySelector('#potm-reveal')!.addEventListener('click',()=>launch(true));
tools.querySelector('#potm-nominate')!.addEventListener('click',()=>launch(false));
const cursor = menuCursor(root);
let previous: boolean[] = [];
function frame(now: number) {
  const pad = menuPad();
  const dialog = root.querySelector<HTMLDialogElement>('dialog[open]');
  cursor.update(pad, now, dialog ?? tools);
  const pressed = [0,1,3,9].map(i=>!!pad?.buttons[i]?.pressed);
  if (pressed[0]&&!previous[0]) cursor.click();
  if (pressed[1]&&!previous[1]) dialog?.close();
  if (pressed[2]&&!previous[2]) dialog?.querySelector<HTMLButtonElement>('[data-recognition="skip"]')?.click();
  if (pressed[3]&&!previous[3]) dialog?.querySelector<HTMLButtonElement>('[data-recognition="award"]')?.click();
  if (dialog && Math.abs(pad?.axes[3]??0)>.22) dialog.querySelector('article')?.scrollBy(0,(pad!.axes[3]??0)*24);
  previous=pressed;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
