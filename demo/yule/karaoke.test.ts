import { afterEach, describe, expect, it, vi } from "vitest";
import type { CarolLine, TimedCarolNote } from "./lyrics.ts";
import { computeKaraokeBall, phraseRows, mountKaraokeStage, type SyllableBox } from "./karaoke.ts";

function makeNote(
  startSec: number,
  endSec: number,
  lineIndex: number,
  wordIndex: number,
  syllableIndex: number,
): TimedCarolNote {
  return {
    note: {
      midi: 67,
      beats: endSec - startSec,
      syl: {
        text: "la",
        onset: [],
        nucleus: { ipa: "ɑ" },
        coda: [],
        wordEnd: true,
        phraseEnd: false,
      },
    },
    startSec,
    endSec,
    lineIndex,
    wordIndex,
    syllableIndex,
  };
}

const SAMPLE_NOTES: readonly TimedCarolNote[] = [
  // Line 0: quick eighth (0.2s), held half note (1.0s), line-final quarter (0.5s)
  makeNote(0.0, 0.2, 0, 0, 0),
  makeNote(0.2, 1.2, 0, 1, 0),
  makeNote(1.2, 1.7, 0, 2, 0),
  // Line 1: phrase 2 starts at 1.7s
  makeNote(1.7, 2.2, 1, 0, 0),
  makeNote(2.2, 2.7, 1, 1, 0),
];

const LINE_0_BOXES: readonly SyllableBox[] = [
  { noteIndex: 0, centerX: 40, topY: 50, width: 32 },
  { noteIndex: 1, centerX: 120, topY: 50, width: 44 },
  { noteIndex: 2, centerX: 210, topY: 50, width: 38 },
];

const LINE_1_BOXES: readonly SyllableBox[] = [
  { noteIndex: 3, centerX: 55, topY: 50, width: 40 },
  { noteIndex: 4, centerX: 145, topY: 50, width: 42 },
];

describe("stationary karaoke phrases", () => {
  it("balances two rows, keeps short phrases intact and paginates only at word boundaries", () => {
    expect(phraseRows([40, 50, 50, 70], 10, 170)).toEqual([[2, 4]]);
    expect(phraseRows([35, 30], 10, 150)).toEqual([[2]]);
    expect(phraseRows([210, 190, 110, 110], 10, 200)).toEqual([
      [1, 2],
      [3, 4],
    ]);
    expect(phraseRows([60, 15, 30, 40], 8, 130, ["From", "the", "two", "cats"])).toEqual([[1, 4]]);
    expect(phraseRows([], 10, 150)).toEqual([]);
  });

  it("holds the last syllable of a row instead of crossing the lettering diagonally", () => {
    const boxes = [LINE_0_BOXES[0], { ...LINE_0_BOXES[1], centerX: 12, topY: 96 }];
    expect(computeKaraokeBall(boxes, SAMPLE_NOTES, 0, 0.15).x).toBe(40);
    expect(computeKaraokeBall(boxes, SAMPLE_NOTES, 0, 0.2)).toMatchObject({ x: 12, y: 96 });
  });

  it("lands on the next sung word after a breath and changes the underline at its start", () => {
    const spoken = [makeNote(0, 0.3, 0, 0, 0), makeNote(0.6, 1, 0, 1, 0)];
    const at = (time: number) => computeKaraokeBall(LINE_0_BOXES, spoken, 0, time);
    expect(at(0.3).x).toBeCloseTo(80);
    expect(at(0.59999).activeNoteIndex).toBe(0);
    expect(at(0.59999).x).toBeCloseTo(120);
    expect(at(0.6)).toMatchObject({ activeNoteIndex: 1, x: 120, y: 50 });
  });
});

