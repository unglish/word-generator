import { createSeededRng } from "../../dist/index.js";

export type FallingPieces = "snow" | "confetti";

export interface SnowfallHandle {
  setEnabled(on: boolean): void;
  dispose(): void;
}

type SnowflakeKind = "crystal" | "star" | "mote";
type SnowflakeTone = "ink" | "gold" | "red" | "green";
type SizeVariant = 0 | 1;

interface Snowflake {
  x: number;
  y: number;
  radius: number;
  depth: number;
  scale: number;
  speedY: number;
  driftAmp: number;
  driftRate: number;
  phase: number;
  angle: number;
  spin: number;
  kind: SnowflakeKind;
  tone: SnowflakeTone;
  sizeVariant: SizeVariant;
  alpha: number;
}

interface FlakeSprite {
  readonly canvas: HTMLCanvasElement;
  readonly half: number;
}

const KINDS: readonly SnowflakeKind[] = ["crystal", "star", "mote"];
const TONES: readonly SnowflakeTone[] = ["ink", "gold", "red", "green"];
const VARIANTS: readonly SizeVariant[] = [0, 1];
const FRAME_INTERVAL_MS = 33;

const SPRITE_RADIUS: Readonly<Record<SnowflakeKind, readonly [number, number]>> = {
  crystal: [6, 10],
  star: [4, 6.5],
  mote: [3.6, 6],
};

const LIGHT_TONES: Readonly<Record<SnowflakeTone, string>> = {
  ink: "#3a3a3a",
  gold: "#9c7318",
  red: "#9b2226",
  green: "#1f5c3a",
};

const DARK_TONES: Readonly<Record<SnowflakeTone, string>> = {
  ink: "#dedede",
  gold: "#e2be64",
  red: "#e06d6d",
  green: "#6bbf8a",
};

function pickTone(roll: number): SnowflakeTone {
  if (roll < 0.78) return "ink";
  if (roll < 0.87) return "gold";
  if (roll < 0.94) return "green";
  return "red";
}

