import { isLikelyIosSafari } from "../vocal/iosAudio.ts";
import { CHOIR_SIZE_BY_ID } from "./carols.ts";
import { composeSolemnDedication } from "./dedication.ts";
import { editionOfSong } from "./edition.ts";
import { formatLineText, type YuleBroadsheet } from "./lyrics.ts";
import { drawStaticSnowflakes } from "./snow.ts";

const CARD_W = 1200;
const CARD_H = 630;
export const CARD_STAGE_WIDTH = Math.round(CARD_W * 0.53) - 48;
export const CARD_STAGE_HEIGHT = CARD_H - 72;
const SERIF = "ui-serif, Georgia, 'Times New Roman', serif";
const MONO = "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";

export interface CardPalette {
  readonly paper: string;
  readonly stage: string;
  readonly ink: string;
  readonly muted: string;
  readonly rule: string;
  readonly red: string;
  readonly green: string;
  readonly gold: string;
}

export const CARD_PALETTES: Readonly<{ light: CardPalette; dark: CardPalette }> = {
  light: {
    paper: "#e8e7e4",
    stage: "#f3f3f3",
    ink: "#161616",
    muted: "#595959",
    rule: "#bdbdbd",
    red: "#9b2226",
    green: "#1f5c3a",
    gold: "#9c7318",
  },
  dark: {
    paper: "#141414",
    stage: "#1a1a1a",
    ink: "#eeeeee",
    muted: "#b3b3b3",
    rule: "#4a4a4a",
    red: "#e06d6d",
    green: "#6bbf8a",
    gold: "#e2be64",
  },
};

export interface RenderYuleCardOptions {
  readonly dark?: boolean;
}

export type CardSaveResult = "downloaded" | "shared" | "canceled";

function detectDarkScheme(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-color-scheme: dark)").matches
  );
}

function clampWithEllipsis(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string {
  const ellipsis = "…";
  const base = text.replace(/…+$/, "").trimEnd();
  if (ctx.measureText(`${base}${ellipsis}`).width <= maxWidth) {
    return `${base}${ellipsis}`;
  }
  const chars = Array.from(base);
  let lo = 0;
  let hi = chars.length;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    const candidate = `${chars.slice(0, mid).join("").trimEnd()}${ellipsis}`;
    if (ctx.measureText(candidate).width <= maxWidth) {
      lo = mid;
    } else {
      hi = mid - 1;
    }
  }
  const trimmed = chars.slice(0, lo).join("").trimEnd();
  return trimmed.length > 0 ? `${trimmed}${ellipsis}` : ellipsis;
}

export function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number,
): string[] {
  if (maxLines <= 0) return [];
  const words = text.split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];

  let truncated = false;
  const fitToken = (token: string): string => {
    if (ctx.measureText(token).width <= maxWidth) {
      truncated = false;
      return token;
    }
    truncated = true;
    return clampWithEllipsis(ctx, token, maxWidth);
  };

  const out: string[] = [];
  let current = fitToken(words[0]);

  for (let i = 1; i < words.length; i += 1) {
    if (!truncated) {
      const candidate = `${current} ${words[i]}`;
      if (ctx.measureText(candidate).width <= maxWidth) {
        current = candidate;
        continue;
      }
    }

    if (out.length === maxLines - 1) {
      current = clampWithEllipsis(ctx, current, maxWidth);
      break;
    }

    out.push(current);
    current = fitToken(words[i]);
  }

  out.push(current);
  return out;
}

function drawHeadFrame(
  ctx: CanvasRenderingContext2D,
  headCanvas: HTMLCanvasElement | null,
  x: number,
  y: number,
  w: number,
  h: number,
  palette: CardPalette,
): void {
  // The choir's lines add light, so it always stands on dark glass, as on
  // the TV, even on a light card.
  const glass = CARD_PALETTES.dark;
  ctx.save();
  ctx.fillStyle = glass.stage;
  ctx.fillRect(x, y, w, h);

  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();

  if (headCanvas && headCanvas.width > 0 && headCanvas.height > 0) {
    const srcRatio = headCanvas.width / headCanvas.height;
    const dstRatio = w / h;
    let drawW = w;
    let drawH = h;
    let drawX = x;
    let drawY = y;
    if (srcRatio > dstRatio) {
      drawW = w;
      drawH = w / srcRatio;
      drawY = y + (h - drawH) / 2;
    } else {
      drawH = h;
      drawW = h * srcRatio;
      drawX = x + (w - drawW) / 2;
    }
    ctx.drawImage(headCanvas, drawX, drawY, drawW, drawH);
  } else {
    ctx.fillStyle = glass.muted;
    ctx.font = `italic 20px ${SERIF}`;
    ctx.textAlign = "center";
    ctx.fillText("Chimera 3D choir unavailable", x + w / 2, y + h / 2);
  }
  ctx.restore();

  ctx.strokeStyle = palette.rule;
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
}