describe("computeKaraokeBall", () => {
  it("starts at syllable 0 centerX at u=0, peaks above topY at u=0.5, and lands at syllable 1 as u->1", () => {
    const start = computeKaraokeBall(LINE_0_BOXES, SAMPLE_NOTES, 0, 0.0, false);
    const mid = computeKaraokeBall(LINE_0_BOXES, SAMPLE_NOTES, 0, 0.1, false);
    const nearEnd = computeKaraokeBall(LINE_0_BOXES, SAMPLE_NOTES, 0, 0.1999, false);

    expect(start.visible).toBe(true);
    expect(start.activeNoteIndex).toBe(0);
    expect(start.activeLineIndex).toBe(0);
    expect(start.x).toBeCloseTo(40, 5);
    expect(start.y).toBeCloseTo(50, 5);

    expect(mid.x).toBeCloseTo(80, 3);
    expect(mid.y).toBeLessThan(30);

    expect(nearEnd.x).toBeCloseTo(120, 2);
    expect(nearEnd.y).toBeCloseTo(50, 1);
  });

  it("holds horizontally on the last syllable of a line instead of drifting toward phrase 2", () => {
    const midLast = computeKaraokeBall(LINE_0_BOXES, SAMPLE_NOTES, 0, 1.45, false);
    expect(midLast.visible).toBe(true);
    expect(midLast.activeNoteIndex).toBe(2);
    expect(midLast.x).toBeCloseTo(210, 5);
    expect(midLast.y).toBeLessThan(50);
  });

  it("hops higher on longer held notes than quick eighth notes within the bounded max arc", () => {
    const quickPeak = computeKaraokeBall(LINE_0_BOXES, SAMPLE_NOTES, 0, 0.1, false);
    const heldPeak = computeKaraokeBall(LINE_0_BOXES, SAMPLE_NOTES, 0, 0.7, false);

    const quickArc = 50 - quickPeak.y;
    const heldArc = 50 - heldPeak.y;

    expect(heldArc).toBeGreaterThan(quickArc);
    expect(quickArc).toBeGreaterThanOrEqual(18);
    expect(heldArc).toBeLessThanOrEqual(36);
  });

  it("squashes near landing and disables bounce/scaling under reducedMotion", () => {
    const landing = computeKaraokeBall(LINE_0_BOXES, SAMPLE_NOTES, 0, 0.01, false);
    expect(landing.scaleX).toBeGreaterThan(1);
    expect(landing.scaleY).toBeLessThan(1);

    for (const elapsed of [0.0, 0.1, 0.7, 1.45]) {
      const frame = computeKaraokeBall(LINE_0_BOXES, SAMPLE_NOTES, 0, elapsed, true);
      expect(frame.visible).toBe(true);
      expect(frame.y).toBe(50);
      expect(frame.scaleX).toBe(1);
      expect(frame.scaleY).toBe(1);
    }
    const reducedMid = computeKaraokeBall(LINE_0_BOXES, SAMPLE_NOTES, 0, 0.1, true);
    expect(reducedMid.x).toBe(40);
  });

  it("switches activeLineIndex cleanly when elapsedSec enters phrase 2", () => {
    const transitionFrame = computeKaraokeBall(LINE_0_BOXES, SAMPLE_NOTES, 0, 1.75, false);
    expect(transitionFrame.activeLineIndex).toBe(1);
    expect(transitionFrame.activeNoteIndex).toBe(3);
    expect(transitionFrame.visible).toBe(false);

    const line1Frame = computeKaraokeBall(LINE_1_BOXES, SAMPLE_NOTES, 1, 1.7, false);
    expect(line1Frame.visible).toBe(true);
    expect(line1Frame.activeLineIndex).toBe(1);
    expect(line1Frame.activeNoteIndex).toBe(3);
    expect(line1Frame.x).toBeCloseTo(55, 5);
    expect(line1Frame.y).toBeCloseTo(50, 5);
  });

  it("advances early to line 1 with activeNoteIndex -1 and arcs into syllable 0 during an inter-phrase breath rest", () => {
    const restNotes: readonly TimedCarolNote[] = [
      makeNote(0.0, 1.0, 0, 0, 0),
      makeNote(1.0, 2.0, 0, 1, 0),
      // 0.5s breath rest between Line 0 (endSec: 2.0) and Line 1 (startSec: 2.5)
      makeNote(2.5, 3.0, 1, 0, 0),
      makeNote(3.0, 3.5, 1, 1, 0),
    ];
    const restLine0Boxes: readonly SyllableBox[] = [
      { noteIndex: 0, centerX: 40, topY: 50, width: 36 },
      { noteIndex: 1, centerX: 130, topY: 50, width: 38 },
    ];
    const restLine1Boxes: readonly SyllableBox[] = [
      { noteIndex: 2, centerX: 60, topY: 50, width: 40 },
      { noteIndex: 3, centerX: 150, topY: 50, width: 42 },
    ];

    // Right after Line 0 finishes (before lead-in threshold 2.125s), stays on Line 0
    const briefHold = computeKaraokeBall(restLine0Boxes, restNotes, 0, 2.05, false);
    expect(briefHold.activeLineIndex).toBe(0);
    expect(briefHold.activeNoteIndex).toBe(1);

    // Once past 2.125s, requests switch to Line 1 with no active syllable yet
    const switchRequest = computeKaraokeBall(restLine0Boxes, restNotes, 0, 2.2, false);
    expect(switchRequest.activeLineIndex).toBe(1);
    expect(switchRequest.activeNoteIndex).toBe(-1);
    expect(switchRequest.visible).toBe(false);

    // With Line 1 boxes measured, arcs cleanly into syllable 0 during the rest
    const restMid = computeKaraokeBall(restLine1Boxes, restNotes, 1, 2.3125, false);
    expect(restMid.visible).toBe(true);
    expect(restMid.activeLineIndex).toBe(1);
    expect(restMid.activeNoteIndex).toBe(-1);
    expect(restMid.x).toBeCloseTo(60, 5);
    expect(restMid.y).toBeLessThan(38);

    // Lands squarely on syllable 0 right as Beat 1 arrives
    const restLanding = computeKaraokeBall(restLine1Boxes, restNotes, 1, 2.4999, false);
    expect(restLanding.visible).toBe(true);
    expect(restLanding.activeLineIndex).toBe(1);
    expect(restLanding.activeNoteIndex).toBe(-1);
    expect(restLanding.x).toBeCloseTo(60, 5);
    expect(restLanding.y).toBeCloseTo(50, 1);

    // Under reducedMotion, rests quietly at syllable 0 without bouncing
    const reducedRest = computeKaraokeBall(restLine1Boxes, restNotes, 1, 2.3125, true);
    expect(reducedRest.visible).toBe(true);
    expect(reducedRest.activeLineIndex).toBe(1);
    expect(reducedRest.activeNoteIndex).toBe(-1);
    expect(reducedRest.x).toBeCloseTo(60, 5);
    expect(reducedRest.y).toBe(50);
    expect(reducedRest.scaleX).toBe(1);
    expect(reducedRest.scaleY).toBe(1);

    // At Beat 1 (2.5s), syllable 0 becomes active
    const beat1 = computeKaraokeBall(restLine1Boxes, restNotes, 1, 2.5, false);
    expect(beat1.activeLineIndex).toBe(1);
    expect(beat1.activeNoteIndex).toBe(2);
    expect(beat1.x).toBeCloseTo(60, 5);
    expect(beat1.y).toBeCloseTo(50, 5);
  });
});