/** Paper cut three ways: a curl, a strip and a dot. */
function drawConfetti(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  angle: number,
  kind: SnowflakeKind,
  color: string,
  alpha: number,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.globalAlpha = alpha;
  ctx.lineCap = "round";
  if (kind === "crystal") {
    ctx.lineWidth = r > 7 ? 2.4 : 1.8;
    ctx.beginPath();
    ctx.moveTo(-r, 0);
    ctx.bezierCurveTo(-r * 0.5, -r * 1.1, -r * 0.1, r * 1.1, r * 0.35, 0);
    ctx.quadraticCurveTo(r * 0.7, -r * 0.7, r, 0);
    ctx.stroke();
  } else if (kind === "star") {
    ctx.fillRect(-r * 0.8, -r * 0.42, r * 1.6, r * 0.84);
  } else {
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.45, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

const DRAW_PIECE = { snow: drawCrystal, confetti: drawConfetti } as const;

function spriteKey(kind: SnowflakeKind, tone: SnowflakeTone, variant: SizeVariant): string {
  return `${kind}:${tone}:${variant}`;
}

function drawCrystal(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  angle: number,
  kind: SnowflakeKind,
  color: string,
  alpha: number,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.globalAlpha = alpha;
  ctx.lineCap = "round";

  if (kind === "mote") {
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(1.1, r * 0.28), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  ctx.lineWidth = r > 7 ? 0.95 : 0.8;
  for (let i = 0; i < 6; i += 1) {
    const a = (i * Math.PI) / 3;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(ca * r, sa * r);
    ctx.stroke();

    if (kind === "crystal") {
      const b1 = r * 0.56;
      const twig = r * 0.28;
      for (const side of [-1, 1]) {
        const ba = a + side * 0.62;
        ctx.beginPath();
        ctx.moveTo(ca * b1, sa * b1);
        ctx.lineTo(ca * b1 + Math.cos(ba) * twig, sa * b1 + Math.sin(ba) * twig);
        ctx.stroke();
      }
    }
  }

  if (kind === "crystal" && r >= 7.5) {
    const inner = r * 0.3;
    ctx.beginPath();
    for (let i = 0; i <= 6; i += 1) {
      const a = (i * Math.PI) / 3;
      const px = Math.cos(a) * inner;
      const py = Math.sin(a) * inner;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }

  ctx.restore();
}

function buildSpriteAtlas(dark: boolean, pieces: FallingPieces): Map<string, FlakeSprite> {
  const tones = dark ? DARK_TONES : LIGHT_TONES;
  const atlas = new Map<string, FlakeSprite>();
  for (const kind of KINDS) {
    for (const tone of TONES) {
      for (const variant of VARIANTS) {
        const r = SPRITE_RADIUS[kind][variant];
        const half = Math.ceil(r + 2);
        const size = half * 2;
        const off = document.createElement("canvas");
        off.width = size;
        off.height = size;
        const offCtx = off.getContext("2d");
        if (offCtx) {
          DRAW_PIECE[pieces](offCtx, half, half, r, 0, kind, tones[tone], 1);
        }
        atlas.set(spriteKey(kind, tone, variant), { canvas: off, half });
      }
    }
  }
  return atlas;
}

export function drawStaticSnowflakes(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  seed: number,
  opts?: {
    readonly count?: number;
    readonly dark?: boolean;
    readonly opacity?: number;
    readonly marginOnly?: boolean;
    readonly pieces?: FallingPieces;
  },
): void {
  const rng = createSeededRng(seed ^ 0x51a0f1a3);
  const count = opts?.count ?? 22;
  const tones = opts?.dark ? DARK_TONES : LIGHT_TONES;
  const baseOpacity = opts?.opacity ?? 0.26;
  const marginOnly = opts?.marginOnly ?? false;

  for (let i = 0; i < count; i += 1) {
    let x = rng() * width;
    let y = rng() * height;
    if (marginOnly) {
      const edge = i % 4;
      if (edge === 0) {
        y = 14 + rng() * 44;
      } else if (edge === 1) {
        y = height - 14 - rng() * 44;
      } else if (edge === 2) {
        x = 14 + rng() * 48;
      } else {
        x = width - 14 - rng() * 48;
      }
    }
    const kindRoll = rng();
    const kind: SnowflakeKind =
      kindRoll < 0.56 ? "crystal" : kindRoll < 0.84 ? "star" : "mote";
    const radius = kind === "crystal" ? 5.5 + rng() * 6.5 : 3.5 + rng() * 3.8;
    const tone = pickTone(rng());
    const alpha = baseOpacity * (0.55 + rng() * 0.55);
    DRAW_PIECE[opts?.pieces ?? "snow"](ctx, x, y, radius, rng() * Math.PI, kind, tones[tone], alpha);
  }
}

function pickStageTone(roll: number, depth: number): SnowflakeTone {
  const inkCutoff = depth > 0.55 ? 0.62 : 0.78;
  if (roll < inkCutoff) return "ink";
  const spotRoll = (roll - inkCutoff) / (1 - inkCutoff);
  if (spotRoll < 0.42) return "gold";
  if (spotRoll < 0.74) return "green";
  return "red";
}

function targetFlakeCount(width: number): number {
  return width <= 640 ? 22 : 34;
}

function makeFlakes(width: number, height: number, count: number): Snowflake[] {
  const rng = createSeededRng(25122026);
  const flakes: Snowflake[] = [];
  for (let i = 0; i < count; i += 1) {
    const depth = rng();
    const kindRoll = rng();
    const kind: SnowflakeKind =
      depth < 0.35
        ? kindRoll < 0.42
          ? "star"
          : kindRoll < 0.78
            ? "mote"
            : "crystal"
        : kindRoll < 0.58
          ? "crystal"
          : kindRoll < 0.86
            ? "star"
            : "mote";
    const sizeVariant: SizeVariant = depth < 0.45 ? 0 : 1;
    const radius = SPRITE_RADIUS[kind][sizeVariant];
    const scale = 0.72 + depth * 0.36;
    flakes.push({
      x: rng() * Math.max(320, width),
      y: rng() * Math.max(200, height),
      radius,
      depth,
      scale,
      speedY: 9 + depth * 22 + rng() * 6,
      driftAmp: 7 + depth * 16 + rng() * 6,
      driftRate: 0.3 + depth * 0.42 + rng() * 0.25,
      phase: rng() * Math.PI * 2,
      angle: rng() * Math.PI * 2,
      spin: (rng() - 0.5) * (0.24 + depth * 0.28),
      kind,
      tone: pickStageTone(rng(), depth),
      sizeVariant,
      alpha: 0.22 + depth * 0.16 + rng() * 0.06,
    });
  }
  flakes.sort((a, b) => a.depth - b.depth);
  return flakes;
}

export function mountSnowfall(
  canvas: HTMLCanvasElement,
  container?: HTMLElement | null,
  pieces: FallingPieces = "snow",
): SnowfallHandle {
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    return { setEnabled() {}, dispose() {} };
  }

  const motionQuery = matchMedia("(prefers-reduced-motion: reduce)");
  const schemeQuery = matchMedia("(prefers-color-scheme: dark)");

  const measureSize = (): { readonly width: number; readonly height: number } => {
    if (container) {
      const cw = container.clientWidth || container.getBoundingClientRect().width;
      const ch = container.clientHeight || container.getBoundingClientRect().height;
      if (cw > 0 && ch > 0) {
        return {
          width: Math.max(1, Math.round(cw)),
          height: Math.max(1, Math.round(ch)),
        };
      }
    }
    return {
      width: Math.max(1, Math.round(window.innerWidth)),
      height: Math.max(1, Math.round(window.innerHeight)),
    };
  };

  let enabled = true;
  let disposed = false;
  let inView = true;
  let raf = 0;
  const initialSize = measureSize();
  let width = initialSize.width;
  let height = initialSize.height;
  let lastRenderAt = performance.now();
  let clock = 0;
  let flakes = makeFlakes(width, height, targetFlakeCount(width));
  let sprites = buildSpriteAtlas(schemeQuery.matches || pieces === "confetti", pieces);

  const resize = (): void => {
    const next = measureSize();
    width = next.width;
    height = next.height;
    canvas.width = width;
    canvas.height = height;
    const desired = targetFlakeCount(width);
    if (flakes.length !== desired) {
      flakes = makeFlakes(width, height, desired);
    }
  };

  const clear = (): void => {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  };

  const renderFrame = (dt: number): void => {
    if (!enabled) {
      clear();
      return;
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, width, height);

    const drawing = motionQuery.matches ? 0 : Math.floor(clock / 0.235) % 3;
    for (const f of flakes) {
      if (dt > 0) {
        f.y += f.speedY * dt;
        f.angle += f.spin * dt;
        if (f.y > height + f.radius * 2) {
          f.y = -f.radius * 2;
          f.x = (f.x + 137.5) % Math.max(1, width);
        }
      }
      const sprite = sprites.get(spriteKey(f.kind, f.tone, f.sizeVariant));
      if (!sprite) continue;
      const x = f.x + Math.sin(clock * f.driftRate + f.phase) * f.driftAmp;
      ctx.save();
      ctx.globalAlpha = pieces === "confetti" ? Math.min(1, f.alpha * 2.3) : f.alpha;
      ctx.translate(x, f.y);
      if (f.kind !== "mote") {
        ctx.rotate(f.angle + [0, -0.09, 0.07][drawing]);
      }
      const wobble = [0, -0.075, 0.08][drawing];
      ctx.scale(f.scale * (1 + wobble), f.scale * (1 - wobble));
      ctx.drawImage(sprite.canvas, -sprite.half, -sprite.half);
      ctx.restore();
    }
  };

  const stopLoop = (): void => {
    if (raf) {
      cancelAnimationFrame(raf);
      raf = 0;
    }
  };

  const tick = (now: number): void => {
    if (disposed || !enabled || !inView || motionQuery.matches || document.hidden) {
      raf = 0;
      return;
    }
    if (now - lastRenderAt >= FRAME_INTERVAL_MS) {
      const dt = Math.min(0.06, Math.max(0, (now - lastRenderAt) / 1000));
      lastRenderAt = now;
      clock += dt;
      renderFrame(dt);
    }
    raf = requestAnimationFrame(tick);
  };

  const syncPlayback = (): void => {
    stopLoop();
    if (disposed) return;
    if (!enabled) {
      clear();
      return;
    }
    if (document.hidden || !inView) return;
    if (motionQuery.matches) {
      renderFrame(0);
      return;
    }
    lastRenderAt = performance.now();
    renderFrame(0);
    raf = requestAnimationFrame(tick);
  };

  const onResize = (): void => {
    resize();
    if (enabled && inView && !document.hidden) renderFrame(0);
  };
  const onMotionChange = (): void => syncPlayback();
  const onSchemeChange = (): void => {
    sprites = buildSpriteAtlas(schemeQuery.matches || pieces === "confetti", pieces);
    if (enabled && inView && !document.hidden) renderFrame(0);
  };
  const onVisibility = (): void => syncPlayback();

  let ro: ResizeObserver | null = null;
  if (container && typeof ResizeObserver !== "undefined") {
    ro = new ResizeObserver(onResize);
    ro.observe(container);
  } else {
    window.addEventListener("resize", onResize);
  }

  let io: IntersectionObserver | null = null;
  if (container && typeof IntersectionObserver !== "undefined") {
    io = new IntersectionObserver(
      (entries) => {
        const entry = entries[entries.length - 1];
        if (!entry) return;
        const nextInView = entry.isIntersecting;
        if (nextInView === inView) return;
        inView = nextInView;
        syncPlayback();
      },
      { threshold: 0 },
    );
    io.observe(container);
  }

  resize();
  motionQuery.addEventListener("change", onMotionChange);
  schemeQuery.addEventListener("change", onSchemeChange);
  document.addEventListener("visibilitychange", onVisibility);
  syncPlayback();

  return {
    setEnabled(on: boolean) {
      if (enabled === on) return;
      enabled = on;
      syncPlayback();
    },
    dispose() {
      disposed = true;
      stopLoop();
      ro?.disconnect();
      ro = null;
      io?.disconnect();
      io = null;
      window.removeEventListener("resize", onResize);
      motionQuery.removeEventListener("change", onMotionChange);
      schemeQuery.removeEventListener("change", onSchemeChange);
      document.removeEventListener("visibilitychange", onVisibility);
      clear();
    },
  };
}
