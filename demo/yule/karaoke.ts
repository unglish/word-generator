import { formatLineText, type CarolLine, type TimedCarolNote } from "./lyrics.ts";

// Prefer a break between refrain groups. The stage can still wrap an oversized word.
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

export interface KaraokeHandle {
  setLines(lines: readonly CarolLine[], notes: readonly TimedCarolNote[]): void;
  updatePrelude(
    dedicationBody: string,
    signature?: string,
    bidi?: PreludeBidiTokens,
  ): void;
  updateCountIn(beatIndex: number, totalBeats: number, beatPhase: number): void;
  updateSinging(elapsedSec: number): void;
  reset(): void;
  dispose(): void;
}

export function renderTextWithBdi(
  el: HTMLElement,
  text: string,
  isolatedToken?: string,
): void {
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

function findActiveNoteIndex(notes: readonly TimedCarolNote[], elapsedSec: number): number {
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
  notes: readonly TimedCarolNote[],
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

  const noteDurationSec = Math.max(0.01, activeNote.endSec - activeNote.startSec);
  const u = clamp((elapsedSec - activeNote.startSec) / noteDurationSec, 0, 1);

  const nextBox =
    nextNote && nextNote.lineIndex === activeLineIndex
      ? boxes.find((box) => box.noteIndex === activeNoteIndex + 1)
      : undefined;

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

export function mountKaraokeStage(root: HTMLElement): KaraokeHandle {
  const preludeEl = ensureChild(root, ".karaoke-prelude", "div", "karaoke-prelude");
  const dedicationBodyEl = ensureChild(
    preludeEl,
    ".karaoke-dedication-body",
    "p",
    "karaoke-dedication-body",
  );
  const dedicationSigEl = ensureChild(
    preludeEl,
    ".karaoke-dedication-sig",
    "p",
    "karaoke-dedication-sig",
  );
  const countInEl = ensureChild(root, ".karaoke-countin", "p", "karaoke-countin");
  countInEl.setAttribute("aria-live", "off");
  const stageLineEl = ensureChild(root, ".karaoke-stage-line", "div", "karaoke-stage-line");
  if (!stageLineEl.style.position) {
    stageLineEl.style.position = "relative";
  }
  const ballEl = ensureChild(stageLineEl, ".karaoke-ball", "span", "karaoke-ball");
  ballEl.setAttribute("aria-hidden", "true");
  const wordsEl = ensureChild(stageLineEl, ".karaoke-words", "p", "karaoke-words");
  const nextEl = ensureChild(root, ".karaoke-next", "p", "karaoke-next");

  const motionQuery =
    typeof window !== "undefined" && typeof window.matchMedia === "function"
      ? window.matchMedia("(prefers-reduced-motion: reduce)")
      : null;

  let lines: readonly CarolLine[] = [];
  let notes: readonly TimedCarolNote[] = [];
  let currentLineIndex = -1;
  let lastActiveNoteIndex = -2;
  let lineSylEls = new Map<number, HTMLElement>();
  let cachedBoxes: SyllableBox[] = [];
  let boxesDirty = true;
  let countInBeatEls: HTMLElement[] = [];
  let lastCountInTotal = -1;
  let lastCountInBeat = -1;
  let lastPreludeKey = "";
  let disposed = false;

  const isReducedMotion = (): boolean => Boolean(motionQuery?.matches);

  const setMode = (nextMode: string): void => {
    if (root.dataset.mode !== nextMode) {
      if (root.dataset.mode === "prelude") {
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
    ballEl.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) scale(${scaleX.toFixed(3)}, ${scaleY.toFixed(3)})`;
  };

  const measureBoxes = (): void => {
    const stageRect = stageLineEl.getBoundingClientRect();
    const nextBoxes: SyllableBox[] = [];
    for (const [noteIndex, el] of lineSylEls) {
      const rect = el.getBoundingClientRect();
      nextBoxes.push({
        noteIndex,
        centerX: rect.left - stageRect.left + rect.width / 2,
        topY: rect.top - stageRect.top,
        width: rect.width,
      });
    }
    cachedBoxes = nextBoxes;
    boxesDirty = stageRect.width <= 0 && nextBoxes.length > 0;
  };

  const ensureBoxesMeasured = (): void => {
    if (boxesDirty) {
      measureBoxes();
    }
  };

  const nextLinePreviewText = (lineIdx: number): string => {
    const nextLine = lines[lineIdx + 1];
    return nextLine ? stageText(formatLineText(nextLine)) : "";
  };

  const clearSyllableStates = (): void => {
    for (const el of lineSylEls.values()) {
      el.classList.remove("active", "sung");
    }
    lastActiveNoteIndex = -1;
  };

  const updateSyllableStates = (activeNoteIndex: number): void => {
    if (activeNoteIndex === lastActiveNoteIndex) return;
    lastActiveNoteIndex = activeNoteIndex;
    for (const [noteIndex, el] of lineSylEls) {
      el.classList.toggle("sung", activeNoteIndex >= 0 && noteIndex < activeNoteIndex);
      el.classList.toggle("active", noteIndex === activeNoteIndex);
    }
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
    const y = firstBox.topY - hopHeight * hop;
    let scaleX = 1;
    let scaleY = 1;
    if (hop < 0.16) {
      const k = 1 - hop / 0.16;
      scaleX = 1 + 0.14 * k;
      scaleY = 1 - 0.12 * k;
    }
    applyBallTransform(true, firstBox.centerX, y, scaleX, scaleY);
  };

  const renderCountInBeats = (beatIndex: number, totalBeats: number): void => {
    const safeTotal = Math.max(1, Math.floor(Number.isFinite(totalBeats) ? totalBeats : 4));
    const clampedBeat = clamp(
      Math.floor(Number.isFinite(beatIndex) ? beatIndex : 0),
      0,
      safeTotal - 1,
    );
    if (clampedBeat === lastCountInBeat && safeTotal === lastCountInTotal) return;

    if (safeTotal !== lastCountInTotal) {
      const frag = document.createDocumentFragment();
      const leftOrn = document.createElement("span");
      leftOrn.className = "k-beat-orn";
      leftOrn.setAttribute("aria-hidden", "true");
      leftOrn.textContent = "✶";
      frag.appendChild(leftOrn);

      const nextBeatEls: HTMLElement[] = [];
      for (let i = 0; i < safeTotal; i += 1) {
        if (i > 0) {
          const sep = document.createElement("span");
          sep.className = "k-beat-sep";
          sep.setAttribute("aria-hidden", "true");
          sep.textContent = "·";
          frag.appendChild(sep);
        }
        const beatSpan = document.createElement("span");
        beatSpan.className = "k-beat";
        beatSpan.textContent = String(i + 1);
        frag.appendChild(beatSpan);
        nextBeatEls.push(beatSpan);
      }

      const rightOrn = document.createElement("span");
      rightOrn.className = "k-beat-orn";
      rightOrn.setAttribute("aria-hidden", "true");
      rightOrn.textContent = "✶";
      frag.appendChild(rightOrn);

      countInEl.replaceChildren(frag);
      countInBeatEls = nextBeatEls;
      lastCountInTotal = safeTotal;
    }

    for (let i = 0; i < countInBeatEls.length; i += 1) {
      const el = countInBeatEls[i];
      el.classList.toggle("active", i === clampedBeat);
      el.classList.toggle("passed", i < clampedBeat);
    }
    lastCountInBeat = clampedBeat;
  };

  const renderLine = (lineIdx: number): void => {
    currentLineIndex = lineIdx;
    lastActiveNoteIndex = -2;
    lineSylEls = new Map<number, HTMLElement>();
    cachedBoxes = [];
    boxesDirty = true;

    const line = lines[lineIdx];
    if (!line) {
      wordsEl.replaceChildren();
      nextEl.textContent = "";
      stageLineEl.classList.remove("is-refrain");
      applyBallTransform(false, 0, 0, 1, 1);
      return;
    }

    stageLineEl.classList.toggle("is-refrain", line.refrain);
    const frag = document.createDocumentFragment();
    line.words.forEach((word, wordIdx) => {
      if (wordIdx > 0) {
        frag.appendChild(document.createTextNode(" "));
      }
      const wordSpan = document.createElement("span");
      wordSpan.className = "k-word";
      for (const syl of word.syllables) {
        const sylSpan = document.createElement("span");
        sylSpan.className = "k-syl";
        sylSpan.dataset.noteIndex = String(syl.noteIndex);
        sylSpan.textContent = stageText(syl.text);
        wordSpan.appendChild(sylSpan);
        lineSylEls.set(syl.noteIndex, sylSpan);
      }
      frag.appendChild(wordSpan);
    });
    wordsEl.replaceChildren(frag);
    nextEl.textContent = nextLinePreviewText(lineIdx);
    measureBoxes();
  };

  // A late font swap can move syllables without resizing the stage line.
  const refreshLayout = (): void => {
    if (disposed || currentLineIndex < 0) return;
    measureBoxes();
    if (root.dataset.mode === "idle") placeBallAtRest();
  };
  document.fonts?.addEventListener("loadingdone", refreshLayout);
  const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(refreshLayout) : null;
  ro?.observe(stageLineEl);

  return {
    setLines(nextLines: readonly CarolLine[], nextNotes: readonly TimedCarolNote[]) {
      if (disposed) return;
      lines = nextLines;
      notes = nextNotes;
      setMode("idle");
      if (lines.length === 0) {
        renderLine(-1);
        return;
      }
      renderLine(0);
      placeBallAtRest();
    },

    updatePrelude(
      dedicationBody: string,
      signature?: string,
      bidi?: PreludeBidiTokens,
    ) {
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
      if (disposed || lines.length === 0) return;
      setMode("countin");
      if (currentLineIndex !== 0) {
        renderLine(0);
      }
      clearSyllableStates();
      const preview = nextLinePreviewText(0);
      if (nextEl.textContent !== preview) {
        nextEl.textContent = preview;
      }
      renderCountInBeats(beatIndex, totalBeats);
      bounceBallAboveFirstBox(beatPhase, 22);
    },

    updateSinging(elapsedSec: number) {
      if (disposed || lines.length === 0 || notes.length === 0) return;
      setMode("singing");
      ensureBoxesMeasured();

      const reduced = isReducedMotion();
      let frame = computeKaraokeBall(cachedBoxes, notes, currentLineIndex, elapsedSec, reduced);
      if (
        frame.activeLineIndex !== currentLineIndex &&
        frame.activeLineIndex >= 0 &&
        frame.activeLineIndex < lines.length
      ) {
        renderLine(frame.activeLineIndex);
        frame = computeKaraokeBall(cachedBoxes, notes, currentLineIndex, elapsedSec, reduced);
      } else if (nextEl.textContent !== nextLinePreviewText(currentLineIndex)) {
        nextEl.textContent = nextLinePreviewText(currentLineIndex);
      }

      updateSyllableStates(frame.activeNoteIndex);
      applyBallTransform(frame.visible, frame.x, frame.y, frame.scaleX, frame.scaleY);
    },

    reset() {
      if (disposed) return;
      setMode("idle");
      countInEl.replaceChildren();
      countInBeatEls = [];
      lastCountInTotal = -1;
      lastCountInBeat = -1;
      if (lines.length === 0) {
        renderLine(-1);
        return;
      }
      if (currentLineIndex !== 0) {
        renderLine(0);
      } else {
        clearSyllableStates();
        nextEl.textContent = nextLinePreviewText(0);
      }
      placeBallAtRest();
    },

    dispose() {
      disposed = true;
      document.fonts?.removeEventListener("loadingdone", refreshLayout);
      ro?.disconnect();
      lineSylEls.clear();
      cachedBoxes = [];
      countInBeatEls = [];
    },
  };
}
