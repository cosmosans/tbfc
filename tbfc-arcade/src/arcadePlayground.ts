import { mountThursdayCameraTuner } from './thursdayCameraTuner';
import type { ThursdayTuning } from './thursdayNightCamera';
import { readPlayerControlMode } from "./shootingMode";
import * as T from 'three';
import { ArcadeShotBuffer, calculateArcadeShot, pairedComparison, defaultTuning, trajectoryPoint, type ArcadeShot, type Barrier, type ShotContext, type ShootingTuning } from './arcadeShooting';
import { newFlight, selectThreat, simulateFlight, stepFlight, stepKeeper, type ShotFlight } from './arcadeShotWorld';
import { planShot } from './shooting';
import { seededRandom } from './arcadeShooting';
import css from './arcadePlayground.css?inline';

type Hooks = {
  scene: T.Scene; parent: HTMLElement; ball: T.Sprite; keeper: T.Sprite;
  context: () => ShotContext; shooter: () => string; keeperName: () => string; playerPosition: () => T.Vector3; names: string[];
  selectPlayer: (name: string, keeper: boolean) => Promise<void>;
  replenish: () => void; ready: () => boolean; resetPlayer: (x: number, z: number) => void;
  feedAerial: () => void; exit: () => void; feedback: (outcome: string, position: {x: number; y: number; z: number}) => void;
  tracking: () => number;
  cameraTuning: ThursdayTuning;
  cameraCoordinates: () => object;
  cameraPreview: (enabled: boolean) => void;
};
// The box edge is x=16.6; one compact wall sits three metres outside it.
const formations: Record<string, [number, number][]> = {
  'Central wall': [[13.6,-.8],[13.6,0],[13.6,.8]],
  'Single mannequin': [[13.6,0]],
  'None': [],
};
const presets = ['Free Practice', 'Open Goal', 'One-on-One', 'Direct Strike', 'Free-Kick Wall', 'Curved Shot Opportunity', 'Curve Sweet Spot Test', 'Curve Direction Test', 'Long-Range Strike', 'Tight Angle', 'Burn Shot'];
export function arcadePlayground(h: Hooks) {
  const style = document.createElement('style'); style.textContent = css; document.head.append(style);
  const panel = document.createElement('aside'); panel.className = 'arcade-playground';
  panel.innerHTML = `<header><strong>ARCADE SHOOTING PLAYGROUND</strong><button data-exit>Back to Debug</button></header>
    <p>Move freely · Tap K / B to shoot or queue a finish · C + K / RB + B to curl · R / View to reset</p>
    <div class="arcade-presets"><label>Practice <select data-preset></select></label><button data-reset>Reset preset</button></div>
    <details open class="arcade-camera-preview"><summary>Thursday Night · camera prototype</summary>
    <div class="arcade-actions"><button type="button" data-camera-preview aria-pressed="false">Try Thursday Night</button></div>
    <p class="arcade-note">Debug only. Camera stays on your shooter. The camera keeps a fixed orientation through possession changes and halftime. Move with the stick to test the view.</p></details>
    <details><summary>Tuning & analysis</summary><div class="arcade-controls"></div><div class="arcade-actions"></div>
    <p class="arcade-note">Overrides are temporary. Finishing and technique default to the existing Shooting rating. Batches use frozen conditions; calculator estimates are not recorded as goals. Power is automatic in both systems. Curve sweet spot sets bend at 65% power; stronger strikes scale from there. Legacy uses the original targeting calculator with the same physical flight world.</p></details>
    <output class="arcade-summary" aria-live="polite"></output><details class="arcade-analysis" hidden><summary>Last shot analysis</summary><pre></pre></details>
    <details class="arcade-history"><summary>Shot history & statistics</summary><pre data-stats></pre><select data-history aria-label="Inspect shot history"></select><pre data-record></pre></details>`;
  h.parent.append(panel);
  let cameraPreview = false;
  const cameraButton = panel.querySelector<HTMLButtonElement>('[data-camera-preview]')!;
  function updateCameraPreview(focusPitch = true) {
    cameraButton.textContent = cameraPreview ? 'Use regular camera' : 'Try Thursday Night';
    cameraButton.setAttribute('aria-pressed', String(cameraPreview));
    h.cameraPreview(cameraPreview);
    if (focusPitch) h.parent.querySelector<HTMLCanvasElement>('canvas')?.focus({preventScroll:true});
  }
  cameraButton.onclick = () => { cameraPreview = !cameraPreview; updateCameraPreview(); };
  const refreshCameraCoordinates = mountThursdayCameraTuner(panel.querySelector('.arcade-camera-preview')!, h.cameraTuning, h.cameraCoordinates, () => {
    cameraPreview = true; updateCameraPreview(false);
  });


  const controls = panel.querySelector<HTMLElement>('.arcade-controls')!;
  const actions = panel.querySelector<HTMLElement>('.arcade-controls + .arcade-actions')!;
  const summary = panel.querySelector<HTMLOutputElement>('.arcade-summary')!;
  const stats = panel.querySelector<HTMLElement>('[data-stats]')!;
  const inspection = panel.querySelector<HTMLElement>('[data-record]')!;
  const historySelect = panel.querySelector<HTMLSelectElement>('[data-history]')!;
  const settings = {
    system: readPlayerControlMode(1) === 'arcade' ? 'Arcade' : 'Legacy', modifier: 'Controller Input', shooting: -1, finishing: -1, technique: -1,
    chemistry: false, burn: false, seed: 42, lockSeed: false, keeper: true, ability: 80, mannequins: true,
    formation: 'Central wall', replenish: true, delay: .25, timeout: 12,
    analysis: false, predictions: false, actual: false, colliders: false, targets: false, lanes: false, coverage: false,
  };
  const shotBuffer = new ArcadeShotBuffer();
  let requestedCurve = false;
  const tuning: ShootingTuning = { ...defaultTuning };
  function label(text: string, node: HTMLElement) { const l = document.createElement('label'); l.append(text, node); controls.append(l); }
  function select(text: string, choices: string[], initial: string, change: (value: string) => void) {
    const s = document.createElement('select'); for (const choice of choices) s.add(new Option(choice, choice)); s.value = initial;
    s.onchange = () => change(s.value); label(text, s); return s;
  }
  function number(text: string, value: number, min: number, max: number, step: number, change: (value: number) => void) {
    const input = document.createElement('input'); input.type = 'number'; input.value = String(value); input.min = String(min); input.max = String(max); input.step = String(step);
    input.onchange = () => { if (Number.isFinite(input.valueAsNumber)) { const n = Math.max(min, Math.min(max, input.valueAsNumber)); input.value = String(n); change(n); } }; label(text, input); return input;
  }
  const checks = new Map<string, HTMLInputElement>();
  function check(text: string, key: keyof typeof settings) {
    const input = document.createElement('input'); input.type = 'checkbox'; input.checked = !!settings[key];
    input.onchange = () => { (settings as Record<string, unknown>)[key] = input.checked; if (key === 'mannequins') arrange(); refresh(); }; label(text, input); checks.set(key, input);
  }
  function button(text: string, fn: () => void) { const b = document.createElement('button'); b.textContent = text; b.onclick = fn; actions.append(b); return b; }
  select('Shooting system', ['Arcade','Legacy'], settings.system, v => settings.system = v);
  const chooseActor = (text: string, keeper: boolean) => {
    const current = keeper ? h.keeperName() : h.shooter();
    const s = select(text, [...new Set([current, ...h.names])], current, async name => {
      s.disabled = true;
      try { await h.selectPlayer(name, keeper); if (keeper) { settings.ability = h.context().keeper?.ability ?? 80; abilityInput.value = String(settings.ability); } }
      catch { summary.textContent = 'Could not load player. Try again.'; }
      finally { s.disabled = false; }
    }); return s;
  };
  chooseActor('Shooter', false); chooseActor('Goalkeeper', true);
  for (const key of ['shooting','finishing','technique'] as const) number(`${key} override (−1 = player)`, settings[key], -1, 100, 1, v => settings[key] = v);
  select('Shot modifier', ['Controller Input','Standard','Curled'], settings.modifier, v => settings.modifier = v);
  select('Curve direction', ['Automatic','Left','Right'], 'Automatic', v => tuning.direction = v === 'Automatic' ? 0 : v === 'Left' ? -1 : 1);
  function slider(text: string, value: number, min: number, max: number, step: number, change: (value: number) => void) {
    const group = document.createElement('span'); group.className = 'arcade-slider';
    const input = document.createElement('input'), output = document.createElement('output');
    input.type = 'range'; input.min = String(min); input.max = String(max); input.step = String(step); input.value = String(value);
    input.setAttribute('aria-label', text); output.textContent = String(value);
    input.oninput = () => { output.textContent = input.value; change(input.valueAsNumber); };
    group.append(input, output); label(text, group);
  }
  slider('Curve sweet spot (m at 65% power)', tuning.curveSweetSpot, 0, 8, .1, v => tuning.curveSweetSpot = v);
  slider('Curve strength multiplier', tuning.curveMultiplier, 0, 3, .1, v => tuning.curveMultiplier = v);
  slider('Maximum bend (m)', tuning.maxCurve, 0, 10, .1, v => tuning.maxCurve = v);
  slider('Curve scaling with power', tuning.curvePowerResponse, .2, 3, .05, v => tuning.curvePowerResponse = v);
  for (const key of ['distanceWeight','angleWeight','pressureWeight','accuracyScale'] as const) number(key, tuning[key], 0, 2, .01, v => tuning[key] = v);
  number('Endpoint tolerance (m)', tuning.endpointTolerance, .0001, .2, .001, v => tuning.endpointTolerance = v);
  check('Chemistry bonus', 'chemistry'); check('Burn mode', 'burn'); number('Random seed', settings.seed, 0, 2147483647, 1, v => { settings.seed = v; sequence = 0; }); check('Lock random seed', 'lockSeed');
  check('Goalkeeper enabled', 'keeper'); const abilityInput = number('Keeper ability', settings.ability, 1, 100, 1, v => settings.ability = v);
  check('Training mannequins', 'mannequins');
  const formationSelect = select('Wall configuration', Object.keys(formations), settings.formation, v => { settings.formation = v; arrange(); });
  check('Automatic replenishment', 'replenish'); number('Replenishment delay (s)', settings.delay, 0, 2, .05, v => settings.delay = v);
  number('Ball timeout (s)', settings.timeout, 5, 30, 1, v => settings.timeout = v);
  check('Shot analysis', 'analysis'); check('Both predicted paths', 'predictions'); check('Actual trajectories', 'actual'); check('Intended / actual targets', 'targets'); check('Mannequin colliders', 'colliders'); check('Direct shooting lanes', 'lanes'); check('Goal / keeper coverage', 'coverage');
  const balls: { flight: ShotFlight; sprite: T.Sprite; reported: boolean; record: RecordEntry }[] = [];
  const mannequins = new T.Group(), overlays = new T.Group(); h.scene.add(mannequins, overlays);
  let obstacles: Barrier[] = [], pending = -1, simulationEpoch = 0, sequence = 0;
  type RecordEntry = { shooter: string; system: string; flight: ShotFlight; mode: 'Live' | 'Physics batch' };
  const records: RecordEntry[] = [];
  let lastShot: ArcadeShot | null = null, lastPair: ReturnType<typeof pairedComparison> | null = null;
  const totals = { shots: 0, goals: 0, saves: 0, blocks: 0, wide: 0, woodwork: 0, onTarget: 0, power: 0, probability: 0, curvature: 0,
    standard: { shots: 0, goals: 0, blocks: 0 }, curled: { shots: 0, goals: 0, blocks: 0 }, types: {} as Record<string,number> };
  function disposeGroup(group: T.Group) { for (const object of [...group.children]) { object.traverse(child => { const mesh = child as T.Mesh; mesh.geometry?.dispose(); if (Array.isArray(mesh.material)) mesh.material.forEach(m => m.dispose()); else mesh.material?.dispose(); }); group.remove(object); } }
  function arrange() {
    disposeGroup(mannequins);
    obstacles = settings.mannequins ? formations[settings.formation].map(([x,z]) => ({ x, z, radius: .32, height: 1.85 })) : [];
    for (const o of obstacles) {
      const figure = new T.Group(); figure.position.set(o.x,0,o.z);
      const dark = new T.MeshBasicMaterial({color:0x332a18}), yellow = new T.MeshBasicMaterial({color:0xffca28});
      const part = (geometry: T.BufferGeometry, y: number, material: T.Material, x = 0) => { const m = new T.Mesh(geometry,material); m.position.set(x,y,0); figure.add(m); };
      part(new T.CylinderGeometry(.44,.44,.09,8),.045,dark);
      part(new T.BoxGeometry(.17,1.55,.17),.8,dark);
      part(new T.BoxGeometry(.3,.91,.64),1.12,dark);
      part(new T.BoxGeometry(.33,.82,.54),1.12,yellow);
      part(new T.SphereGeometry(.23,8,6),1.67,dark);
      part(new T.SphereGeometry(.19,8,6),1.68,yellow,.04);
      mannequins.add(figure);
    }
  }
  function context(curled = false): ShotContext {
    const base = h.context();
    return { ...base, shooting: settings.shooting < 0 ? base.shooting : settings.shooting,
      finishing: settings.finishing < 0 ? base.finishing : settings.finishing, technique: settings.technique < 0 ? base.technique : settings.technique,
      curled: settings.modifier === 'Controller Input' ? curled : settings.modifier === 'Curled',
      obstacles: obstacles.map(o => ({ ...o })), chemistry: settings.chemistry, burn: settings.burn,
      keeper: settings.keeper ? { x:h.keeper.position.x, z:h.keeper.position.z, ability:settings.ability } : null, seed: settings.seed };
  }
  function describe(record: RecordEntry) {
    const s = record.flight.shot;
    return `${record.shooter} · ${record.system} · ${record.mode}\n${s.requestedType} · ${s.characteristics} · ${record.flight.outcome}\nDistance ${s.distance.toFixed(1)}m · angle ${(s.angle*100).toFixed(0)}%\nAutomatic power ${(s.power*100).toFixed(0)}% · intended ${(s.intendedPower*100).toFixed(0)}%\nPower capacity ${(s.powerCapacity*100).toFixed(0)}% · execution error ${(s.powerError*100).toFixed(1)} points · speed ${s.launchSpeed.toFixed(1)}m/s\nShooting ${s.shooting} · Finishing ${s.finishing}\nDirect lane ${s.directLaneObstructed?'obstructed':'clear'} · exposed lanes ${(s.exposedGoalArea*100).toFixed(0)}%\nCurve ${s.curvature.toFixed(2)}m · ${s.curveDirection < 0 ? 'Left' : s.curveDirection > 0 ? 'Right' : 'None'}\nChance quality ${(s.chanceQuality*100).toFixed(1)}%\nEstimated goal probability ${(s.estimatedProbability*100).toFixed(1)}% (estimate only)\nSeed ${s.seed}\nIntended ${JSON.stringify(s.intendedTarget)}\nActual ${JSON.stringify(s.actualTarget)}\nModifiers\n${Object.entries(s.modifiers).map(([k,v]) => `${k}: ${v>=0?'+':''}${(v*100).toFixed(1)}`).join('\n')}`;
  }
  function report(record: RecordEntry) {
    const b = record.flight, s = b.shot, kind = s.requestedType === 'Curled' ? totals.curled : totals.standard;
    totals.shots++; totals.goals += +(b.outcome==='Goal'); totals.saves += +(b.outcome==='Save'); totals.blocks += +b.blocked;
    totals.wide += +(b.outcome==='Wide'); totals.woodwork += +b.woodwork; totals.onTarget += +['Goal','Save'].includes(b.outcome);
    totals.power += s.power; totals.probability += s.estimatedProbability; totals.curvature += s.curvature;
    kind.shots++; kind.goals += +(b.outcome==='Goal'); kind.blocks += +b.blocked;
    totals.types[s.characteristics] = (totals.types[s.characteristics] ?? 0) + 1;
    records.unshift(record); if (records.length > 100) records.pop();
  }
  function refresh() {
    const n = Math.max(1, totals.shots), pct = (x: number, count = n) => `${(100*x/Math.max(1,count)).toFixed(1)}%`;
    stats.textContent = `${totals.shots} resolved shots (live + physics batches)\nGoals ${totals.goals} · saves ${totals.saves} · blocks ${totals.blocks}\nOff target ${totals.wide} · woodwork ${totals.woodwork}\nConversion ${pct(totals.goals)} · on target ${pct(totals.onTarget)}\nAverage power ${pct(totals.power)} · predicted ${pct(totals.probability)}\nAverage curvature ${(totals.curvature/n).toFixed(2)}m\nStandard: ${totals.standard.shots} shots · ${pct(totals.standard.goals,totals.standard.shots)} goals · ${pct(totals.standard.blocks,totals.standard.shots)} blocked\nCurled: ${totals.curled.shots} shots · ${pct(totals.curled.goals,totals.curled.shots)} goals · ${pct(totals.curled.blocks,totals.curled.shots)} blocked\nTypes: ${JSON.stringify(totals.types)}${lastPair?`\nPaired endpoint deviation ${lastPair.deviation.toExponential(2)}m · ${lastPair.passed?'PASS':'FAIL'}`:''}`;
    const old = historySelect.selectedIndex; historySelect.replaceChildren();
    records.forEach((r,i) => historySelect.add(new Option(`${i+1}. ${r.shooter} · ${r.flight.shot.requestedType} · ${r.flight.outcome} · seed ${r.flight.shot.seed}`,String(i))));
    historySelect.selectedIndex = Math.max(0, Math.min(old,records.length-1));
    inspection.textContent = records[historySelect.selectedIndex] ? describe(records[historySelect.selectedIndex]) : 'Shoot to start a history (last 100).';
    const analysis = panel.querySelector<HTMLDetailsElement>('.arcade-analysis')!; analysis.hidden = !settings.analysis;
    if (records[0]) analysis.querySelector('pre')!.textContent = describe(records[0]);
  }
  historySelect.onchange = () => inspection.textContent = describe(records[historySelect.selectedIndex]);
  function clear() { for (const b of balls) { h.scene.remove(b.sprite); b.sprite.material.dispose(); } balls.length=0; pending=-1; shotBuffer.clear(); requestedCurve=false; }
  function reset() {
    clear(); simulationEpoch++; sequence=0; lastShot=null; lastPair=null;
    const preset = presetSelect.value;
    settings.keeper = !['Open Goal','Curve Sweet Spot Test'].includes(preset);
    settings.burn = preset === 'Burn Shot';
    settings.formation = ['Open Goal','One-on-One','Direct Strike','Long-Range Strike','Tight Angle','Burn Shot'].includes(preset) ? 'None' : preset === 'Free-Kick Wall' ? 'Central wall' : preset === 'Curved Shot Opportunity' ? 'Central wall' : 'Central wall';
    settings.mannequins = settings.formation !== 'None';
    for (const [key,input] of checks) input.checked = !!settings[key as keyof typeof settings];
    formationSelect.value=settings.formation; arrange();
    const [x,z] = preset === 'Long-Range Strike' ? [-10,0] : preset === 'Tight Angle' ? [17,8] : preset === 'One-on-One' ? [15,0] : [7,0];
    h.resetPlayer(x,z); h.keeper.position.set(h.context().goalX-1.4,0,0); h.replenish(); refresh();
    summary.textContent = `${preset} · Ready`;
  }
  const presetSelect = panel.querySelector<HTMLSelectElement>('[data-preset]')!;
  presets.forEach(p => presetSelect.add(new Option(p,p))); presetSelect.onchange=reset;
  panel.querySelector<HTMLButtonElement>('[data-reset]')!.onclick=reset;
  panel.querySelector<HTMLButtonElement>('[data-exit]')!.onclick=h.exit;
  button('Reset player position', () => { h.resetPlayer(7,0); h.replenish(); });
  button('Feed aerial ball', () => { clear(); h.feedAerial(); summary.textContent='Incoming ball · tap B to queue a finish'; });
  button('Clear previous balls', () => { clear(); h.replenish(); }); button('Reset playground',reset);
  button('Reset statistics', () => { simulationEpoch++; records.length=0; for (const key of ['shots','goals','saves','blocks','wide','woodwork','onTarget','power','probability','curvature'] as const) totals[key]=0; totals.standard={shots:0,goals:0,blocks:0}; totals.curled={shots:0,goals:0,blocks:0}; totals.types={}; refresh(); });
  const countSelect = select('Batch size',['10','100','1000'],'100',()=>{});
  const modeSelect = select('Simulation',['Calculator only','Full physical flight'],'Calculator only',()=>{});
  const batchButton = button('Run shot batch', async () => {
    const epoch = ++simulationEpoch, count=Number(countSelect.value), frozen=context(), name=h.shooter(), selectedSystem=settings.system, frozenTuning={...tuning}, physical = modeSelect.value==='Full physical flight';
    batchButton.disabled=true; let predicted=0;
    try {
      for (let i=0;i<count;i++) {
        if (epoch!==simulationEpoch) return;
        const c={...frozen,seed:frozen.seed+i}, s=calculate(c, frozenTuning, selectedSystem); predicted+=s.estimatedProbability;
        if(physical) report({shooter:name,system:selectedSystem,flight:simulateFlight(s,c,h.tracking()),mode:'Physics batch'});
        if(i%20===0) { summary.textContent=`Simulating ${i+1}/${count}…`; await new Promise<void>(resolve=>setTimeout(resolve,0)); }
      }
      summary.textContent=!physical?`${count} calculator shots · average predicted ${(predicted/count*100).toFixed(1)}% · no physical outcomes recorded`:`${count} physical shots complete`; refresh();
    } finally { batchButton.disabled=false; }
  });
  button('Compare standard + curled', () => {
    const c=context(); lastPair=pairedComparison(c,tuning); lastShot=lastPair.curled;
    const a=simulateFlight(lastPair.standard,c,h.tracking()), b=simulateFlight(lastPair.curled,c,h.tracking());
    summary.textContent=`${lastPair.passed?'PASS':'FAIL'} · same target / accuracy · endpoint Δ ${lastPair.deviation.toExponential(2)}m · Standard ${a.outcome} / Curled ${b.outcome} · reproducible ${lastPair.reproducible?'yes':'no'}`;
    settings.predictions=true; checks.get('predictions')!.checked=true; refresh();
  });
  function calculate(c: ShotContext, tune=tuning, system=settings.system): ArcadeShot {
    const s=calculateArcadeShot(c,tune);
    if(system!=='Legacy') return s;
    const legacy=planShot(c.origin.x,c.origin.z,c.keeper?.z??0,s.power,c.goalX,c.origin.x,c.keeper?.x??c.goalX-1.4,seededRandom(c.seed),!!c.keeper);
    // Preserve the legacy calculator as a reference; physical saves and blocks
    // still use the shared flight world, so its Save result is not rolled twice.
    const target={x:c.goalX,y:legacy.result==='Over'?3.1:legacy.result==='Crossbar'?c.goalHeight:.5,z:legacy.targetZ};
    const duration=Math.max(.18,Math.hypot(c.goalX-c.origin.x,target.z-c.origin.z)/s.launchSpeed);
    return {...s,actualTarget:target,intendedTarget:target,duration,velocity:{x:(target.x-c.origin.x)/duration,y:(target.y-c.origin.y)/duration+8.5*duration,z:(target.z-c.origin.z)/duration},acceleration:{x:0,y:-17,z:0},requestedType:'Standard',curvature:0,curveDirection:0,characteristics:'Legacy strike'};
  }
  function queueShot(curled: boolean) {
    shotBuffer.queue(curled, performance.now());
    summary.textContent=`${curled?'Curled shot':'Shot'} queued · waiting for contact`;
  }
  function requestShot(curled: boolean) { requestedCurve=curled; }
  function shoot() {
    // Context and power are sampled at contact, including queued aerial finishes.
    const c=context(requestedCurve); c.seed += settings.lockSeed ? 0 : sequence++;
    const s=calculate(c); requestedCurve=false; lastShot=s; lastPair=pairedComparison(c,tuning);
    const flight=newFlight(s), sprite=h.ball.clone(); sprite.material=h.ball.material.clone(); sprite.visible=true; sprite.position.copy(h.ball.position); h.scene.add(sprite);
    balls.push({flight,sprite,reported:false,record:{shooter:h.shooter(),system:settings.system,flight,mode:'Live'}});
    pending=settings.delay; summary.textContent=`${h.shooter()} · ${s.requestedType} · automatic power ${(s.power*100).toFixed(0)}%`;
    return s;
  }
  function line(points: {x:number;y:number;z:number}[], color:number) { const geometry=new T.BufferGeometry().setFromPoints(points.map(p=>new T.Vector3(p.x,p.y,p.z))); overlays.add(new T.Line(geometry,new T.LineBasicMaterial({color,depthTest:false,transparent:true,opacity:.8}))); }
  function draw() {
    disposeGroup(overlays);
    if(settings.predictions && lastPair) for(const [s,color] of [[lastPair.standard,0x7de8ff],[lastPair.curled,0xff86df]] as const) line(Array.from({length:65},(_,i)=>trajectoryPoint(s.origin,s.velocity,s.acceleration,s.duration*i/64)),color);
    if(settings.actual) for(const b of balls) line(b.flight.trail,0xffe583);
    if(settings.colliders) for(const o of obstacles) for(const y of [.08,o.height]) line(Array.from({length:33},(_,i)=>({x:o.x+Math.cos(i/32*Math.PI*2)*(o.radius+.18),y,z:o.z+Math.sin(i/32*Math.PI*2)*(o.radius+.18)})),0xff8c28);
    if(settings.targets && lastShot) for(const [p,color] of [[lastShot.intendedTarget,0x66ff88],[lastShot.actualTarget,0xff5566]] as const) { line([{...p,z:p.z-.2},{...p,z:p.z+.2}],color); line([{...p,y:p.y-.2},{...p,y:p.y+.2}],color); }
    if(settings.lanes) { const c=context(); for(const f of [-.78,-.4,0,.4,.78]) line([c.origin,{x:c.goalX,y:.3,z:f*c.halfWidth}],0x839aab); }
    if(settings.coverage) { const c=context(), k=h.keeper.position; line([{x:c.goalX,y:0,z:-c.halfWidth},{x:c.goalX,y:c.goalHeight,z:-c.halfWidth},{x:c.goalX,y:c.goalHeight,z:c.halfWidth},{x:c.goalX,y:0,z:c.halfWidth}],0x66ff88); if(settings.keeper) line(Array.from({length:33},(_,i)=>({x:k.x,y:.7+Math.sin(i/32*Math.PI*2)*1.12,z:k.z+Math.cos(i/32*Math.PI*2)*.82})),0xff7755); }
  }
  let accumulator=0, overlayClock=0;
  let threat: ShotFlight | undefined;
  function update(dt:number) {
    refreshCameraCoordinates();
    h.keeper.visible=settings.keeper;
    const foot=h.playerPosition();
    for(const o of obstacles) {
      const dx=foot.x-o.x, dz=foot.z-o.z, d=Math.hypot(dx,dz), radius=o.radius+.3;
      if(d<radius) { foot.x=o.x+(d>1e-6?dx/d:1)*radius; foot.z=o.z+(d>1e-6?dz/d:0)*radius; }
    }
    if(pending>=0) { pending=Math.max(0,pending-dt); if(settings.replenish && pending===0 && h.ready()) { pending=-1; h.replenish(); } }
    accumulator+=Math.min(.1,dt);
    const world=context();
    while(accumulator>=1/120) {
      accumulator-=1/120;
      threat=selectThreat(balls.map(b=>b.flight),h.keeper.position.x);
      if(settings.keeper) stepKeeper(h.keeper.position,threat,1/120,world.goalX-1.4,h.tracking(),settings.ability,h.ball.position.z);
      for(const b of balls) {
        stepFlight(b.flight,1/120,world,settings.keeper?{x:h.keeper.position.x,y:h.keeper.position.y,z:h.keeper.position.z,ability:settings.ability}:null);
        if(!b.reported && b.flight.outcome!=='In flight') { b.reported=true; report(b.record); h.feedback(b.flight.outcome,b.flight.position); summary.textContent=`${b.record.shooter} · ${b.flight.shot.requestedType} · ${b.flight.outcome}`; refresh(); }
      }
    }
    for(let i=balls.length-1;i>=0;i--) { const b=balls[i]; b.sprite.position.set(b.flight.position.x,b.flight.position.y,b.flight.position.z);
      if(b.flight.age>settings.timeout || (b.reported && b.flight.age-b.flight.resolvedAt>2.5)) { h.scene.remove(b.sprite); b.sprite.material.dispose(); balls.splice(i,1); }
    }
    overlayClock+=dt; if(overlayClock>.08) { draw(); overlayClock=0; }
  }
  arrange(); refresh();
  return { queueShot, requestShot, takeQueuedShot: () => shotBuffer.take(performance.now()),
    get hasQueuedShot(){ return !!shotBuffer.peek(performance.now()); }, cancelQueuedShot: () => shotBuffer.clear(), shoot, update, reset, get waiting(){return pending>=0;}, get threat(){return threat;}, get legacy(){return settings.system==='Legacy';}, get keeperEnabled(){return settings.keeper;} };
}
