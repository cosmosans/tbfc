/** Device-local presentation preferences. Never part of a match or career save. */
export type RenderModeId =
  | "clean"
  | "arcade-crt"
  | "scanlines"
  | "console-16bit"
  | "vhs"
  | "pocket-retro";
export interface RenderEffects {
  resolution: number;
  precision: number;
  dithering: boolean;
  trackingLine: number;
  scanlines: number;
  glow: number;
  curvature: number;
  vignette: number;
  mask: boolean;
  grain: number;
  bleed: number;
  softness: number;
  distortion: number;
  grid: number;
  palette: number;
}
const base: RenderEffects = {
  resolution: 360,
  precision: 5,
  dithering: false,
  trackingLine: 0,
  scanlines: 0,
  glow: 0,
  curvature: 0,
  vignette: 0,
  mask: false,
  grain: 0,
  bleed: 0,
  softness: 0,
  distortion: 0,
  grid: 0,
  palette: 0,
};
export const renderModes: {
  id: RenderModeId;
  name: string;
  era: string;
  description: string;
  defaults: RenderEffects;
  controls: (keyof RenderEffects)[];
}[] = [
  {
    id: "clean",
    name: "CLEAN",
    era: "THE ORIGINAL",
    description:
      "Crisp pixel-art footballers, clean 3D environments and natural stadium lighting.",
    defaults: { ...base },
    controls: [],
  },
  {
    id: "arcade-crt",
    name: "ARCADE CRT",
    era: "INSERT COIN · 1994",
    description:
      "Warm phosphor glow, fine scanlines and gently curved glass. Your favourite corner of the arcade.",
    defaults: {
      ...base,
      trackingLine: 0.5,
      scanlines: 0.22,
      glow: 0.2,
      curvature: 0.055,
      vignette: 0.16,
      mask: true,
    },
    controls: [
      "trackingLine",
      "scanlines",
      "glow",
      "curvature",
      "vignette",
      "mask",
    ],
  },
  {
    id: "scanlines",
    name: "SCANLINES",
    era: "LESS IS MORE",
    description:
      "Classic horizontal scanlines. Original colors, crisp sprites, nothing between you and the football.",
    defaults: { ...base, scanlines: 0.22 },
    controls: ["scanlines"],
  },
  {
    id: "console-16bit",
    name: "16-BIT CONSOLE",
    era: "BLOW ON THE CARTRIDGE",
    description:
      "Chunky pixels, limited color depth and a whole stadium that feels like a lost console classic.",
    defaults: { ...base, resolution: 360, precision: 5, dithering: true },
    controls: ["resolution", "precision", "dithering"],
  },
  {
    id: "vhs",
    name: "VHS",
    era: "PLEASE REWIND",
    description:
      "Thursday night football, recorded straight onto an old videotape. Soft color, gentle grain, all the memories.",
    defaults: {
      ...base,
      grain: 0.035,
      bleed: 0.5,
      softness: 0.3,
      distortion: 0.15,
      vignette: 0.1,
    },
    controls: ["grain", "bleed", "softness", "distortion", "vignette"],
  },
  {
    id: "pocket-retro",
    name: "POCKET RETRO",
    era: "FOOTBALL TO GO",
    description:
      "Four tones. One beautiful game. Handheld pixels with team shapes to help you follow the action.",
    defaults: { ...base, resolution: 240, dithering: true, grid: 0.12 },
    controls: ["palette", "resolution", "grid", "dithering"],
  },
];
export interface RenderPreferences {
  version: 1;
  mode: RenderModeId;
  intensity: number;
  reducedMotion: boolean;
  reducedFlashing: boolean;
  overrides: Partial<Record<RenderModeId, Partial<RenderEffects>>>;
}
export const renderStorageKey = "tbfc-render-modes-v1";
export const renderChangeEvent = "tbfc-render-change";
export const defaultRenderPreferences = (): RenderPreferences => ({
  version: 1,
  mode: "clean",
  intensity: 0.7,
  reducedMotion: false,
  reducedFlashing: false,
  overrides: {},
});
const bounds: Partial<Record<keyof RenderEffects, number>> = {
  scanlines: 0.6,
  glow: 0.6,
  curvature: 0.12,
  vignette: 0.5,
  grain: 0.1,
  bleed: 1,
  softness: 1,
  distortion: 1,
  grid: 0.4,
};
export function normalizeRenderPreferences(value: unknown): RenderPreferences {
  const result = defaultRenderPreferences();
  if (!value || typeof value !== "object") return result;
  const input = value as Record<string, unknown>;
  if (input.version !== 1) return result;
  if (renderModes.some((m) => m.id === input.mode))
    result.mode = input.mode as RenderModeId;
  if (typeof input.intensity === "number" && Number.isFinite(input.intensity))
    result.intensity = Math.max(0, Math.min(1, input.intensity));
  result.reducedMotion = input.reducedMotion === true;
  result.reducedFlashing = input.reducedFlashing === true;
  if (input.overrides && typeof input.overrides === "object")
    for (const mode of renderModes) {
      const saved = (input.overrides as Record<string, unknown>)[mode.id];
      if (!saved || typeof saved !== "object") continue;
      const clean: Partial<RenderEffects> = {};
      for (const key of mode.controls) {
        const v = (saved as Record<string, unknown>)[key];
        if (key === "dithering" || key === "mask") {
          if (typeof v === "boolean") clean[key] = v;
        } else if (typeof v === "number" && Number.isFinite(v)) {
          if (key === "trackingLine") {
            if ([0, 0.5, 1].includes(v)) clean[key] = v;
          } else if (key === "resolution") {
            if ([180, 240, 360, 480].includes(v)) clean[key] = v;
          } else if (key === "precision") {
            if ([4, 5].includes(v)) clean[key] = v;
          } else if (key === "palette") {
            if ([0, 1, 2].includes(v)) clean[key] = v;
          } else clean[key] = Math.max(0, Math.min(bounds[key] ?? 1, v));
        }
      }
      result.overrides[mode.id] = clean;
    }
  return result;
}
export function readRenderPreferences(): RenderPreferences {
  try {
    return normalizeRenderPreferences(
      JSON.parse(localStorage.getItem(renderStorageKey) || "null"),
    );
  } catch {
    return defaultRenderPreferences();
  }
}
export function saveRenderPreferences(value: RenderPreferences) {
  const safe = normalizeRenderPreferences(value);
  try {
    localStorage.setItem(renderStorageKey, JSON.stringify(safe));
  } catch {
    /* Session settings still work when storage is unavailable. */
  }
  window.dispatchEvent(new CustomEvent(renderChangeEvent, { detail: safe }));
  // The live menu is a same-origin match iframe. Storage events cover other tabs;
  // this message also covers sessions in which persistence is unavailable.
  document
    .querySelectorAll<HTMLIFrameElement>(".menu-broadcast")
    .forEach((frame) =>
      frame.contentWindow?.postMessage(
        { type: renderChangeEvent, preferences: safe },
        location.origin,
      ),
    );
}
export function effectiveRenderEffects(
  prefs: RenderPreferences,
  systemMotion = false,
) {
  const mode = renderModes.find((m) => m.id === prefs.mode)!;
  const effects = { ...mode.defaults, ...prefs.overrides[prefs.mode] };
  const strength = prefs.intensity / 0.7;
  for (const key of [
    "scanlines",
    "glow",
    "curvature",
    "vignette",
    "grain",
    "bleed",
    "softness",
    "distortion",
    "grid",
  ] as const)
    effects[key] *= strength;
  if (prefs.reducedMotion || systemMotion) effects.distortion = 0;
  if (prefs.reducedFlashing) effects.grain = 0;
  if (prefs.reducedMotion || systemMotion || prefs.reducedFlashing)
    effects.trackingLine = 0;
  return effects;
}
/** Actual buffer pixels, never CSS pixels or a second application of DPR. */
export function retroTargetSize(
  width: number,
  height: number,
  resolution?: number,
) {
  const h = Math.max(1, Math.min(height, resolution ?? height));
  return {
    width: Math.max(1, Math.round((width * h) / Math.max(1, height))),
    height: Math.round(h),
  };
}
