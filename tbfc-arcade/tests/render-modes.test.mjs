import test from 'node:test';
import assert from 'node:assert/strict';
import { defaultRenderPreferences, normalizeRenderPreferences, effectiveRenderEffects, retroTargetSize, renderModes, readRenderPreferences, renderStorageKey } from '../src/renderModes.ts';

test('new installs, unknown modes and future schemas recover to Clean', () => {
  for (const input of [null, 'crt', [], { version: 2, mode: 'vhs' }, { version: 1, mode: 'removed-preset' }]) assert.equal(normalizeRenderPreferences(input).mode, 'clean');
});
test('persisted values are bounded, finite and restricted to supported controls', () => {
  const p = normalizeRenderPreferences({ version: 1, mode: 'arcade-crt', intensity: Infinity, reducedMotion: 'true', overrides: { 'arcade-crt': { scanlines: 900, glow: -1, curvature: NaN, resolution: 180, mask: 'yes' }, 'pocket-retro': { resolution: 241, palette: 8, dithering: true }, 'console-16bit': { precision: 4 } } });
  assert.equal(p.intensity, .7); assert.equal(p.reducedMotion, false);
  assert.deepEqual(p.overrides['arcade-crt'], { scanlines: .6, glow: 0 });
  assert.deepEqual(p.overrides['pocket-retro'], { dithering: true });
  assert.deepEqual(p.overrides['console-16bit'], { precision: 4 });
});
test('all six presets survive a JSON round trip with their independent customizations', () => {
  const p = { ...defaultRenderPreferences(), overrides: { vhs: { bleed: .75 }, 'pocket-retro': { palette: 1, resolution: 180 } } };
  for (const mode of renderModes) {
    p.mode = mode.id;
    assert.deepEqual(normalizeRenderPreferences(JSON.parse(JSON.stringify(p))), p);
  }
});
test('accessibility wins over preset and custom analogue motion', () => {
  const p = { ...defaultRenderPreferences(), mode: 'vhs', overrides: { vhs: { distortion: 1, grain: .1 } } };
  assert.ok(effectiveRenderEffects(p).distortion > 0);
  assert.equal(effectiveRenderEffects(p, true).distortion, 0);
  assert.equal(effectiveRenderEffects({ ...p, reducedMotion: true }).distortion, 0);
  assert.equal(effectiveRenderEffects({ ...p, reducedFlashing: true }).grain, 0);
});
test('intensity leaves discrete palette, colour depth and resolution intact', () => {
  for (const mode of ['console-16bit', 'pocket-retro']) {
    const p = { ...defaultRenderPreferences(), mode, intensity: 0 };
    const e = effectiveRenderEffects(p);
    assert.equal(e.resolution, renderModes.find(m => m.id === mode).defaults.resolution);
    assert.equal(e.grid, 0); assert.equal(e.precision, 5);
  }
});
test('scanlines preserves original grading and all other effects are disabled', () => {
  const e = effectiveRenderEffects({ ...defaultRenderPreferences(), mode: 'scanlines' });
  assert.ok(e.scanlines > 0);
  for (const key of ['glow','curvature','vignette','grain','bleed','softness','distortion','grid']) assert.equal(e[key],0);
});
test('retro targets preserve aspect ratio at Steam Deck, HD, 1440p, 4K and ultrawide sizes', () => {
  for (const [w,h] of [[1280,800],[1920,1080],[2560,1440],[3840,2160],[3440,1440]]) {
    for (const resolution of [180,240,360,480]) {
      const s = retroTargetSize(w,h,resolution);
      assert.equal(s.height,resolution);
      assert.ok(Math.abs(s.width/s.height - w/h) <= .5/resolution);
    }
    assert.deepEqual(retroTargetSize(w,h), {width:w,height:h});
  }
  assert.deepEqual(retroTargetSize(320,180,480), {width:320,height:180});
  assert.deepEqual(retroTargetSize(0,0,240), {width:1,height:1});
});
test('corrupt or denied storage cannot block startup', () => {
  const previous = Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  try {
    Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem(key){assert.equal(key,renderStorageKey);return '{broken';}}});
    assert.deepEqual(readRenderPreferences(),defaultRenderPreferences());
    Object.defineProperty(globalThis,'localStorage',{configurable:true,get(){throw Error('denied');}});
    assert.deepEqual(readRenderPreferences(),defaultRenderPreferences());
  } finally { if(previous)Object.defineProperty(globalThis,'localStorage',previous);else delete globalThis.localStorage; }
});

test('CRT tracking strength persists discrete choices and respects comfort settings', () => {
  const defaults = { ...defaultRenderPreferences(), mode: 'arcade-crt' };
  assert.equal(effectiveRenderEffects(defaults).trackingLine, .5);
  for (const strength of [0, .5, 1]) {
    const p = normalizeRenderPreferences({ ...defaults, overrides: { 'arcade-crt': { trackingLine: strength } } });
    assert.equal(effectiveRenderEffects(p).trackingLine, strength);
    assert.equal(effectiveRenderEffects(p, true).trackingLine, 0);
    assert.equal(effectiveRenderEffects({ ...p, reducedMotion: true }).trackingLine, 0);
    assert.equal(effectiveRenderEffects({ ...p, reducedFlashing: true }).trackingLine, 0);
  }
  for (const invalid of [-1, .25, 2, NaN, '100%']) {
    const p = normalizeRenderPreferences({ ...defaults, overrides: { 'arcade-crt': { trackingLine: invalid } } });
    assert.equal(effectiveRenderEffects(p).trackingLine, .5);
  }
  for (const mode of renderModes.filter(m => m.id !== 'arcade-crt')) {
    assert.equal(effectiveRenderEffects({ ...defaults, mode: mode.id }).trackingLine, 0);
  }
});