interface MockNode {
  readonly nodeType: "element" | "text" | "fragment";
  textContent: string;
}

class MockTextNode implements MockNode {
  readonly nodeType = "text" as const;
  textContent: string;

  constructor(text: string) {
    this.textContent = text;
  }
}

class MockFragment implements MockNode {
  readonly nodeType = "fragment" as const;
  readonly children: MockNode[] = [];
  textContent = "";

  appendChild<T extends MockNode>(child: T): T {
    this.children.push(child);
    return child;
  }
}

class MockClassList {
  private readonly classes = new Set<string>();

  syncFromString(value: string): void {
    this.classes.clear();
    for (const token of value.split(/\s+/).filter(Boolean)) {
      this.classes.add(token);
    }
  }

  toString(): string {
    return [...this.classes].join(" ");
  }

  contains(token: string): boolean {
    return this.classes.has(token);
  }

  add(...tokens: string[]): void {
    for (const token of tokens) {
      if (token) this.classes.add(token);
    }
  }

  remove(...tokens: string[]): void {
    for (const token of tokens) {
      this.classes.delete(token);
    }
  }

  toggle(token: string, force?: boolean): boolean {
    const next = force ?? !this.classes.has(token);
    if (next) {
      this.classes.add(token);
    } else {
      this.classes.delete(token);
    }
    return next;
  }
}

class MockElement implements MockNode {
  readonly nodeType = "element" as const;
  readonly tagName: string;
  readonly children: MockNode[] = [];
  readonly dataset: Record<string, string> = {};
  readonly attributes = new Map<string, string>();
  readonly style;
  readonly classList = new MockClassList();
  hidden = false;
  private ownText = "";
  private rect: { left: number; top: number; width: number; height: number } = {
    left: 0,
    top: 0,
    width: 400,
    height: 48,
  };

