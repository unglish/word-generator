import type { CarolLine, TimedCarolNote } from "./lyrics.ts";

// Keep the printed hyphens in refrain groups on the glass.
const stageText = (text: string): string => text.replaceAll("-", "\u2011");

export interface SyllableBox {
  readonly noteIndex: number;
  readonly centerX: number;
  readonly topY: number;
  readonly width: number;
}

export interface KaraokeBallFrame {
  readonly visible: boolean;
  readonly x: number;
  readonly y: number;
  readonly scaleX: number;
  readonly scaleY: number;
  readonly activeNoteIndex: number;
  readonly activeLineIndex: number;
}

export interface PreludeBidiTokens {
  readonly addressee?: string;
  readonly sender?: string;
}

export type KaraokeNote = Pick<TimedCarolNote, "startSec" | "endSec" | "lineIndex">;
export interface KaraokeLine {
  readonly refrain: boolean;
  readonly words: readonly {
    readonly written: string;
    readonly syllables: readonly { text: string; noteIndex: number }[];
  }[];
}
export interface KaraokeTrack {
  readonly lines: readonly KaraokeLine[];
  readonly notes: readonly KaraokeNote[];
}

export interface KaraokeHandle {
  setLines(lines: readonly CarolLine[], notes: readonly KaraokeNote[]): void;
  cueGreeting(lines: readonly KaraokeLine[]): void;
  updatePrelude(dedicationBody: string, signature?: string, bidi?: PreludeBidiTokens): void;
  updateCountIn(beatIndex: number, totalBeats: number, beatPhase: number): void;
  updateSinging(elapsedSec: number, greeting?: KaraokeTrack): void;
  reset(): void;
  dispose(): void;
}

export function renderTextWithBdi(el: HTMLElement, text: string, isolatedToken?: string): void {
  const token = isolatedToken?.trim() ?? "";
  if (!token) {
    if (el.textContent !== text) {
      el.textContent = text;
    }
    return;
  }
  const index = text.indexOf(token);
  if (index < 0) {
    if (el.textContent !== text) {
      el.textContent = text;
    }
    return;
  }
  const bdi = document.createElement("bdi");
  bdi.textContent = token;
  const nodes: Node[] = [];
  if (index > 0) {
    nodes.push(document.createTextNode(text.slice(0, index)));
  }
  nodes.push(bdi);
  const tailStart = index + token.length;
  if (tailStart < text.length) {
    nodes.push(document.createTextNode(text.slice(tailStart)));
  }
  el.replaceChildren(...nodes);
}

const clamp = (value: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, value));

// Each phrase owns a page. Choose the most even word break that fits, and
// only continue on another page when two lines really cannot hold the words.
export function phraseRows(
  widths: readonly number[],
  gap: number,
  available: number,
  words: readonly string[] = [],
): number[][] {
  // Breaks are exclusive word indices in the source phrase.
  const pages: number[][] = [];
  const sizes = widths.map((width) => Math.min(width, available));
  let first = 0;
  while (first < sizes.length) {
    let end = first + 1;
    let split = first;
    let total = sizes[first];
    for (let i = first + 1; i < sizes.length; i++) {
      total += sizes[i] + gap;
      if (total > 2 * available + gap) break;
      if (total <= available * 0.72) {
        end = i + 1;
        continue;
      }
      let left = 0;
      let best = Infinity;
      for (let j = first; j < i; j++) {
        left += sizes[j] + (j > first ? gap : 0);
        const right = total - left - gap;
        if (Math.max(left, right) > available) continue;
        // Keep short function words with the phrase they introduce.
        const stranded = /^(a|an|the|my|your|our|to|of|and|with|for)$/i.test(words[j]);
        const cost = Math.abs(left - right) + (stranded ? available / 3 : 0);
        if (cost < best) {
          best = cost;
          split = j + 1;
          end = i + 1;
        }
      }
    }
    pages.push(split === first ? [end] : [split, end]);
    first = end;
  }
  return pages;
}

