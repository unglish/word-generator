import { afterEach, describe, expect, it, vi } from "vitest";
import {
  CARD_PALETTES,
  CARD_STAGE_HEIGHT,
  CARD_STAGE_WIDTH,
  downloadYuleCard,
  renderYuleCardCanvas,
  wrapLines,
} from "./cardExport.ts";
import { buildYuleBroadsheet } from "./lyrics.ts";
import { DEFAULT_YULE_PARAMS, type YuleParams } from "./state.ts";

interface FillTextCall {
  readonly text: string;
  readonly x: number;
  readonly y: number;
  readonly maxWidth: number | undefined;
}

interface StrokeSegment {
  readonly x1: number;
  readonly y1: number;
  readonly x2: number;
  readonly y2: number;
  readonly strokeStyle: string;
}

function createMockContext(charWidth = 10) {
  const fillTexts: FillTextCall[] = [];
  const fillRects: { x: number; y: number; w: number; h: number; fillStyle: string }[] = [];
  const strokeSegments: StrokeSegment[] = [];
  let pathStart: { x: number; y: number } | null = null;
  let pathEnd: { x: number; y: number } | null = null;

  const ctx = {
    fillStyle: "#000000",
    strokeStyle: "#000000",
    lineWidth: 1,
    font: "",
    textAlign: "left" as CanvasTextAlign,
    textBaseline: "alphabetic" as CanvasTextBaseline,
    globalAlpha: 1,
    lineCap: "butt" as CanvasLineCap,
    measureText(text: string) {
      return { width: text.length * charWidth } as TextMetrics;
    },
    fillRect(x: number, y: number, w: number, h: number) {
      fillRects.push({ x, y, w, h, fillStyle: String(this.fillStyle) });
    },
    strokeRect() {},
    beginPath() {
      pathStart = null;
      pathEnd = null;
    },
    rect() {},
    clip() {},
    save() {},
    restore() {},
    translate() {},
    rotate() {},
    arc() {},
    fill() {},
    drawImage() {},
    moveTo(x: number, y: number) {
      pathStart = { x, y };
    },
    lineTo(x: number, y: number) {
      pathEnd = { x, y };
    },
    stroke() {
      if (pathStart && pathEnd) {
        strokeSegments.push({
          x1: pathStart.x,
          y1: pathStart.y,
          x2: pathEnd.x,
          y2: pathEnd.y,
          strokeStyle: String(this.strokeStyle),
        });
      }
    },
    fillText(text: string, x: number, y: number, maxWidth?: number) {
      fillTexts.push({ text, x, y, maxWidth });
    },
  };

  return {
    ctx: ctx as unknown as CanvasRenderingContext2D,
    fillTexts,
    fillRects,
    strokeSegments,
  };
}

function setupCardDom(options?: {
  readonly dark?: boolean;
  readonly charWidth?: number;
  readonly userAgent?: string;
  readonly platform?: string;
  readonly maxTouchPoints?: number;
  readonly share?: (data: ShareData) => Promise<void>;
  readonly canShare?: (data: ShareData) => boolean;
}) {
  const mockCtx = createMockContext(options?.charWidth ?? 10);
  const clickedAnchors: { href: string; download: string }[] = [];
  const createdUrls: string[] = [];
  const revokedUrls: string[] = [];

  const mockDocument = {
    createElement(tag: string) {
      if (tag === "canvas") {
        return {
          width: 0,
          height: 0,
          getContext() {
            return mockCtx.ctx;
          },
          toBlob(cb: BlobCallback) {
            cb(new Blob(["png-bytes"], { type: "image/png" }));
          },
        };
      }
      const anchor = {
        href: "",
        download: "",
        click() {
          clickedAnchors.push({ href: this.href, download: this.download });
        },
        remove() {},
      };
      return anchor;
    },
    body: {
      appendChild() {},
    },
  };

  const mockWindow = {
    matchMedia: vi.fn(() => ({ matches: options?.dark ?? false })),
    setTimeout: globalThis.setTimeout,
  };

  const mockNavigator: Record<string, unknown> = {
    userAgent: options?.userAgent ?? "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15",
    platform: options?.platform ?? "MacIntel",
    maxTouchPoints: options?.maxTouchPoints ?? 0,
  };
  if (options?.share) mockNavigator.share = options.share;
  if (options?.canShare) mockNavigator.canShare = options.canShare;

  const origCreateObjectURL = URL.createObjectURL;
  const origRevokeObjectURL = URL.revokeObjectURL;
  vi.spyOn(URL, "createObjectURL").mockImplementation(() => {
    const url = `blob:yule-${createdUrls.length + 1}`;
    createdUrls.push(url);
    return url;
  });
  vi.spyOn(URL, "revokeObjectURL").mockImplementation((url: string) => {
    revokedUrls.push(url);
  });

  vi.stubGlobal("document", mockDocument);
  vi.stubGlobal("window", mockWindow);
  vi.stubGlobal("navigator", mockNavigator);

  return {
    ...mockCtx,
    clickedAnchors,
    createdUrls,
    revokedUrls,
    restoreUrls() {
      URL.createObjectURL = origCreateObjectURL;
      URL.revokeObjectURL = origRevokeObjectURL;
    },
  };
}

