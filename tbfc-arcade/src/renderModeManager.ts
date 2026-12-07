import { setMarkerVisibility } from './renderMarkerVisibility';
import { setting } from './settingsService';
import * as T from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { retroFragmentShader } from './retroShader';
import { effectiveRenderEffects, normalizeRenderPreferences, readRenderPreferences, renderChangeEvent, renderModes, renderStorageKey, retroTargetSize, saveRenderPreferences, type RenderPreferences } from './renderModes';

/** One scene target and one fused display pass; Clean never allocates either.
 * Wrapping only default-framebuffer draws also covers Replay's independent camera.
 * Reflection probes and other offscreen renders continue through the original renderer.
 */
export function installRenderModes(renderer: T.WebGLRenderer) {
  let preferences = readRenderPreferences();
  let target: T.WebGLRenderTarget | undefined;
  let material: T.ShaderMaterial | undefined;
  let quad: FullScreenQuad | undefined;
  let failed = false, disposed = false, comparing = false;
  let captureRequested = false, capturing = false;
  const disabled = new Set<string>();
  const originalRender = renderer.render;
  const originalDispose = renderer.dispose;
  const originalShaderError = renderer.debug.onShaderError;
  const size = new T.Vector2();
  const viewport = new T.Vector4();
  const scissor = new T.Vector4();
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const markers: { object: T.Object3D; element: HTMLSpanElement; ball: boolean }[] = [];
  const position = new T.Vector3();
  const overlay = document.createElement('div');
  Object.assign(overlay.style, { position: 'absolute', inset: '0', pointerEvents: 'none', overflow: 'hidden', zIndex: '2' });
  overlay.setAttribute('aria-hidden', 'true');
  renderer.domElement.parentElement?.append(overlay);
  const fps = document.createElement('div');
  Object.assign(fps.style, {position:'absolute',right:'12px',top:'12px',zIndex:'3',background:'#08100ddd',color:'#fffbe2',padding:'5px 8px',font:'12px monospace',pointerEvents:'none'});
  fps.hidden = true;
  renderer.domElement.parentElement?.append(fps);
  let fpsStart = performance.now(), fpsFrames = 0;
  const update = (p: RenderPreferences) => { preferences = p; };
  const changed = (event: Event) => update(normalizeRenderPreferences((event as CustomEvent).detail));
  const stored = (event: StorageEvent) => { if (event.key === renderStorageKey || event.key === null) update(readRenderPreferences()); };
  const message = (event: MessageEvent) => {
    if (event.origin !== location.origin || event.source !== window.parent) return;
    if (event.data?.type === renderChangeEvent) update(normalizeRenderPreferences(event.data.preferences));
    if (event.data?.type === 'tbfc-render-compare') comparing = event.data.active === true;
    if (import.meta.env.DEV && event.data?.type === 'tbfc-render-capture') captureRequested = true;
  };
  const contextLost = () => { failed = true; };
  const contextRestored = () => { failed = false; disabled.clear(); release(); };
  function release() { target?.dispose(); material?.dispose(); quad?.dispose(); target = undefined; material = undefined; quad = undefined; }
  window.addEventListener(renderChangeEvent, changed);
  window.addEventListener('storage', stored);
  window.addEventListener('message', message);
  renderer.domElement.addEventListener('webglcontextlost', contextLost);
  renderer.domElement.addEventListener('webglcontextrestored', contextRestored);
  function fallback(error: unknown) {
    console.warn('[render modes] Restoring Clean presentation', error);
    disabled.add(preferences.mode);
    preferences = { ...preferences, mode: 'clean' };
    saveRenderPreferences(preferences);
    if (window.parent !== window) window.parent.postMessage({ type: 'tbfc-render-fallback' }, location.origin);
    release();
  }
  function initialize() {
    target = new T.WebGLRenderTarget(1, 1, { type: T.HalfFloatType, minFilter: T.NearestFilter, magFilter: T.NearestFilter, depthBuffer: true });
    const uniforms: Record<string, { value: unknown }> = {};
    for (const key of ['mode','strength','trackingLine','scanlines','glow','curvature','vignette','mask','grain','bleed','softness','distortion','grid','precisionBits','dithering','palette','time']) uniforms[key] = { value: 0 };
    uniforms.sceneTexture = { value: target.texture };
    uniforms.sourceSize = { value: new T.Vector2() };
    uniforms.outputSize = { value: new T.Vector2() };
    material = new T.ShaderMaterial({ name: 'TBFC Retro Display', uniforms, depthTest: false, depthWrite: false, toneMapped: true,
      vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: retroFragmentShader });
    quad = new FullScreenQuad(material);
  }
  renderer.debug.onShaderError = (gl, program, vertex, fragment) => {
    // Only our shader is a presentation failure. Preserve diagnostics for game materials.
    if ((gl.getShaderSource(fragment) || '').includes('uniform vec2 sourceSize, outputSize')) failed = true;
    if (originalShaderError) originalShaderError(gl, program, vertex, fragment);
    else console.error(gl.getProgramInfoLog(program), gl.getShaderInfoLog(fragment));
  };
  renderer.render = function(scene, camera) {
    if (renderer.getRenderTarget() || disposed) { originalRender.call(renderer, scene, camera); return; }
    const mode = comparing ? 'clean' : preferences.mode;
    if (failed && !renderer.getContext().isContextLost()) { fallback('Shader compilation failed'); failed = false; }
    const active = (mode !== 'clean' || setting('renderScale') !== 1) && !disabled.has(mode) && !failed;
    if (!active) originalRender.call(renderer, scene, camera);
    else {
      const autoClear = renderer.autoClear;
      const scissorTest = renderer.getScissorTest();
      renderer.getViewport(viewport); renderer.getScissor(scissor);
      try {
        if (!target) initialize();
        renderer.getDrawingBufferSize(size);
        const effects = effectiveRenderEffects(mode === 'clean' ? { ...preferences, mode: 'clean' } : preferences, motion.matches);
        const pixelated = mode === 'console-16bit' || mode === 'pocket-retro';
        const dimensions = pixelated ? retroTargetSize(size.x, size.y, effects.resolution) : retroTargetSize(Math.round(size.x * setting('renderScale')), Math.round(size.y * setting('renderScale')));
        const samples = pixelated ? 0 : Math.min(4, renderer.capabilities.maxSamples);
        if (target!.samples !== samples) { target!.samples = samples; target!.dispose(); }
        const resized = target!.width !== dimensions.width || target!.height !== dimensions.height;
        target!.setSize(dimensions.width, dimensions.height);
        const uniforms = material!.uniforms;
        uniforms.sourceSize.value.set(dimensions.width, dimensions.height);
        uniforms.outputSize.value.copy(size);
        uniforms.mode.value = renderModes.findIndex(m => m.id === mode);
        uniforms.strength.value = preferences.intensity / .7;
        for (const key of ['trackingLine','scanlines','glow','curvature','vignette','grain','bleed','softness','distortion','grid','palette'] as const) uniforms[key].value = effects[key];
        uniforms.mask.value = effects.mask ? 1 : 0;
        uniforms.precisionBits.value = effects.precision;
        uniforms.dithering.value = effects.dithering ? 1 : 0;
        uniforms.time.value = preferences.reducedMotion || preferences.reducedFlashing || motion.matches ? 0 : performance.now()/1000;
        renderer.autoClear = true;
        renderer.setScissorTest(false);
        renderer.setRenderTarget(target!);
        if (resized) {
          const gl = renderer.getContext();
          if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error('Retro framebuffer unsupported');
        }
        originalRender.call(renderer, scene, camera);
        renderer.setRenderTarget(null);
        // FullScreenQuad invokes renderer.render; bypass the wrapper for this one draw.
        renderer.render = originalRender;
        try { quad!.render(renderer); } finally { renderer.render = render; }
        if (failed) throw new Error('Retro shader could not compile');
      } catch (error) {
        renderer.setRenderTarget(null);
        fallback(error); failed = false;
        originalRender.call(renderer, scene, camera);
      } finally {
        renderer.autoClear = autoClear;
        renderer.setViewport(viewport); renderer.setScissor(scissor); renderer.setScissorTest(scissorTest);
      }
    }
    if (import.meta.env.DEV && captureRequested && !capturing) {
      captureRequested = false; capturing = true;
      const saved = preferences, wasComparing = comparing;
      const sheet = document.createElement('canvas');
      sheet.width = 1920; sheet.height = 3 * (540 + 44);
      const ctx = sheet.getContext('2d')!;
      const timings: { mode: string; renderMs: number }[] = [];
      try {
        comparing = false;
        for (const [i, preset] of renderModes.entries()) {
          preferences = { ...saved, mode: preset.id };
          // Synchronous renders share the exact scene, camera and simulation state.
          render(scene, camera); renderer.getContext().finish();
          const started = performance.now();
          for (let sample = 0; sample < 5; sample++) render(scene, camera);
          renderer.getContext().finish();
          timings.push({ mode: preset.name, renderMs: (performance.now() - started) / 5 });
          const x = (i % 2) * 960, y = Math.floor(i / 2) * 584;
          ctx.fillStyle = '#111b16'; ctx.fillRect(x,y,960,584);
          const scale = Math.min(960 / renderer.domElement.width, 540 / renderer.domElement.height);
          const w = renderer.domElement.width * scale, h = renderer.domElement.height * scale;
          ctx.drawImage(renderer.domElement, x+(960-w)/2, y+(540-h)/2,w,h);
          ctx.fillStyle = '#fff2dc'; ctx.font = 'bold 18px monospace';
          ctx.fillText(preset.name,x+16,y+568);
        }
        window.parent.postMessage({ type: 'tbfc-render-capture-result', image: sheet.toDataURL('image/png'), timings },location.origin);
      } finally { preferences = saved; comparing = wasComparing; capturing = false; render(scene,camera); }
    }
    fps.hidden = !setting('fpsCounter');
    if (!capturing) { fpsFrames++; const now = performance.now(); if(now-fpsStart >= 1000) { fps.textContent = `${Math.round(fpsFrames * 1000 / (now-fpsStart))} FPS`; fpsFrames=0; fpsStart=now; } }
    overlay.hidden = mode !== 'pocket-retro' && !setting('teamSymbols') && !setting('enhancedBall');
    if (!overlay.hidden) for (const marker of markers) {
      let visible = true;
      for (let node: T.Object3D | null = marker.object; node; node = node.parent) if (!node.visible) visible = false;
      marker.object.getWorldPosition(position);
      position.y += marker.ball ? 0 : .08;
      position.project(camera);
      setMarkerVisibility(marker.element,
        (mode === 'pocket-retro' || (marker.ball ? setting('enhancedBall') : setting('teamSymbols'))) &&
        visible && !!marker.object.parent && position.z >= -1 && position.z <= 1);
      marker.element.style.left = `${(position.x*.5+.5)*100}%`;
      marker.element.style.top = `${(-position.y*.5+.5)*100}%`;
    }
  };
  const render = renderer.render;
  function dispose() {
    if (disposed) return;
    disposed = true; release(); overlay.remove(); fps.remove();
    window.removeEventListener(renderChangeEvent, changed); window.removeEventListener('storage', stored); window.removeEventListener('message', message);
    window.removeEventListener('pagehide', dispose);
    renderer.domElement.removeEventListener('webglcontextlost', contextLost); renderer.domElement.removeEventListener('webglcontextrestored', contextRestored);
    renderer.render = originalRender; renderer.dispose = originalDispose; renderer.debug.onShaderError = originalShaderError;
  }
  renderer.dispose = () => { dispose(); originalDispose.call(renderer); };
  window.addEventListener('pagehide', dispose, { once: true });
  return {
    dispose,
    /** Native-resolution shape markers, independent of restricted kit colours. */
    identify(object: T.Object3D, side: 'home' | 'away' | 'ball' | 'official', keeper = false) {
      const element = document.createElement('span');
      element.textContent = side === 'official' ? 'R' : '';
      if (side === 'home' || side === 'away') {
        // Explicit silhouettes avoid font-dependent dots/diamonds converging at small sizes.
        element.innerHTML = `<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" style="display:block;overflow:visible">${side === 'home'
          ? '<path d="M8 1 L15 14 H1 Z" fill="#fffbe2" stroke="#101a12" stroke-width="2" stroke-linejoin="miter"/>'
          : '<rect x="2" y="2" width="12" height="12" fill="#101a12" stroke="#101a12" stroke-width="4"/><rect x="2" y="2" width="12" height="12" fill="none" stroke="#fffbe2" stroke-width="2"/>'}</svg>`;
        if (keeper) { const label = document.createElement('b'); label.textContent = 'K'; element.append(label); }
        Object.assign(element.style, { display:'inline-flex', alignItems:'center', gap:'2px' });
      }
      Object.assign(element.style, { position: 'absolute', transform: 'translate(-50%, -50%)', color: '#fffbe2', textShadow: '0 1px 2px #101a12, 1px 0 2px #101a12, -1px 0 2px #101a12', font: 'bold 11px sans-serif', lineHeight: '1', ...(side === 'ball' ? { width: '9px', height: '9px', border: '1px solid #fffbe2', borderRadius: '50%', boxShadow: '0 0 0 1px #182c20' } : {}) });
      setMarkerVisibility(element, false);
      overlay.append(element); markers.push({ object, element, ball: side === 'ball' });
    },
  };
}