// Never ellipsize someone's note. Wrap even single long words, and only
// collapse the author's line breaks when they would run into the footer.
function drawPersonalNote(
  ctx: CanvasRenderingContext2D,
  note: string,
  x: number,
  y: number,
  width: number,
): void {
  const available = CARD_H - 72 - y;
  for (let size = 24; size >= 14; size -= 2) {
    ctx.font = `400 ${size}px "Loose End Text", ${SERIF}`;
    const lines: string[] = [];
    const paragraphs = size > 14 ? note.split("\n") : [note];
    for (const paragraph of paragraphs) {
      let line = "";
      for (const word of paragraph.split(/\s+/).filter(Boolean)) {
        if (line && ctx.measureText(line + " " + word).width > width) {
          lines.push(line);
          line = "";
        }
        if (line) line += " ";
        for (const char of word) {
          if (ctx.measureText(line + char).width > width) {
            lines.push(line);
            line = "";
          }
          line += char;
        }
      }
      lines.push(line);
    }
    if (size > 14 && lines.length * size * 1.32 > available) continue;
    const leading = Math.min(size * 1.32, available / lines.length);
    lines.forEach((line, i) => ctx.fillText(line, x, y + i * leading, width));
    return;
  }
}

export function renderYuleCardCanvas(
  sheet: YuleBroadsheet,
  headCanvas: HTMLCanvasElement | null,
  options?: RenderYuleCardOptions,
): HTMLCanvasElement {
  const dark = options?.dark ?? detectDarkScheme();
  const edition = editionOfSong(sheet.carol.id);
  const palette = dark ? CARD_PALETTES.dark : CARD_PALETTES.light;

  const canvas = document.createElement("canvas");
  canvas.width = CARD_W;
  canvas.height = CARD_H;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = palette.paper;
  ctx.fillRect(0, 0, CARD_W, CARD_H);

  drawStaticSnowflakes(ctx, CARD_W, CARD_H, sheet.params.seed, {
    count: 24,
    dark,
    opacity: 0.28,
    marginOnly: true,
    ...(edition.id === "nye" ? { pieces: "confetti" as const } : {}),
  });

  ctx.strokeStyle = palette.rule;
  ctx.lineWidth = 1;
  ctx.strokeRect(18.5, 18.5, CARD_W - 37, CARD_H - 37);

  const leftX = 36;
  const leftY = 36;
  const leftW = CARD_STAGE_WIDTH;
  const leftH = CARD_STAGE_HEIGHT;
  drawHeadFrame(ctx, headCanvas, leftX, leftY, leftW, leftH, palette);

  const rightX = leftX + leftW + 38;
  const rightW = CARD_W - rightX - 42;
  let y = 74;

  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";

  ctx.font = `400 16px ${SERIF}`;
  ctx.fillStyle = palette.gold;
  ctx.fillText("✶", rightX, y);
  ctx.fillStyle = palette.green;
  ctx.fillText("❖", rightX + 18, y);
  ctx.fillStyle = palette.red;
  ctx.fillText("✶", rightX + 36, y);

  ctx.fillStyle = palette.muted;
  ctx.font = `400 13px ${MONO}`;
  ctx.fillText(edition.imprint, rightX + 58, y - 1);
  y += 28;

  const dedication = composeSolemnDedication(sheet.params);
  if (dedication.bannerTarget || dedication.signature) {
    if (dedication.bannerTarget) {
      ctx.fillStyle = palette.ink;
      const face = edition.nameFace;
      ctx.font = `italic 18px ${SERIF}`;
      if (face) {
        ctx.fillText("For", rightX, y);
        y += 34;
        ctx.font = `30px ${face}, ${SERIF}`;
        ctx.wordSpacing = "8px";
        ctx.fillStyle = palette.gold;
      }
      const target = face ? dedication.bannerTarget : `For ${dedication.bannerTarget}`;
      const dedicationLines = wrapLines(ctx, target, rightW, 2);
      for (const line of dedicationLines) {
        ctx.fillText(line, rightX, y, rightW);
        y += face ? 35 : 22;
      }
      if (face) ctx.wordSpacing = "0px";
    }
    if (dedication.signature) {
      ctx.fillStyle = palette.gold;
      ctx.font = `400 12px ${MONO}`;
      const sigText =
        ctx.measureText(dedication.signature).width > rightW
          ? clampWithEllipsis(ctx, dedication.signature, rightW)
          : dedication.signature;
      ctx.fillText(sigText, rightX, y, rightW);
      y += 18;
    }
    y += 2;
  }

  ctx.strokeStyle = palette.gold;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(rightX, y);
  ctx.lineTo(rightX + 64, y);
  ctx.stroke();
  ctx.lineWidth = 1;
  y += 30;

  const choirMeta = CHOIR_SIZE_BY_ID[sheet.params.choir].shortLabel;
  ctx.fillStyle = palette.red;
  ctx.font = `400 14px ${MONO}`;
  ctx.fillText(
    `${sheet.carol.hymnNo.toUpperCase()} · ${sheet.carol.tuneName} · ${choirMeta}`,
    rightX,
    y,
    rightW,
  );
  y += 38;

  ctx.fillStyle = palette.ink;
  ctx.font = `700 34px ${SERIF}`;
  const titleLines = wrapLines(ctx, sheet.carol.title, rightW, 2);
  for (const line of titleLines) {
    ctx.fillText(line, rightX, y);
    y += 40;
  }
  y += 8;

  if (sheet.params.message || sheet.params.preset) {
    drawPersonalNote(ctx, dedication.body, rightX, y, rightW);
  } else {
    const sampleLines = sheet.lines.slice(0, 2);
    for (const carolLine of sampleLines) {
      const textX = carolLine.refrain ? rightX + 12 : rightX;
      const textW = carolLine.refrain ? rightW - 12 : rightW;
      ctx.fillStyle = palette.ink;
      ctx.font = carolLine.refrain ? `italic 22px ${SERIF}` : `400 23px ${SERIF}`;
      const wrapped = wrapLines(ctx, formatLineText(carolLine), textW, 2);
      const lineHeight = 32;
      if (carolLine.refrain && wrapped.length > 0) {
        ctx.strokeStyle = palette.green;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(rightX, y - 18);
        ctx.lineTo(rightX, y + (wrapped.length - 1) * lineHeight + 6);
        ctx.stroke();
        ctx.lineWidth = 1;
      }
      for (const part of wrapped) {
        ctx.fillText(part, textX, y);
        y += lineHeight;
      }
      y += 14;
    }
  }

  const siteFooter =
    typeof window !== "undefined" && window.location?.hostname === "unglish.co.uk"
      ? `unglish.co.uk/${edition.id}`
      : `unglish.github.io/word-generator/${edition.id}.html`;
  ctx.fillStyle = palette.muted;
  ctx.font = `400 13px ${MONO}`;
  ctx.fillText(
    `seed #${sheet.params.seed} · ${siteFooter}`,
    rightX,
    CARD_H - 42,
    rightW,
  );

  return canvas;
}