function findActiveNoteIndex(notes: readonly KaraokeNote[], elapsedSec: number): number {
  if (notes.length === 0) return -1;
  if (elapsedSec <= notes[0].startSec) return 0;
  const lastIdx = notes.length - 1;
  if (elapsedSec >= notes[lastIdx].endSec) return lastIdx;

  for (let i = 0; i < notes.length; i += 1) {
    const entry = notes[i];
    if (elapsedSec >= entry.startSec && elapsedSec < entry.endSec) {
      return i;
    }
  }

  for (let i = lastIdx; i >= 0; i -= 1) {
    if (elapsedSec >= notes[i].startSec) {
      return i;
    }
  }
  return 0;
}

function computeBounceSquash(u: number): { readonly scaleX: number; readonly scaleY: number } {
  if (u < 0.12) {
    const k = 1 - u / 0.12;
    return { scaleX: 1 + 0.18 * k, scaleY: 1 - 0.16 * k };
  }
  if (u > 0.88) {
    const k = (u - 0.88) / 0.12;
    return { scaleX: 1 + 0.18 * k, scaleY: 1 - 0.16 * k };
  }
  const air = Math.sin(Math.PI * ((u - 0.12) / 0.76));
  return { scaleX: 1 - 0.06 * air, scaleY: 1 + 0.08 * air };
}

export function computeKaraokeBall(
  boxes: readonly SyllableBox[],
  notes: readonly KaraokeNote[],
  lineIndex: number,
  elapsedSec: number,
  reducedMotion = false,
): KaraokeBallFrame {
  if (notes.length === 0) {
    return {
      visible: false,
      x: 0,
      y: 0,
      scaleX: 1,
      scaleY: 1,
      activeNoteIndex: -1,
      activeLineIndex: Math.max(0, lineIndex),
    };
  }

  const activeNoteIndex = findActiveNoteIndex(notes, elapsedSec);
  const activeNote = notes[activeNoteIndex];
  const activeLineIndex = activeNote.lineIndex;
  const nextNote = notes[activeNoteIndex + 1];

  // During an inter-phrase breath rest between lines, advance early to the upcoming line
  // and arc smoothly onto its first syllable so the singer can read ahead before Beat 1.
  if (
    nextNote &&
    nextNote.lineIndex !== activeLineIndex &&
    elapsedSec >= activeNote.endSec &&
    elapsedSec < nextNote.startSec
  ) {
    const restGap = nextNote.startSec - activeNote.endSec;
    const leadInStart = activeNote.endSec + Math.min(0.15, restGap * 0.25);
    if (elapsedSec >= leadInStart) {
      const incomingLineIndex = nextNote.lineIndex;
      const incomingNoteIndex = activeNoteIndex + 1;
      const incomingBox = boxes.find((box) => box.noteIndex === incomingNoteIndex);
      if (!incomingBox) {
        return {
          visible: false,
          x: 0,
          y: 0,
          scaleX: 1,
          scaleY: 1,
          activeNoteIndex: -1,
          activeLineIndex: incomingLineIndex,
        };
      }
      if (reducedMotion) {
        return {
          visible: true,
          x: incomingBox.centerX,
          y: incomingBox.topY,
          scaleX: 1,
          scaleY: 1,
          activeNoteIndex: -1,
          activeLineIndex: incomingLineIndex,
        };
      }
      const anticipationDuration = Math.max(0.01, nextNote.startSec - leadInStart);
      const u = clamp((elapsedSec - leadInStart) / anticipationDuration, 0, 1);
      const restArcHeight = clamp(14 + anticipationDuration * 16, 14, 28);
      const y = incomingBox.topY - restArcHeight * Math.sin(Math.PI * u);
      const { scaleX, scaleY } = computeBounceSquash(u);
      return {
        visible: true,
        x: incomingBox.centerX,
        y,
        scaleX,
        scaleY,
        activeNoteIndex: -1,
        activeLineIndex: incomingLineIndex,
      };
    }
  }

  const currentBox = boxes.find((box) => box.noteIndex === activeNoteIndex);

  if (!currentBox) {
    return {
      visible: false,
      x: 0,
      y: 0,
      scaleX: 1,
      scaleY: 1,
      activeNoteIndex,
      activeLineIndex,
    };
  }

  if (reducedMotion) {
    return {
      visible: true,
      x: currentBox.centerX,
      y: currentBox.topY,
      scaleX: 1,
      scaleY: 1,
      activeNoteIndex,
      activeLineIndex,
    };
  }

  const candidate =
    nextNote && nextNote.lineIndex === activeLineIndex
      ? boxes.find((box) => box.noteIndex === activeNoteIndex + 1)
      : undefined;

  // Never draw an arc backwards through the words at a line break.
  const nextBox = candidate && Math.abs(candidate.topY - currentBox.topY) < 2 ? candidate : undefined;

  // Land on the next attack, including any breath between the two syllables.
  const landingSec = nextBox ? nextNote.startSec : activeNote.endSec;
  const noteDurationSec = Math.max(0.01, landingSec - activeNote.startSec);
  const u = clamp((elapsedSec - activeNote.startSec) / noteDurationSec, 0, 1);
  const easeX = 0.5 - 0.5 * Math.cos(Math.PI * u);
  const x = nextBox
    ? currentBox.centerX + (nextBox.centerX - currentBox.centerX) * easeX
    : currentBox.centerX;

  const arcHeight = clamp(18 + noteDurationSec * 22, 18, 36);
  const y = currentBox.topY - arcHeight * Math.sin(Math.PI * u);
  const { scaleX, scaleY } = computeBounceSquash(u);

  return {
    visible: true,
    x,
    y,
    scaleX,
    scaleY,
    activeNoteIndex,
    activeLineIndex,
  };
}