  constructor(tag: string) {
    this.tagName = tag.toUpperCase();
    const cssProps = new Map<string, string>();
    this.style = {
      position: "",
      opacity: "",
      transform: "",
      setProperty(name: string, value: string) {
        cssProps.set(name, value);
      },
      removeProperty(name: string) {
        cssProps.delete(name);
      },
    };
  }

  get className(): string {
    return this.classList.toString();
  }

  set className(value: string) {
    this.classList.syncFromString(value);
  }

  get textContent(): string {
    if (this.children.length === 0) return this.ownText;
    return this.children.map((child) => child.textContent).join("");
  }

  set textContent(value: string) {
    this.children.length = 0;
    this.ownText = value;
  }

  setAttribute(name: string, value: string): void {
    this.attributes.set(name, value);
  }

  getAttribute(name: string): string | null {
    return this.attributes.get(name) ?? null;
  }

  appendChild<T extends MockNode>(child: T): T {
    if (child instanceof MockFragment) {
      this.children.push(...child.children);
      child.children.length = 0;
    } else {
      this.children.push(child);
    }
    return child;
  }

  replaceChildren(...nodes: MockNode[]): void {
    this.children.length = 0;
    this.ownText = "";
    for (const node of nodes) {
      this.appendChild(node);
    }
  }

  setRect(rect: { left: number; top: number; width: number; height: number }): void {
    this.rect = rect;
  }

  getBoundingClientRect(): DOMRect {
    if (this.classList.contains("k-word") || this.textContent === "\u00a0") {
      return { width: this.textContent.length * 10 } as DOMRect;
    }
    if (this.classList.contains("k-syl")) {
      const idx = Number(this.dataset.noteIndex ?? "0");
      return {
        left: 30 + idx * 70,
        top: 40,
        width: 44,
        height: 24,
        right: 74 + idx * 70,
        bottom: 64,
        x: 30 + idx * 70,
        y: 40,
        toJSON: () => ({}),
      } as DOMRect;
    }
    return {
      left: this.rect.left,
      top: this.rect.top,
      width: this.rect.width,
      height: this.rect.height,
      right: this.rect.left + this.rect.width,
      bottom: this.rect.top + this.rect.height,
      x: this.rect.left,
      y: this.rect.top,
      toJSON: () => ({}),
    } as DOMRect;
  }

  querySelector(selector: string): MockElement | null {
    return this.querySelectorAll(selector)[0] ?? null;
  }

  querySelectorAll(selector: string): MockElement[] {
    const className = selector.startsWith(".") ? selector.slice(1) : selector;
    const matches: MockElement[] = [];
    const visit = (node: MockNode): void => {
      if (node instanceof MockElement) {
        if (node.classList.contains(className)) {
          matches.push(node);
        }
        for (const child of node.children) {
          visit(child);
        }
      }
    };
    for (const child of this.children) {
      visit(child);
    }
    return matches;
  }
}

function setupKaraokeDom(options?: { readonly reducedMotion?: boolean }) {
  vi.stubGlobal("HTMLElement", MockElement);
  vi.stubGlobal("document", {
    createElement: (tag: string) => new MockElement(tag),
    createTextNode: (text: string) => new MockTextNode(text),
    createDocumentFragment: () => new MockFragment(),
  });
  vi.stubGlobal("window", {
    matchMedia: vi.fn(() => ({ matches: options?.reducedMotion ?? false })),
  });
  vi.stubGlobal("ResizeObserver", undefined);

  return new MockElement("div");
}