function isAbortError(err: unknown): boolean {
  return (
    typeof err === "object" &&
    err !== null &&
    "name" in err &&
    (err as { readonly name?: unknown }).name === "AbortError"
  );
}

export function cardFilename(sheet: YuleBroadsheet): string {
  return `unglish-${editionOfSong(sheet.carol.id).id}-${sheet.carol.id}-${sheet.params.seed}.png`;
}

export async function downloadYuleCard(
  sheet: YuleBroadsheet,
  headCanvas: HTMLCanvasElement | null,
): Promise<CardSaveResult> {
  const canvas = renderYuleCardCanvas(sheet, headCanvas);
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob((out) => resolve(out), "image/png"),
  );
  if (!blob) {
    throw new Error("Unable to create the PNG card. Try again or take a screenshot.");
  }

  const filename = cardFilename(sheet);

  if (
    isLikelyIosSafari() &&
    typeof navigator !== "undefined" &&
    typeof navigator.share === "function" &&
    typeof navigator.canShare === "function" &&
    typeof File !== "undefined"
  ) {
    const file = new File([blob], filename, { type: "image/png" });
    if (navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({
          files: [file],
          title: `${sheet.carol.title} · ${editionOfSong(sheet.carol.id).title}`,
        });
        return "shared";
      } catch (err) {
        if (isAbortError(err)) {
          return "canceled";
        }
      }
    }
  }

  const url = URL.createObjectURL(blob);
  try {
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
  } finally {
    globalThis.setTimeout(() => URL.revokeObjectURL(url), 5000);
  }
  return "downloaded";
}
