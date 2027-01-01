import { television } from "./illustrations.ts";

// A curtain is a row of overlapping shafts of light. Bake the falloff once,
// then bend the bright lower edge and fan the rays away from the glass.
function shaft(cold: boolean): HTMLCanvasElement {
  const strip = document.createElement("canvas");
  strip.width = 1;
  strip.height = 256;
  const ctx = strip.getContext("2d")!;
  const gradient = ctx.createLinearGradient(0, 0, 0, 256);
  gradient.addColorStop(0, "#685aff00");
  gradient.addColorStop(0.4, cold ? "#7458ff30" : "#306dff1f");
  gradient.addColorStop(0.72, cold ? "#699fff65" : "#15c39d70");
  gradient.addColorStop(0.89, cold ? "#72dcffac" : "#41ffaca8");
  gradient.addColorStop(0.92, cold ? "#c6eaffce" : "#a3ffdfd9");
  gradient.addColorStop(0.96, "#20dda133");
  gradient.addColorStop(1, "#007a7700");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 1, 256);
  return strip;
}

/** The sky in the units of the drawn scene, with the glass of the set in it. */
export interface SkyFrame {
  readonly seconds: number;
  readonly bpm: number;
  /** Draw one lasting picture, for visitors who prefer less motion. */
  readonly still: boolean;
  readonly width: number;
  readonly height: number;
  readonly sceneWidth: number;
  /** Where the drawn scene starts, when the sky is wider than it. */
  readonly offset: number;
  readonly center: number;
  readonly top: number;
  /** Half the width of the glass. */
  readonly half: number;
  /** Canvas pixels per unit. */
  readonly ratio: number;
}

/** Draws one moment on a cleared canvas whose colours add up like light. */
export type SkyPainter = (ctx: CanvasRenderingContext2D, frame: SkyFrame) => void;

export function mountSky(canvas: HTMLCanvasElement, paint: SkyPainter) {
  const ctx = canvas.getContext("2d");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let frame = -1;
  // Read the stage proportions on resize, not after each karaoke DOM update.
  const stage = canvas.parentElement!;
  const set = stage.querySelector<HTMLElement>("#broadcast-set")!;
  let skyWidth = 0, offset = 0, extension = 0;
  const clear = () => {
    if (frame === -1 || !ctx) return;
    ctx.resetTransform();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    frame = -1;
  };
  const resize = new ResizeObserver(() => {
    extension = Number(getComputedStyle(stage).getPropertyValue("--glass-extension"));
    const scale = (540 + extension) / Math.max(1, canvas.clientHeight);
    skyWidth = Math.round(canvas.clientWidth * scale);
    offset = set.offsetLeft * scale;
    clear();
  });
  resize.observe(canvas);
  resize.observe(set);
  const draw = (seconds: number, bpm: number) => {
    if (!ctx) return;
    const still = reduced.matches;
    const next = still ? -2 : Math.floor(seconds * 30);
    const mobile = stage.classList.contains("mobile");
    const sceneWidth = mobile ? 390 : 1000;
    const width = Math.max(sceneWidth, skyWidth);
    const height = 540 + extension;
    const ratio = Math.min(1.5, window.devicePixelRatio || 1);
    if (canvas.width !== Math.round(width * ratio) || canvas.height !== Math.round(height * ratio)) {
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
    } else if (frame === next) return;
    frame = next;
    const tv = television(mobile, extension);
    const half = tv.glassWidth / 2;
    const center = offset + tv.x + tv.inset + half;
    const top = tv.y + tv.inset;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, width, height);
    ctx.globalCompositeOperation = "lighter";
    paint(ctx, { seconds, bpm, still, width, height, sceneWidth, offset, center, top, half, ratio });
  };
  return { draw, clear };
}

let strips: HTMLCanvasElement[] | undefined;

export const paintAurora: SkyPainter = (ctx, frame) => {
  const { seconds, bpm, still, width, sceneWidth, offset, center, top, half, ratio } = frame;
  strips ??= [shaft(false), shaft(true)];
  const t = still ? 1 : seconds;
  const glow = Math.min(1, t * 3) * (0.89 + 0.11 * Math.cos((t * bpm * Math.PI) / 30));
  for (const side of [-1, 1]) {
    const margin = side < 0 ? offset : width - offset - sceneWidth;
    const reach = (side < 0 ? center : width - center) - Math.max(0, margin - sceneWidth * 0.25);
    const phase = t * 0.75 + side * 1.7;
    for (let layer = 1; layer >= 0; layer--) {
      const rays = Math.ceil(reach * 1.3);
      for (let i = 0; i < rays; i++) {
        const u = i / rays;
        const x = center + side * u * reach;
        const wave = 10 * u + phase + layer * 2.5;
        const fold = Math.sin(wave + 1.6 * Math.cos(5 * u - phase));
        const base = top + 14 - 92 * u - 31 * layer;
        const y = base + u * (34 * fold + 14 * Math.sin(21 * u - phase));
        const length = 130 + 85 * u + 35 * Math.sin(3 * wave) + 20 * Math.sin(i * 37);
        const dust = 0.74 + 0.19 * Math.cos(61 * u + phase) + 0.07 * Math.sin(i * 39);
        const opacity = glow * dust * Math.min(1, u * 5, (1 - u) * 7) * (0.6 + 0.35 * fold);
        ctx.globalAlpha = opacity * (layer ? 0.28 : 0.36);
        const lean = side * (0.08 + 0.27 * u + 0.08 * Math.cos(wave));
        ctx.setTransform(ratio, 0, -lean * ratio, ratio, x * ratio, y * ratio);
        ctx.drawImage(strips[layer], -1.1, -0.92 * length, 2.2, length);
      }
    }
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    // Soft light leaking through the corners and a trail of rising motes.
    const edge = center + side * (half - 10);
    const leak = ctx.createRadialGradient(edge, top, 0, edge, top, half * 0.85);
    leak.addColorStop(0, "#7dffdbae");
    leak.addColorStop(0.45, "#00bc9935");
    leak.addColorStop(1, "#3175ff00");
    ctx.globalAlpha = glow;
    ctx.fillStyle = leak;
    ctx.fillRect(edge - half, top - half, 2 * half, 2 * half);
    for (let i = 0; i < 96; i++) {
      const age = (i * 0.618 + t * (0.13 + 0.013 * (i % 9))) % 1;
      const x =
        center +
        side *
          (half * (0.55 + 0.46 * Math.cos(i * 43)) +
            age * (reach - half * 0.5) * Math.sin(i * 3.4 + 0.25 * t));
      const y = top + 26 - age * (160 + 90 * Math.cos(i * 17));
      const size = i % 7 ? 0.9 : 1.7;
      ctx.globalAlpha = glow * Math.sin(age * Math.PI);
      ctx.fillStyle = i % 3 ? "#96ffdf" : "#abbfff";
      ctx.fillRect(x, y, size, size * 1.8);
    }
  }
};