function makeSheet(overrides: Partial<YuleParams> = {}) {
  return buildYuleBroadsheet({ ...DEFAULT_YULE_PARAMS, ...overrides });
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("wrapLines", () => {
  it("preserves 'Ye Faithful' in 'O Come, All Ye Faithful' at maxWidth = 140, maxLines = 2", () => {
    const { ctx } = createMockContext(12);
    const lines = wrapLines(ctx, "O Come, All Ye Faithful", 140, 2);

    expect(lines).toEqual(["O Come, All", "Ye Faithful"]);
    expect(lines.join(" ")).toContain("Ye Faithful");
    for (const line of lines) {
      expect(ctx.measureText(line).width).toBeLessThanOrEqual(140);
    }
  });

  it("accumulates final-line words and clamps overflow with an ellipsis within maxWidth", () => {
    const { ctx } = createMockContext(12);
    const lines = wrapLines(ctx, "O Come, All Ye Faithful Joyful Triumphant", 140, 2);

    expect(lines).toHaveLength(2);
    expect(lines[0]).toBe("O Come, All");
    expect(lines[1].endsWith("…")).toBe(true);
    expect(lines[1]).toContain("Ye");
    for (const line of lines) {
      expect(ctx.measureText(line).width).toBeLessThanOrEqual(140);
    }
  });

  it("clamps a single overlong token with an ellipsis and handles maxLines <= 1", () => {
    const { ctx } = createMockContext(10);

    expect(wrapLines(ctx, "Deck the Halls", 140, 0)).toEqual([]);
    expect(wrapLines(ctx, "Deck the Halls", 140, -2)).toEqual([]);

    const singleLine = wrapLines(ctx, "Deck the Halls with Boughs of Holly", 120, 1);
    expect(singleLine).toHaveLength(1);
    expect(singleLine[0].endsWith("…")).toBe(true);
    expect(ctx.measureText(singleLine[0]).width).toBeLessThanOrEqual(120);

    const overlong = wrapLines(ctx, "Supercalifragilisticexpialidocious", 100, 2);
    expect(overlong).toHaveLength(1);
    expect(overlong[0].endsWith("…")).toBe(true);
    expect(ctx.measureText(overlong[0]).width).toBeLessThanOrEqual(100);
  });
});

describe("renderYuleCardCanvas", () => {
  it("exports CARD_STAGE_WIDTH === 588 and CARD_STAGE_HEIGHT === 558", () => {
    expect(CARD_STAGE_WIDTH).toBe(588);
    expect(CARD_STAGE_HEIGHT).toBe(558);
  });

  it("matches dark mode palette stage color to Chimera clearCss (#1a1a1a)", () => {
    expect(CARD_PALETTES.dark.stage).toBe("#1a1a1a");
    expect(CARD_PALETTES.dark.paper).toBe("#141414");

    const dom = setupCardDom({ dark: true });
    const sheet = makeSheet({ choir: "trio" });
    const headCanvas = { width: 900, height: 420 } as HTMLCanvasElement;

    renderYuleCardCanvas(sheet, headCanvas, { dark: true });

    expect(dom.fillRects[0].fillStyle).toBe(CARD_PALETTES.dark.paper);
    expect(dom.fillRects[1].fillStyle).toBe(CARD_PALETTES.dark.stage);

    const dividerSegments = dom.strokeSegments.filter(
      (seg) => seg.strokeStyle === "rgba(255, 255, 255, 0.14)",
    );
    expect(dividerSegments).toHaveLength(0);
  });

  it("stands the choir on dark glass on a light card, because its lines add light", () => {
    const dom = setupCardDom({ dark: false });
    const sheet = makeSheet({ choir: "trio" });
    const headCanvas = { width: 900, height: 420 } as HTMLCanvasElement;

    renderYuleCardCanvas(sheet, headCanvas, { dark: false });

    expect(dom.fillRects[0].fillStyle).toBe(CARD_PALETTES.light.paper);
    expect(dom.fillRects[1].fillStyle).toBe(CARD_PALETTES.dark.stage);
  });

  it("wraps a 40-char dedication within rightW and constrains header meta and footer widths", () => {
    const dom = setupCardDom({ charWidth: 16 });
    const dedication = "A".repeat(18) + " " + "B".repeat(21);
    expect(dedication).toHaveLength(40);
    const sheet = makeSheet({ carol: "faithful", audience: "custom", to: dedication });

    renderYuleCardCanvas(sheet, null, { dark: false });

    const leftW = Math.round(1200 * 0.53) - 48;
    const rightX = 36 + leftW + 38;
    const rightW = 1200 - rightX - 42;

    const dedicationCalls = dom.fillTexts.filter(
      (call) => call.text.startsWith("For ") || call.text.includes("BBBB"),
    );
    expect(dedicationCalls.length).toBe(2);
    for (const call of dedicationCalls) {
      expect(dom.ctx.measureText(call.text).width).toBeLessThanOrEqual(rightW);
    }

    const headerMetaCall = dom.fillTexts.find((call) => call.text.includes("ADESTE FIDELES"));
    expect(headerMetaCall?.maxWidth).toBe(rightW);

    const footerCall = dom.fillTexts.find((call) => call.text.includes("unglish.github.io"));
    expect(footerCall?.maxWidth).toBe(rightW);
  });

  it("prints the selected ready-made greeting on exported cards", () => {
    const dom = setupCardDom({ charWidth: 8 });
    renderYuleCardCanvas(makeSheet({ preset: true, year: "hard", wish: "together" }), null, { dark: false });
    const text = dom.fillTexts.map(call => call.text).join(" ");
    expect(text).toContain("heavy days");
    expect(text).toContain("more time together.");
  });

  it("exports even a long personal note in full above the footer", () => {
    const dom = setupCardDom({ charWidth: 16 });
    const message = "W".repeat(280);
    renderYuleCardCanvas(makeSheet({ message }), null, { dark: false });
    const lines = dom.fillTexts.filter(call => /^W+$/.test(call.text));
    expect(lines.map(call => call.text).join("")).toBe(message);
    expect(Math.max(...lines.map(call => call.y))).toBeLessThan(560);
  });

  it("draws the first two sample carol lines without IPA pronunciation guides", () => {
    const dom = setupCardDom({ charWidth: 8 });
    const sheet = makeSheet({ carol: "deck", seed: 2512 });

    renderYuleCardCanvas(sheet, null, { dark: false });

    const sampleLines = sheet.lines.slice(0, 2);
    expect(sampleLines).toHaveLength(2);
    for (const line of sampleLines) {
      expect(line.ipa).toContain("/");
      expect(dom.fillTexts.some((call) => call.text.includes(line.ipa))).toBe(false);
    }

    const nonFooterTexts = dom.fillTexts.filter(
      (call) => !call.text.includes("unglish.github.io"),
    );
    expect(nonFooterTexts.some((call) => call.text.includes("/"))).toBe(false);
  });

  it("renders preset audience 'Friends' and ignores stale custom recipient", () => {
    const dom = setupCardDom({ charWidth: 8 });
    const sheet = makeSheet({
      audience: "friends",
      to: "Aunt Mabel",
      from: "",
    });

    renderYuleCardCanvas(sheet, null, { dark: false });

    expect(dom.fillTexts.some((call) => call.text === "For Friends")).toBe(true);
    expect(dom.fillTexts.some((call) => call.text.includes("Aunt Mabel"))).toBe(false);
  });

  it("renders sender signature 'With warmth, Ryan' when from is set", () => {
    const dom = setupCardDom({ charWidth: 8 });
    const sheet = makeSheet({
      audience: "unglish",
      from: "Ryan",
    });

    renderYuleCardCanvas(sheet, null, { dark: false });

    expect(dom.fillTexts.some((call) => call.text === "With warmth, Ryan")).toBe(true);
  });

  it("clamps overflowing sender signatures with an ellipsis while keeping short signatures verbatim", () => {
    const overflowDom = setupCardDom({ charWidth: 14 });
    const overflowSheet = makeSheet({
      audience: "unglish",
      from: "W".repeat(32),
    });

    renderYuleCardCanvas(overflowSheet, null, { dark: false });

    const leftW = Math.round(1200 * 0.53) - 48;
    const rightX = 36 + leftW + 38;
    const rightW = 1200 - rightX - 42;
    expect(rightW).toBe(496);

    const sigCall = overflowDom.fillTexts.find((call) => call.text.startsWith("With warmth, W"));
    expect(sigCall).toBeDefined();
    expect(sigCall!.text.startsWith("With warmth, W")).toBe(true);
    expect(sigCall!.text.endsWith("…")).toBe(true);
    expect(sigCall!.text.length * 14).toBeLessThanOrEqual(rightW);
    expect(sigCall!.maxWidth).toBe(rightW);

    const shortDom = setupCardDom({ charWidth: 8 });
    const shortSheet = makeSheet({
      audience: "unglish",
      from: "Ryan",
    });

    renderYuleCardCanvas(shortSheet, null, { dark: false });

    const shortCall = shortDom.fillTexts.find((call) => call.text.startsWith("With warmth, "));
    expect(shortCall?.text).toBe("With warmth, Ryan");
    expect(shortCall?.text.includes("…")).toBe(false);
  });

  it("never draws stale custom recipient when switching from custom to preset audience", () => {
    const customSheet = makeSheet({
      audience: "custom",
      to: "Aunt Mabel",
    });
    const customDom = setupCardDom({ charWidth: 8 });
    renderYuleCardCanvas(customSheet, null, { dark: false });
    expect(customDom.fillTexts.some((call) => call.text.includes("Aunt Mabel"))).toBe(true);

    const friendsSheet = makeSheet({
      audience: "friends",
      to: "Aunt Mabel",
    });
    const friendsDom = setupCardDom({ charWidth: 8 });
    renderYuleCardCanvas(friendsSheet, null, { dark: false });
    expect(friendsDom.fillTexts.some((call) => call.text === "For Friends")).toBe(true);
    expect(friendsDom.fillTexts.some((call) => call.text.includes("Aunt Mabel"))).toBe(false);
  });
});

describe("downloadYuleCard", () => {
  it("never calls navigator.share on desktop macOS Safari and returns 'downloaded'", async () => {
    vi.useFakeTimers();
    const share = vi.fn(async () => {});
    const canShare = vi.fn(() => true);
    const dom = setupCardDom({
      userAgent:
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Safari/605.1.15",
      platform: "MacIntel",
      maxTouchPoints: 0,
      share,
      canShare,
    });

    const result = await downloadYuleCard(makeSheet(), null);

    expect(result).toBe("downloaded");
    expect(share).not.toHaveBeenCalled();
    expect(dom.clickedAnchors).toHaveLength(1);
    expect(dom.clickedAnchors[0].download).toBe("unglish-yule-deck-2512.png");

    vi.advanceTimersByTime(4999);
    expect(dom.revokedUrls).toHaveLength(0);
    vi.advanceTimersByTime(1);
    expect(dom.revokedUrls).toHaveLength(1);
  });

  it("uses navigator.share on iOS Safari and returns 'shared'", async () => {
    const share = vi.fn(async () => {});
    const canShare = vi.fn(() => true);
    const dom = setupCardDom({
      userAgent:
        "Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1",
      platform: "iPhone",
      maxTouchPoints: 5,
      share,
      canShare,
    });

    const result = await downloadYuleCard(makeSheet(), null);

    expect(result).toBe("shared");
    expect(canShare).toHaveBeenCalledTimes(1);
    expect(share).toHaveBeenCalledTimes(1);
    expect(dom.clickedAnchors).toHaveLength(0);
  });

  it("returns 'canceled' on iOS Safari when navigator.share throws AbortError", async () => {
    const abortErr = Object.assign(new Error("Share canceled"), { name: "AbortError" });
    const share = vi.fn(async () => {
      throw abortErr;
    });
    const canShare = vi.fn(() => true);
    const dom = setupCardDom({
      userAgent:
        "Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1",
      platform: "iPhone",
      maxTouchPoints: 5,
      share,
      canShare,
    });

    const result = await downloadYuleCard(makeSheet(), null);

    expect(result).toBe("canceled");
    expect(dom.clickedAnchors).toHaveLength(0);
  });

  it("falls back to anchor download and returns 'downloaded' on iOS Safari NotAllowedError", async () => {
    const notAllowedErr = Object.assign(new Error("Not allowed"), { name: "NotAllowedError" });
    const share = vi.fn(async () => {
      throw notAllowedErr;
    });
    const canShare = vi.fn(() => true);
    const dom = setupCardDom({
      userAgent:
        "Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1",
      platform: "iPhone",
      maxTouchPoints: 5,
      share,
      canShare,
    });

    const result = await downloadYuleCard(makeSheet(), null);

    expect(result).toBe("downloaded");
    expect(share).toHaveBeenCalledTimes(1);
    expect(dom.clickedAnchors).toHaveLength(1);
  });
});