const SAMPLE_LINES: readonly CarolLine[] = [
  {
    refrain: false,
    ipa: "/blɪn tɹɑl fɔːn/",
    startSec: 0.0,
    endSec: 1.7,
    restAfterSec: 0,
    words: [
      {
        written: "Blin",
        ipa: "blɪn",
        syllables: [{ text: "Blin", noteIndex: 0 }],
      },
      {
        written: "tral",
        ipa: "tɹɑl",
        syllables: [{ text: "tral", noteIndex: 1 }],
      },
      {
        written: "fawn",
        ipa: "fɔːn",
        syllables: [{ text: "fawn", noteIndex: 2 }],
      },
    ],
  },
  {
    refrain: true,
    ipa: "/snɛl gɹɪm/",
    startSec: 1.7,
    endSec: 2.7,
    restAfterSec: 0,
    words: [
      {
        written: "Snel",
        ipa: "snɛl",
        syllables: [{ text: "Snel", noteIndex: 3 }],
      },
      {
        written: "grim",
        ipa: "gɹɪm",
        syllables: [{ text: "grim", noteIndex: 4 }],
      },
    ],
  },
];

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("mountKaraokeStage", () => {
  it("shows the next phrase in the breath, with no preview or moving text", () => {
    const root = setupKaraokeDom();
    const handle = mountKaraokeStage(root as unknown as HTMLElement);
    const notes = SAMPLE_NOTES.map((n, i) => (i === 2 ? { ...n, endSec: 1.5 } : n));
    handle.setLines(SAMPLE_LINES, notes);
    const visible = () =>
      root
        .querySelectorAll(".k-page")
        .filter((p) => !p.hidden)
        .map((p) => p.textContent);
    handle.updateSinging(1.35);
    expect(visible()).toEqual(["Blin tral fawn"]);
    handle.updateSinging(1.55);
    expect(visible()).toEqual(["Snel grim"]);
    handle.updateSinging(1.72);
    expect(visible()).toEqual(["Snel grim"]);
    handle.updateSinging(0.1);
    expect(visible()).toEqual(["Blin tral fawn"]);
    handle.dispose();
  });

  it("preserves the hyphens and timing of a refrain on its own page", () => {
    const root = setupKaraokeDom();
    const handle = mountKaraokeStage(root as unknown as HTMLElement);
    const word = {
      written: "Snel-grim",
      ipa: "snɛl-gɹɪm",
      syllables: [
        { text: "Snel-", noteIndex: 3 },
        { text: "grim", noteIndex: 4 },
      ],
    };
    handle.setLines([SAMPLE_LINES[0], { ...SAMPLE_LINES[1], words: [word] }], SAMPLE_NOTES);
    expect(root.querySelector(".karaoke-next")).toBeNull();
    handle.updateSinging(1.8);
    expect(root.querySelectorAll(".k-page").find((page) => !page.hidden)?.textContent).toBe("Snel\u2011grim");
    expect(word.written).toBe("Snel-grim");
    expect(word.syllables[0].text).toBe("Snel-");
    handle.dispose();
  });

  it("never creates or populates .karaoke-ipa elements", () => {
    const root = setupKaraokeDom();
    const preExistingIpa = new MockElement("p");
    preExistingIpa.className = "karaoke-ipa";
    root.appendChild(preExistingIpa);

    const handle = mountKaraokeStage(root as unknown as HTMLElement);
    handle.setLines(SAMPLE_LINES, SAMPLE_NOTES);
    handle.updateSinging(0.1);
    handle.updateCountIn(1, 4, 0.25);
    handle.reset();

    expect(preExistingIpa.textContent).toBe("");
    expect(root.querySelectorAll(".karaoke-ipa")).toHaveLength(1);
    expect(root.textContent).not.toContain("/blɪn");

    // Fresh root without pre-existing .karaoke-ipa never creates one
    const freshRoot = setupKaraokeDom();
    const freshHandle = mountKaraokeStage(freshRoot as unknown as HTMLElement);
    freshHandle.setLines(SAMPLE_LINES, SAMPLE_NOTES);
    expect(freshRoot.querySelector(".karaoke-ipa")).toBeNull();

    handle.dispose();
    freshHandle.dispose();
  });

  it("renders dedication body and signature in prelude mode and hides the ball", () => {
    const root = setupKaraokeDom();
    const handle = mountKaraokeStage(root as unknown as HTMLElement);
    handle.setLines(SAMPLE_LINES, SAMPLE_NOTES);

    handle.updatePrelude("A Yuletide carol sung for Alice and Bob.", "From Ryan");

    expect(root.dataset.mode).toBe("prelude");
    expect(root.querySelector(".karaoke-dedication-body")?.textContent).toBe(
      "A Yuletide carol sung for Alice and Bob.",
    );
    const sigEl = root.querySelector(".karaoke-dedication-sig");
    expect(sigEl?.textContent).toBe("From Ryan");
    expect(sigEl?.hidden).toBe(false);
    expect(root.querySelector(".karaoke-ball")?.style.opacity).toBe("0");

    // Empty signature hides the signature element
    handle.updatePrelude("For all assembled this winter eve.", "   ");
    expect(sigEl?.textContent).toBe("");
    expect(sigEl?.hidden).toBe(true);

    // Custom addressee and sender are isolated in <bdi> without changing textContent
    handle.updatePrelude("Dear Aunt Mabel, joy to you.", "With warmth, Ryan", {
      addressee: "Aunt Mabel",
      sender: "Ryan",
    });
    const bodyEl = root.querySelector(".karaoke-dedication-body");
    expect(bodyEl?.textContent).toBe("Dear Aunt Mabel, joy to you.");
    const bodyBdi = bodyEl?.children.find(
      (node): node is MockElement => node instanceof MockElement && node.tagName === "BDI",
    );
    expect(bodyBdi?.textContent).toBe("Aunt Mabel");

    expect(sigEl?.textContent).toBe("With warmth, Ryan");
    const sigBdi = sigEl?.children.find(
      (node): node is MockElement => node instanceof MockElement && node.tagName === "BDI",
    );
    expect(sigBdi?.textContent).toBe("Ryan");

    handle.dispose();
  });

  it("counts down one digit per beat while keeping the first phrase and ball in place", () => {
    const root = setupKaraokeDom();
    const handle = mountKaraokeStage(root as unknown as HTMLElement);
    handle.setLines(SAMPLE_LINES, SAMPLE_NOTES);

    // Move to Line 1 first to verify updateCountIn snaps back to Line 0
    handle.updateSinging(1.8);
    expect(root.querySelectorAll(".k-page").find((page) => !page.hidden)?.textContent).toBe("Snel grim");

    handle.updateCountIn(2, 4, 0.5);

    expect(root.dataset.mode).toBe("countin");
    expect(root.querySelectorAll(".k-page").find((page) => !page.hidden)?.textContent).toBe("Blin tral fawn");
    expect(root.querySelector(".karaoke-next")).toBeNull();
    expect(root.querySelector(".karaoke-countin")?.getAttribute("aria-live")).toBe("off");

    const counter = root.querySelector(".karaoke-countin")!;
    expect(counter.textContent).toBe("2");

    const ball = root.querySelector(".karaoke-ball");
    expect(ball?.style.opacity).toBe("1");
    // At beatPhase = 0.5, hop = 1 -> y = 40 - 16 = 24.00px, x = first syllable centre
    expect(ball?.style.transform).toContain("translate3d(52.00px, 24.00px, 0)");

    // Calling again with same (beatIndex, totalBeats) keeps exact same DOM nodes and moves ball to landing
    handle.updateCountIn(2, 4, 0.0);
    expect(counter.textContent).toBe("2");
    expect(ball?.style.transform).toContain("translate3d(52.00px, 40.00px, 0)");

    const countdown = (total: number) => Array.from({ length: total }, (_, beat) => {
      handle.updateCountIn(beat, total, 0);
      return counter.textContent;
    });
    expect(countdown(4)).toEqual(["4", "3", "2", "1"]);
    expect(countdown(3)).toEqual(["3", "2", "1"]);
    handle.updateCountIn(5, 3, 0.25);
    expect(counter.textContent).toBe("1");

    handle.dispose();
  });

  it("restores idle mode, the first word, and resting ball on reset", () => {
    const root = setupKaraokeDom();
    const handle = mountKaraokeStage(root as unknown as HTMLElement);
    handle.setLines(SAMPLE_LINES, SAMPLE_NOTES);

    handle.updatePrelude("For the winter choir.");
    handle.updateCountIn(1, 4, 0.5);
    handle.updateSinging(1.8);
    expect(root.dataset.mode).toBe("singing");

    handle.reset();

    expect(root.dataset.mode).toBe("idle");
    expect(root.querySelectorAll(".k-page").find((page) => !page.hidden)?.textContent).toBe("Blin tral fawn");
    expect(root.querySelector(".karaoke-next")).toBeNull();
    expect(root.querySelector(".karaoke-countin")?.textContent).toBe("");
    const ball = root.querySelector(".karaoke-ball");
    expect(ball?.style.opacity).toBe("1");
    expect(ball?.style.transform).toBe("translate3d(52.00px, 40.00px, 0) scale(1.000, 1.000)");

    handle.dispose();
  });

  it("does not expose dead updateVamp API on KaraokeHandle", () => {
    const root = setupKaraokeDom();
    const handle = mountKaraokeStage(root as unknown as HTMLElement);

    expect("updateVamp" in handle).toBe(false);

    handle.dispose();
  });
});