function ensureChild<K extends keyof HTMLElementTagNameMap>(
  parent: HTMLElement,
  selector: string,
  tag: K,
  className: string,
): HTMLElementTagNameMap[K] {
  const existing = parent.querySelector(selector);
  if (existing instanceof HTMLElement) {
    return existing as HTMLElementTagNameMap[K];
  }
  const created = document.createElement(tag);
  created.className = className;
  parent.appendChild(created);
  return created;
}

export function mountKaraokeStage(root: HTMLElement, prelude?: HTMLElement): KaraokeHandle {
  const preludeEl = prelude ?? ensureChild(root, ".karaoke-prelude", "div", "karaoke-prelude");
  const dedicationBodyEl = ensureChild(preludeEl, ".karaoke-dedication-body", "p", "karaoke-dedication-body");
  const dedicationSigEl = ensureChild(preludeEl, ".karaoke-dedication-sig", "p", "karaoke-dedication-sig");
  const countInEl = ensureChild(root, ".karaoke-countin", "p", "karaoke-countin");
  countInEl.setAttribute("aria-live", "off");
  const stageLineEl = ensureChild(root, ".karaoke-stage-line", "div", "karaoke-stage-line");
  if (!stageLineEl.style.position) {
    stageLineEl.style.position = "relative";
  }
  const ballEl = ensureChild(stageLineEl, ".karaoke-ball", "span", "karaoke-ball");
  ballEl.setAttribute("aria-hidden", "true");
  const wordsEl = ensureChild(stageLineEl, ".karaoke-words", "p", "karaoke-words");

  const motionQuery =
    typeof window !== "undefined" && typeof window.matchMedia === "function"
      ? window.matchMedia("(prefers-reduced-motion: reduce)")
      : null;

  let lines: readonly KaraokeLine[] = [];
  let song: KaraokeTrack = { lines: [], notes: [] };
  let notes: readonly KaraokeNote[] = [];
  let pageByNote: HTMLElement[] = [];
  let currentPage: HTMLElement | undefined;
  let layoutDirty = true;
  let lastActiveNoteIndex = -2;
  const lineSylEls = new Map<number, HTMLElement>();
  let cachedBoxes: SyllableBox[] = [];
  let boxesDirty = true;
  let lastPreludeKey = "";
  let disposed = false;

  const isReducedMotion = (): boolean => Boolean(motionQuery?.matches);

  const setMode = (nextMode: string): void => {
    if (root.dataset.mode !== nextMode) {
      if (root.dataset.mode === "prelude" || root.dataset.mode === "idle") {
        boxesDirty = true;
      }
      root.dataset.mode = nextMode;
    }
  };

  const applyBallTransform = (
    visible: boolean,
    x: number,
    y: number,
    scaleX: number,
    scaleY: number,
  ): void => {
    ballEl.style.opacity = visible ? "1" : "0";
    if (!visible) return;
    ballEl.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) scale(${scaleX.toFixed(
      3,
    )}, ${scaleY.toFixed(3)})`;
  };

  // Measure the actual handwriting in one layout pass. The same word nodes
  // move into fixed rows, so changing an underline never reflows the page.
  const layoutPages = (): void => {
    const available = stageLineEl.getBoundingClientRect().width;
    if (available <= 2) return;
    const space = document.createElement("span");
    space.textContent = "\u00a0";
    const measuring = document.createDocumentFragment();
    measuring.appendChild(space);
    const groups = lines.map((line) =>
      line.words.map((word) => {
        const span = document.createElement("span");
        span.className = "k-word";
        span.dir = lines === song.lines ? "ltr" : "auto";
        for (const syl of word.syllables) {
          span.appendChild(lineSylEls.get(syl.noteIndex)!);
        }
        measuring.appendChild(span);
        return span;
      }),
    );
    wordsEl.replaceChildren(measuring);
    const gap = space.getBoundingClientRect().width;
    const widths = groups.map((group) => group.map((word) => word.getBoundingClientRect().width));
    const fragment = document.createDocumentFragment();
    pageByNote = [];
    currentPage = undefined;
    groups.forEach((group, i) => {
      let start = 0;
      const words = lines[i].words.map((word) => word.written);
      for (const breaks of phraseRows(widths[i], gap, available - 2, words)) {
        const page = document.createElement("span");
        page.className = "k-page";
        page.hidden = true;
        for (const end of breaks) {
          const row = document.createElement("span");
          row.className = "k-row";
          for (let j = start; j < end; j++) {
            if (j > start) row.appendChild(document.createTextNode(" "));
            row.appendChild(group[j]);
            for (const syl of lines[i].words[j].syllables) pageByNote[syl.noteIndex] = page;
          }
          // Long hyphenated refrains keep their original spelling and timing.
          if (widths[i][start] > available - 2) {
            row.style.transform = `scaleX(${(available - 2) / widths[i][start]})`;
          }
          page.appendChild(row);
          start = end;
        }
        fragment.appendChild(page);
      }
    });
    wordsEl.replaceChildren(fragment);
    layoutDirty = false;
  };

  const showPage = (index: number): void => {
    if (layoutDirty) layoutPages();
    const page = pageByNote[index];
    if (!page || page === currentPage) return;
    if (currentPage) currentPage.hidden = true;
    currentPage = page;
    page.hidden = false;
    boxesDirty = true;
  };

  const ensureBoxesMeasured = (index = 0): void => {
    showPage(index);
    if (!boxesDirty || !currentPage) return;
    const stage = stageLineEl.getBoundingClientRect();
    cachedBoxes = Array.from(currentPage.querySelectorAll<HTMLElement>(".k-syl"), (el) => {
      const rect = el.getBoundingClientRect();
      return {
        noteIndex: Number(el.dataset.noteIndex),
        centerX: rect.left - stage.left + rect.width / 2,
        topY: rect.top - stage.top,
        width: rect.width,
      };
    });
    boxesDirty = false;
  };

  const clearSyllableStates = (): void => {
    for (const el of lineSylEls.values()) {
      el.classList.remove("active", "sung");
    }
    lastActiveNoteIndex = -1;
  };

  const updateSyllableStates = (activeNoteIndex: number): void => {
    if (activeNoteIndex === lastActiveNoteIndex) return;
    const start = Math.max(0, Math.min(lastActiveNoteIndex, activeNoteIndex));
    const end = Math.max(lastActiveNoteIndex, activeNoteIndex);
    for (let i = start; i <= end; i++) {
      const el = lineSylEls.get(i);
      el?.classList.toggle("sung", i < activeNoteIndex);
      el?.classList.toggle("active", i === activeNoteIndex);
    }
    lastActiveNoteIndex = activeNoteIndex;
  };

  const placeBallAtRest = (): void => {
    ensureBoxesMeasured();
    const firstBox = cachedBoxes[0];
    if (!firstBox) {
      applyBallTransform(false, 0, 0, 1, 1);
      return;
    }
    applyBallTransform(true, firstBox.centerX, firstBox.topY, 1, 1);
  };

  const bounceBallAboveFirstBox = (beatPhase: number, hopHeight: number): void => {
    ensureBoxesMeasured();
    const firstBox = cachedBoxes[0];
    if (!firstBox) {
      applyBallTransform(false, 0, 0, 1, 1);
      return;
    }
    if (isReducedMotion()) {
      applyBallTransform(true, firstBox.centerX, firstBox.topY, 1, 1);
      return;
    }

    const hop = Math.abs(Math.sin(beatPhase * Math.PI));
    const y = firstBox.topY - Math.min(hopHeight, firstBox.topY * 0.4) * hop;
    let scaleX = 1;
    let scaleY = 1;
    if (hop < 0.16) {
      const k = 1 - hop / 0.16;
      scaleX = 1 + 0.14 * k;
      scaleY = 1 - 0.12 * k;
    }
    applyBallTransform(true, firstBox.centerX, y, scaleX, scaleY);
  };

  const renderCountIn = (beatIndex: number, totalBeats: number): void => {
    const total = Math.max(1, Math.floor(Number.isFinite(totalBeats) ? totalBeats : 4));
    const beat = clamp(Math.floor(Number.isFinite(beatIndex) ? beatIndex : 0), 0, total - 1);
    const digit = String(total - beat);
    if (countInEl.textContent !== digit) countInEl.textContent = digit;
  };

  const selectTrack = (track: KaraokeTrack): void => {
    if (lines === track.lines && notes === track.notes) return;
    lines = track.lines;
    notes = track.notes;
    layoutDirty = true;
    boxesDirty = true;
    lastActiveNoteIndex = -2;
    lineSylEls.clear();
    cachedBoxes = [];
    currentPage = undefined;
    pageByNote = [];
    const frag = document.createDocumentFragment();
    for (const line of lines) {
      for (const word of line.words) {
        for (const syl of word.syllables) {
          const span = document.createElement("span");
          span.className = "k-syl";
          span.dataset.noteIndex = String(syl.noteIndex);
          span.textContent = stageText(syl.text);
          lineSylEls.set(syl.noteIndex, span);
          frag.appendChild(span);
        }
      }
    }
    wordsEl.replaceChildren(frag);
  };

  // A late font swap can move syllables without resizing the stage line.
  const refreshLayout = (): void => {
    if (disposed || !lines.length) return;
    layoutDirty = true;
    if (root.dataset.mode === "idle") placeBallAtRest();
    else showPage(Math.max(0, lastActiveNoteIndex));
  };
  document.fonts?.addEventListener("loadingdone", refreshLayout);
  // Pagination changes the line's height. Only a new width needs a reflow,
  // and writing the rows during observer delivery triggers a loop in WebKit.
  let lineWidth = 0;
  const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(([entry]) => {
    const width = entry.contentRect.width;
    if (width === lineWidth) return;
    lineWidth = width;
    if (width > 0) requestAnimationFrame(refreshLayout);
  }) : null;
  ro?.observe(stageLineEl);

  return {
    setLines(nextLines: readonly CarolLine[], nextNotes: readonly TimedCarolNote[]) {
      if (disposed) return;
      song = { lines: nextLines, notes: nextNotes };
      selectTrack(song);
      setMode("idle");

      placeBallAtRest();
    },

    cueGreeting(lines) {
      if (disposed) return;
      selectTrack({ lines, notes: [] });
      setMode("greeting");
      showPage(0);
      applyBallTransform(false, 0, 0, 1, 1);
    },

    updatePrelude(dedicationBody: string, signature?: string, bidi?: PreludeBidiTokens) {
      if (disposed) return;
      setMode("prelude");
      const sig = signature?.trim() ?? "";
      const addresseeToken = bidi?.addressee?.trim() ?? "";
      const senderToken = bidi?.sender?.trim() ?? "";
      const nextKey = `${dedicationBody}\0${sig}\0${addresseeToken}\0${senderToken}`;
      if (nextKey !== lastPreludeKey) {
        lastPreludeKey = nextKey;
        renderTextWithBdi(dedicationBodyEl, dedicationBody, addresseeToken);
        renderTextWithBdi(dedicationSigEl, sig, senderToken);
      }
      dedicationSigEl.hidden = sig.length === 0;
      applyBallTransform(false, 0, 0, 1, 1);
    },

    updateCountIn(beatIndex: number, totalBeats: number, beatPhase: number) {
      if (disposed || !song.lines.length) return;
      selectTrack(song);
      setMode("countin");
      if (lastActiveNoteIndex !== -1) clearSyllableStates();
      renderCountIn(beatIndex, totalBeats);
      bounceBallAboveFirstBox(beatPhase, 22);
    },

    updateSinging(elapsedSec: number, greeting?: KaraokeTrack) {
      if (disposed) return;
      selectTrack(greeting ?? song);
      if (!lines.length || !notes.length) return;
      setMode(greeting ? "greeting" : "singing");
      const index = findActiveNoteIndex(notes, elapsedSec);
      const note = notes[index];
      // Use the breath before a new phrase to let the singer read ahead.
      const upcoming = elapsedSec >= note.endSec && notes[index + 1] ? index + 1 : index;
      ensureBoxesMeasured(upcoming);
      updateSyllableStates(index);
      if (greeting) {
        applyBallTransform(false, 0, 0, 1, 1);
        return;
      }
      if (upcoming !== index && pageByNote[index] !== currentPage) {
        const first = cachedBoxes[0];
        if (first) applyBallTransform(true, first.centerX, first.topY, 1, 1);
        return;
      }
      const frame = computeKaraokeBall(cachedBoxes, notes, note.lineIndex, elapsedSec, isReducedMotion());
      const box = cachedBoxes.find((item) => item.noteIndex === index);
      if (!box) return;
      // Between rows, keep the bounce below the first line's descenders.
      const rowStep = box.topY - cachedBoxes[0].topY;
      const betweenRows = rowStep > 2;
      const size = betweenRows ? 0.65 : 1;
      const lift = betweenRows ? rowStep / 560 : Math.min(1, cachedBoxes[0].topY / 95);
      const y = box.topY + rowStep * 0.09 - (box.topY - frame.y) * lift;
      applyBallTransform(frame.visible, frame.x, y, frame.scaleX * size, frame.scaleY * size);
    },

    reset() {
      if (disposed) return;
      selectTrack(song);
      setMode("idle");
      countInEl.replaceChildren();
      clearSyllableStates();
      placeBallAtRest();
    },

    dispose() {
      disposed = true;
      document.fonts?.removeEventListener("loadingdone", refreshLayout);
      ro?.disconnect();
      lineSylEls.clear();
      cachedBoxes = [];
    },
  };
}
