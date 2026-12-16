import entries from './vibeReactionCatalog.json';

export const vibeReactionIds = ['vibe_taking_break', 'vibe_disengaging', 'vibe_frustrated', 'vibe_settled', 'vibe_thriving'] as const;
export type VibeReactionId = typeof vibeReactionIds[number];
export type VibeReaction = {
  file: string; cell: number; columns: number; rows: number; frames: number; fps: number;
  /** Fixed anchor in every frame. Never trim individual frames (hops must leave the ground). */
  anchorX: number; groundY: number; standingHeight: number;
};
const catalog = entries as Record<string, Partial<Record<VibeReactionId, VibeReaction>>>;
const art = import.meta.glob<string>('./art/*.png', { eager: true, query: '?url', import: 'default' });
export function reactionForVibe(score: number): VibeReactionId {
  return vibeReactionIds[Math.floor((Math.max(1, Math.min(15, Number.isFinite(score) ? score : 1)) - 1) / 3)];
}
export function vibeReaction(player: string, id: string): VibeReaction | undefined {
  const spec = catalog[player]?.[id as VibeReactionId];
  if (!spec || !art[`./art/${spec.file}`] || spec.frames < 1 || spec.fps <= 0 || spec.cell <= 0 || spec.standingHeight <= 0 || spec.columns < 1 || spec.rows < 1 || spec.frames > spec.columns * spec.rows) return undefined;
  return spec;
}
export function reactionFrame(elapsed: number, frames: number, fps: number) {
  return Math.min(frames - 1, Math.max(0, Math.floor(elapsed * fps)));
}
export function drawReactionFrame(ctx: CanvasRenderingContext2D, image: HTMLImageElement, spec: VibeReaction, frame: number, center: number, ground: number, scale: number) {
  const index = Math.max(0, Math.min(spec.frames - 1, frame));
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(image, (index % spec.columns) * spec.cell, Math.floor(index / spec.columns) * spec.cell, spec.cell, spec.cell,
    center - spec.anchorX * scale, ground - spec.groundY * scale, spec.cell * scale, spec.cell * scale);
}
const images = new Map<string, Promise<HTMLImageElement>>();
function load(spec: VibeReaction) {
  const url = art[`./art/${spec.file}`];
  let image = images.get(url);
  if (!image) {
    image = (async () => {
      const result = new Image(); result.src = url; await result.decode();
      if (result.naturalWidth !== spec.cell * spec.columns || result.naturalHeight !== spec.cell * spec.rows) throw new Error('Vibe reaction sheet dimensions do not match metadata');
      return result;
    })();
    images.set(url, image);
  }
  return image;
}
/** Decode before the reveal so an immediate reaction can share the sound cue. */
export async function prepareVibeReaction(player: string, score: number) {
  const spec = vibeReaction(player, reactionForVibe(score));
  if (spec) await load(spec).catch(() => {});
}
/** One presentation owns one player; repeated play() calls cannot restart it. */
export function createVibeReactionPlayer(host: HTMLElement, player: string, options: { reduced?: boolean } = {}) {
  let played = false, disposed = false, raf = 0;
  let canvas: HTMLCanvasElement | undefined;
  const originalBackground = host.style.backgroundImage;
  return {
    play(score: number) {
      if (played || disposed) return;
      played = true;
      const spec = vibeReaction(player, reactionForVibe(score));
      // Keep the already visible standing sprite when a sheet is absent or fails to decode.
      if (!spec) return;
      void load(spec).then(image => {
        if (disposed || !host.isConnected) return;
        canvas = document.createElement('canvas'); canvas.width = 384; canvas.height = 448;
        canvas.className = 'vibe-reaction-sprite'; canvas.setAttribute('aria-hidden', 'true');
        host.append(canvas); host.style.backgroundImage = 'none';
        const ctx = canvas.getContext('2d')!, start = performance.now();
        const tick = (now: number) => {
          if (disposed) return;
          const frame = options.reduced ? spec.frames - 1 : reactionFrame((now-start)/1000, spec.frames, spec.fps);
          ctx.clearRect(0,0,384,448);
          drawReactionFrame(ctx,image,spec,frame,192,448,320/spec.standingHeight);
          if (frame < spec.frames - 1) raf = requestAnimationFrame(tick);
        };
        tick(start);
      }).catch(() => {});
    },
    dispose() { disposed = true; cancelAnimationFrame(raf); canvas?.remove(); host.style.backgroundImage = originalBackground; },
  };
}
