import { initChimera } from "../vocal/chimera/wasm/chimera.ts";
import {
  CHOIR_PART_DEFS,
  CHOIR_SIZE_PARTS,
  VOICE_BY_ID,
  resolvePartBody,
  resolvePartF0,
  resolvePartGain,
  resolvePartHeadpiece,
  resolvePartPan,
  resolvePartSource,
  type CarolId,
  type HeadpieceId,
  type VoiceId,
  type VoicePartId,
} from "./carols.ts";
import {
  CARD_STAGE_HEIGHT,
  CARD_STAGE_WIDTH,
  downloadYuleCard,
} from "./cardExport.ts";
import { choirAudio, type ChoirPartSchedule } from "./choirAudio.ts";
import type { ChoirHandle, ChoirSlotConfig, ChoreographySnapshot } from "./headView.ts";
import {
  buildDedicationPhrases,
  composeSolemnDedication,
  dedicationSpeechCacheKey,
  type AudienceId,
  type WishId,
  type YearToneId,
} from "./dedication.ts";
import {
  mountKaraokeStage,
  renderTextWithBdi,
  type KaraokeHandle,
  type PreludeBidiTokens,
} from "./karaoke.ts";
import {
  buildYuleBroadsheet,
  effectiveCustomRecipient,
  formatShareText,
  planChoirPart,
  withSheetParams,
  type YuleBroadsheet,
} from "./lyrics.ts";
import {
  MidiBackingEngine,
  type BackingCarolStep,
  type CountInSchedule,
} from "./midiBacking.ts";
import {
  AUTOPLAY_UNLOCK_PROMPT,
  buildDecreeCacheKey,
  buildSkipCountInSchedule,
  canShowSkipPrelude,
  formatIdleCarolStatus,
  isCurrentAction,
  parseSeedInput,
  resolveRenderOutcome,
  type PlaybackState,
} from "./playback.ts";
import { mountSnowfall, type SnowfallHandle } from "./snow.ts";
import {
  MAX_YULE_SEED,
  MIN_YULE_SEED,
  parseYuleParams,
  sanitizeRecipient,
  sanitizeSender,
  serializeYuleParams,
  shuffleAllYuleParams,
  type YuleParams,
} from "./state.ts";

interface YulePlannerApi {
  readonly planSong: typeof import("../vocal/chimera/wasm/engine.ts").planSong;
  readonly planPhrases: typeof import("../vocal/chimera/wasm/engine.ts").planPhrases;
  readonly tokenizeIpa: typeof import("../vocal/chimera/wasm/engine.ts").tokenizeIpa;
  readonly textToPhrases: (text: string) => import("../vocal/chimera/wasm/types.ts").Phrase[];
  readonly ipaToPhrases: typeof import("../vocal/chimera/ui/speech.ts").ipaToPhrases;
}

const $ = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;

const heroStageEl = $<HTMLElement>("hero-stage");
const cinemaWorldEl = $<HTMLElement>("cinema-world");
const snowCanvas = $<HTMLCanvasElement>("snow-canvas");
const headEl = $<HTMLDivElement>("head");
const dedicationBannerEl = $<HTMLParagraphElement>("dedication-banner");
const karaokeRootEl = $<HTMLDivElement>("karaoke-root");

const spreadJoyBtn = $<HTMLButtonElement>("spread-joy-btn");
const spreadJoySection = $<HTMLElement>("spread-joy");
const spreadJoyHeadingEl = $<HTMLHeadingElement>("spread-joy-heading");
const previewCardBtn = $<HTMLButtonElement>("preview-card");

const playToggleBtn = $<HTMLButtonElement>("play-toggle");
const shuffleBtn = $<HTMLButtonElement>("shuffle-all");
const decreeBtn = $<HTMLButtonElement>("speak-decree");
const skipPreludeBtn = document.getElementById("skip-prelude") as HTMLButtonElement | null;
const statusEl = $<HTMLDivElement>("status");
const statusProgressEl = document.getElementById("status-progress") as HTMLSpanElement | null;
const transportTimeEl = document.getElementById("transport-time") as HTMLSpanElement | null;
const meterEl = $<HTMLDivElement>("meter");
const levelEl = $<HTMLElement>("level");

const carolSel = $<HTMLSelectElement>("carol");
const voiceSel = $<HTMLSelectElement>("voice");
const hatSel = $<HTMLSelectElement>("hat");
const backingChk = $<HTMLInputElement>("backing");
const morphChk = $<HTMLInputElement>("morph");
const snowChk = $<HTMLInputElement>("snow");

const hymnNoEl = $<HTMLSpanElement>("hymn-no");
const hymnTitleEl = $<HTMLHeadingElement>("hymn-title");
const hymnMetaEl = $<HTMLDivElement>("hymn-meta");
const hymnSeedEl = $<HTMLSpanElement>("hymn-seed");
const hymnDedicationEl = $<HTMLParagraphElement>("hymn-dedication");
const hymnLinesEl = $<HTMLDivElement>("hymn-lines");
const hymnFootnoteEl = $<HTMLParagraphElement>("hymn-footnote");

const feastNameEl = $<HTMLDivElement>("feast-name");
const dishNameEl = $<HTMLDivElement>("dish-name");
const dishNoteEl = $<HTMLParagraphElement>("dish-note");
const honorificEl = $<HTMLDivElement>("honorific");
const decreeEl = $<HTMLParagraphElement>("decree-text");

const audienceSel = $<HTMLSelectElement>("audience");
const recipientInput = $<HTMLInputElement>("recipient");
const yearToneSel = $<HTMLSelectElement>("year-tone");
const wishToneSel = $<HTMLSelectElement>("wish-tone");
const senderInput = $<HTMLInputElement>("sender");
const dedicationPreviewBodyEl = $<HTMLSpanElement>("dedication-preview-body");
const dedicationPreviewSigEl = $<HTMLSpanElement>("dedication-preview-sig");
const seedGroup = $<HTMLDivElement>("seed-group");
const seedStatusEl = $<HTMLParagraphElement>("seed-status");
const seedInput = $<HTMLInputElement>("seed-input");
const applySeedBtn = $<HTMLButtonElement>("apply-seed");
const copyLinkBtn = $<HTMLButtonElement>("copy-link");
const copyTextBtn = $<HTMLButtonElement>("copy-text");
const downloadCardBtn = $<HTMLButtonElement>("download-card");
const shareStatusEl = $<HTMLDivElement>("share-status");

const midiBacking = new MidiBackingEngine();
const karaoke: KaraokeHandle = mountKaraokeStage(karaokeRootEl);

let params: YuleParams = parseYuleParams(window.location.search);
let sheet: YuleBroadsheet | null = null;
let state: PlaybackState = { kind: "ready" };
let plannerApi: YulePlannerApi | null = null;
let plannerPromise: Promise<YulePlannerApi> | null = null;
let choirView: ChoirHandle | null = null;
let snowfall: SnowfallHandle | null = null;
let sylEls = new Map<number, HTMLElement>();
let activeNoteIndex = -1;
let animRaf = 0;
let timeBuf = new Uint8Array(0);
let lastMeterPct = 0;
let actionId = 0;
let activeCountIn: CountInSchedule | null = null;
let autoplayUnlockCleanup: (() => void) | null = null;
let autoplayPending = false;
let preludeActive = false;
let preludeSkipped = false;
let currentChoirKey: string | null = null;

const idleCarolStatus = (): string => formatIdleCarolStatus(sheet?.carol);

const pluralRules = new Intl.PluralRules("en");
const numberFormat = new Intl.NumberFormat("en");

function formatCount(count: number, singular: string, plural: string): string {
  return `${numberFormat.format(count)} ${pluralRules.select(count) === "one" ? singular : plural}`;
}

function currentDedication() {
  return composeSolemnDedication(params);
}

function currentDedicationBidi(): PreludeBidiTokens {
  return {
    addressee: effectiveCustomRecipient(params) || undefined,
    sender: params.from.trim() || undefined,
  };
}

function renderDedicationBanner(target: string): void {
  if (target) {
    dedicationBannerEl.dataset.empty = "0";
    const leftOrn = document.createElement("span");
    leftOrn.className = "ded-ornament";
    leftOrn.setAttribute("aria-hidden", "true");
    leftOrn.textContent = "✶";
    const rightOrn = document.createElement("span");
    rightOrn.className = "ded-ornament";
    rightOrn.setAttribute("aria-hidden", "true");
    rightOrn.textContent = "✶";
    const bdi = document.createElement("bdi");
    bdi.textContent = target;
    dedicationBannerEl.replaceChildren(
      leftOrn,
      document.createTextNode("For "),
      bdi,
      rightOrn,
    );
  } else {
    dedicationBannerEl.dataset.empty = "1";
    dedicationBannerEl.textContent = "";
  }
}

function renderDedicationPreview(): void {
  const dedication = currentDedication();
  const bidi = currentDedicationBidi();
  renderDedicationBanner(dedication.bannerTarget);
  renderTextWithBdi(dedicationPreviewBodyEl, dedication.body, bidi.addressee);
  renderTextWithBdi(dedicationPreviewSigEl, dedication.signature, bidi.sender);
  if (
    karaokeRootEl.dataset.mode === "prelude" &&
    (state.kind !== "singing" || state.mode !== "decree") &&
    (state.kind !== "synthesizing" || state.mode !== "decree")
  ) {
    karaoke.updatePrelude(dedication.body, dedication.signature, bidi);
  }
}

function renderDedicationWithBdi(
  el: HTMLElement,
  bannerTarget: string,
  signature: string,
  sender?: string,
): void {
  const nodes: Node[] = [];
  if (bannerTarget) {
    const bdi = document.createElement("bdi");
    bdi.textContent = bannerTarget;
    nodes.push(document.createTextNode("Dedicated to "), bdi);
  }
  if (signature) {
    const prefix = bannerTarget ? " · " : "";
    const trimmedSender = sender?.trim() ?? "";
    const senderIdx = trimmedSender ? signature.indexOf(trimmedSender) : -1;
    if (senderIdx >= 0) {
      nodes.push(document.createTextNode(prefix + signature.slice(0, senderIdx)));
      const senderBdi = document.createElement("bdi");
      senderBdi.textContent = trimmedSender;
      nodes.push(senderBdi);
      const tail = signature.slice(senderIdx + trimmedSender.length);
      if (tail) nodes.push(document.createTextNode(tail));
    } else {
      nodes.push(document.createTextNode(prefix + signature));
    }
  }
  el.replaceChildren(...nodes);
}

function renderDecreeWithBdi(el: HTMLElement, current: YuleBroadsheet): void {
  const to = effectiveCustomRecipient(current.params);
  if (!to) {
    el.textContent = current.folklore.decree;
    return;
  }
  const prefix = `${current.folklore.decreeOpener}, `;
  const suffix = ` is hereby proclaimed ${current.folklore.honorific} for ${current.folklore.feastName}, and ${current.folklore.decreeCloser}`;
  const bdi = document.createElement("bdi");
  bdi.textContent = to;
  el.replaceChildren(
    document.createTextNode(prefix),
    bdi,
    document.createTextNode(suffix),
  );
}

function renderRecipientText(current: YuleBroadsheet): void {
  renderDedicationPreview();
  const dedication = composeSolemnDedication(current.params);
  if (dedication.bannerTarget || dedication.signature) {
    renderDedicationWithBdi(
      hymnDedicationEl,
      dedication.bannerTarget,
      dedication.signature,
      current.params.from,
    );
    hymnDedicationEl.hidden = false;
  } else {
    hymnDedicationEl.textContent = "";
    hymnDedicationEl.hidden = true;
  }
  renderDecreeWithBdi(decreeEl, current);
}

function ensureSheet(): YuleBroadsheet {
  if (!sheet) {
    sheet = buildYuleBroadsheet(params);
    renderBroadsheet(sheet);
  }
  return sheet;
}

function buildChoirSlots(current: YuleParams): ChoirSlotConfig[] {
  const voice = VOICE_BY_ID[current.voice];
  return CHOIR_SIZE_PARTS.trio.map((part) => {
    const def = CHOIR_PART_DEFS[part];
    return {
      part,
      label: part === "lead" ? `${def.label} (${voice.label})` : def.label,
      body: resolvePartBody(part, voice),
      hat: resolvePartHeadpiece(current.hat, part),
      colorSpot: def.colorSpot,
    };
  });
}

function setStatus(message: string, isError = false): void {
  if (statusProgressEl) {
    statusProgressEl.textContent = "";
  }
  if (statusEl.textContent === message && statusEl.classList.contains("error") === isError) {
    return;
  }
  statusEl.textContent = message;
  statusEl.classList.toggle("error", isError);
}

function setProgressStatus(message: string): void {
  statusEl.textContent = "";
  statusEl.classList.remove("error");
  if (statusProgressEl && statusProgressEl.textContent !== message) {
    statusProgressEl.textContent = message;
  }
}

function setShareStatus(message: string, isError = false): void {
  if (
    shareStatusEl.textContent === message &&
    shareStatusEl.classList.contains("error") === isError
  ) {
    return;
  }
  shareStatusEl.textContent = message;
  shareStatusEl.classList.toggle("error", isError);
}

function formatClockTime(sec: number): string {
  const clamped = Number.isFinite(sec) ? Math.max(0, Math.floor(sec)) : 0;
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

function setTransportTime(text: string): void {
  if (!transportTimeEl || transportTimeEl.textContent === text) return;
  transportTimeEl.textContent = text;
}

function setSkipPreludeVisible(visible: boolean): void {
  if (!skipPreludeBtn || skipPreludeBtn.hidden === !visible) return;
  if (!visible && document.activeElement === skipPreludeBtn) {
    playToggleBtn.focus({ preventScroll: true });
  }
  skipPreludeBtn.hidden = !visible;
}

function shouldShowSkipPrelude(): boolean {
  return canShowSkipPrelude({
    state,
    preludeActive,
    preludeSkipped,
    autoplayPending,
    nowSec: choirAudio.ctx?.currentTime ?? 0,
    countInStartAt: activeCountIn?.countInStartAt ?? null,
  });
}

function setMeterFraction(fraction: number): void {
  const clamped = Math.max(0, Math.min(1, fraction));
  const pct = Math.round(clamped * 100);
  if (pct !== lastMeterPct) {
    lastMeterPct = pct;
    levelEl.style.transform = `scaleX(${clamped})`;
  }
}

function clearActiveSyllable(): void {
  if (activeNoteIndex >= 0) {
    sylEls.get(activeNoteIndex)?.classList.remove("active");
    activeNoteIndex = -1;
  }
}

function setActiveSyllable(index: number): void {
  if (index === activeNoteIndex) return;
  clearActiveSyllable();
  if (index >= 0) {
    const el = sylEls.get(index);
    if (el) {
      el.classList.add("active");
      activeNoteIndex = index;
    }
  }
}

function findActiveNoteIndex(current: YuleBroadsheet, elapsedSec: number): number {
  for (let i = 0; i < current.notes.length; i += 1) {
    const entry = current.notes[i];
    if (elapsedSec >= entry.startSec && elapsedSec < entry.endSec) {
      return i;
    }
  }
  return -1;
}

function getChoreographySnapshot(): ChoreographySnapshot {
  const bpm = sheet?.bpm ?? 128;
  const beatPhase = midiBacking.beatPhase(choirAudio.ctx);

  // While the center Lead head narrates the solemn dedication, Lead speaks ceremonially
  // and Treble + Bass turn inward and listen silently.
  if (choirAudio.isNarrating()) {
    return {
      mode: "decree",
      bpm: 96,
      beatPhase,
      isRefrain: false,
    };
  }

  if (state.kind === "synthesizing" && state.mode === "carol") {
    return {
      mode: "vamp",
      bpm,
      beatPhase,
      isRefrain: false,
    };
  }

  if (state.kind === "singing") {
    if (state.mode === "decree") {
      return {
        mode: "decree",
        bpm: 96,
        beatPhase,
        isRefrain: false,
      };
    }
    const signed = choirAudio.signedElapsedSec();
    if (signed < 0) {
      return {
        mode: "vamp",
        bpm,
        beatPhase,
        isRefrain: false,
      };
    }
    const current = sheet;
    const noteIdx = current ? findActiveNoteIndex(current, signed) : -1;
    const activeLine =
      current && noteIdx >= 0 ? current.lines[current.notes[noteIdx].lineIndex] : undefined;
    return {
      mode: "singing",
      bpm,
      beatPhase: (signed * bpm) / 60,
      isRefrain: Boolean(activeLine?.refrain),
      leadMidi: current && noteIdx >= 0 ? current.partNotes.lead[noteIdx]?.note.midi : undefined,
      bassMidi: current && noteIdx >= 0 ? current.partNotes.bass[noteIdx]?.note.midi : undefined,
      trebleMidi:
        current && noteIdx >= 0 ? current.partNotes.treble[noteIdx]?.note.midi : undefined,
    };
  }

  return {
    mode: "idle",
    bpm,
    beatPhase: 0,
    isRefrain: false,
  };
}

function resetStagePlaybackState(): void {
  activeCountIn = null;
  currentChoirKey = null;
  preludeActive = false;
  preludeSkipped = false;
  setSkipPreludeVisible(false);
  setTransportTime("");
  choirAudio.stopNarration();
  midiBacking.stop();
  karaoke.reset();
}

function stopAnimLoop(): void {
  if (animRaf) {
    cancelAnimationFrame(animRaf);
    animRaf = 0;
  }
  setMeterFraction(0);
}

function tickAnim(): void {
  if (state.kind !== "singing" && state.kind !== "synthesizing") {
    animRaf = 0;
    return;
  }

  if (state.kind === "synthesizing") {
    setSkipPreludeVisible(shouldShowSkipPrelude());
    setTransportTime("");
    if (state.mode === "carol") {
      if (preludeActive && !preludeSkipped) {
        const dedication = currentDedication();
        karaoke.updatePrelude(dedication.body, dedication.signature, currentDedicationBidi());
      }
      const analyser = choirAudio.analyser;
      if (analyser && choirAudio.isNarrating()) {
        if (timeBuf.length !== analyser.fftSize) {
          timeBuf = new Uint8Array(analyser.fftSize);
        }
        analyser.getByteTimeDomainData(timeBuf);
        let peak = 0;
        for (let i = 0; i < timeBuf.length; i += 1) {
          peak = Math.max(peak, Math.abs(timeBuf[i] - 128));
        }
        setMeterFraction(Math.min(1, (peak / 128) * 1.6));
      }
    }
    animRaf = requestAnimationFrame(tickAnim);
    return;
  }

  // state.kind === "singing"
  const analyser = choirAudio.analyser;
  if (analyser) {
    if (timeBuf.length !== analyser.fftSize) {
      timeBuf = new Uint8Array(analyser.fftSize);
    }
    analyser.getByteTimeDomainData(timeBuf);
    let peak = 0;
    for (let i = 0; i < timeBuf.length; i += 1) {
      peak = Math.max(peak, Math.abs(timeBuf[i] - 128));
    }
    setMeterFraction(Math.min(1, (peak / 128) * 1.6));
  }

  const signedElapsed = choirAudio.signedElapsedSec();
  if (!choirAudio.isPlaying() || signedElapsed >= state.durationSec + 0.16) {
    resetStagePlaybackState();
    transition({ kind: "ready" }, idleCarolStatus());
    return;
  }

  if (state.mode === "carol" && sheet) {
    if (signedElapsed < 0) {
      setTransportTime("");
      setSkipPreludeVisible(shouldShowSkipPrelude());
      const now = choirAudio.ctx?.currentTime ?? 0;
      if (activeCountIn && now < activeCountIn.countInStartAt) {
        if (!preludeSkipped) {
          const dedication = currentDedication();
          karaoke.updatePrelude(dedication.body, dedication.signature, currentDedicationBidi());
        }
      } else if (activeCountIn) {
        const rawBeat = Math.floor((now - activeCountIn.countInStartAt) / activeCountIn.beatSec);
        const beatIndex = Math.max(0, Math.min(activeCountIn.countInBeats - 1, rawBeat));
        const countBeatPhase = (signedElapsed * sheet.bpm) / 60;
        karaoke.updateCountIn(beatIndex, activeCountIn.countInBeats, countBeatPhase);
        setStatus("");
      }
    } else {
      setSkipPreludeVisible(false);
      karaoke.updateSinging(signedElapsed);
      setActiveSyllable(findActiveNoteIndex(sheet, signedElapsed));
      setStatus(`${sheet.carol.hymnNo} · ${sheet.carol.title}`);
      setTransportTime(
        `${formatClockTime(Math.min(signedElapsed, state.durationSec))} / ${formatClockTime(state.durationSec)}`,
      );
    }
  } else {
    setSkipPreludeVisible(false);
    setTransportTime("");
  }

  animRaf = requestAnimationFrame(tickAnim);
}

function startAnimLoop(): void {
  if (animRaf) cancelAnimationFrame(animRaf);
  animRaf = requestAnimationFrame(tickAnim);
}

function syncControlsFromState(): void {
  const isActive = state.kind === "singing" || state.kind === "synthesizing";
  playToggleBtn.textContent = isActive ? "Stop" : "Play carol";
  playToggleBtn.disabled = false;
  decreeBtn.disabled = state.kind === "synthesizing";
  meterEl.dataset.active = isActive ? "1" : "0";
  setSkipPreludeVisible(shouldShowSkipPrelude());
}

function transition(next: PlaybackState, statusMessage?: string): void {
  state = next;
  if (next.kind === "singing" || next.kind === "synthesizing") {
    startAnimLoop();
  } else {
    stopAnimLoop();
    clearActiveSyllable();
    setTransportTime("");
  }
  syncControlsFromState();
  if (next.kind === "error") {
    setStatus(next.message, true);
  } else if (statusMessage !== undefined) {
    setStatus(statusMessage, false);
  }
}

function syncUrl(): void {
  const query = serializeYuleParams(params);
  if (window.location.search !== query) {
    window.history.replaceState(null, "", query);
  }
}

function shareUrl(): string {
  return new URL(serializeYuleParams(params), window.location.href).href;
}

function renderBroadsheet(current: YuleBroadsheet): void {
  hymnNoEl.textContent = current.carol.hymnNo;
  hymnTitleEl.textContent = current.carol.title;
  hymnMetaEl.textContent = `${current.carol.tuneName} · ${current.carol.meter} · 3-part · ${current.bpm} BPM`;
  hymnSeedEl.textContent = `seed #${current.params.seed}`;

  sylEls = new Map<number, HTMLElement>();
  activeNoteIndex = -1;
  const fragment = document.createDocumentFragment();

  for (const line of current.lines) {
    const lineDiv = document.createElement("div");
    lineDiv.className = line.refrain ? "hymn-line refrain" : "hymn-line";

    const wordsP = document.createElement("p");
    wordsP.className = "hymn-words";

    line.words.forEach((word, wordIdx) => {
      if (wordIdx > 0) {
        wordsP.appendChild(document.createTextNode(" "));
      }
      const wordSpan = document.createElement("span");
      wordSpan.className = "word-unit";
      for (const syl of word.syllables) {
        const sylSpan = document.createElement("span");
        sylSpan.className = "syl";
        sylSpan.dataset.noteIndex = String(syl.noteIndex);
        sylSpan.textContent = syl.text;
        wordSpan.appendChild(sylSpan);
        sylEls.set(syl.noteIndex, sylSpan);
      }
      wordsP.appendChild(wordSpan);
    });

    lineDiv.appendChild(wordsP);
    fragment.appendChild(lineDiv);
  }
  hymnLinesEl.replaceChildren(fragment);

  hymnFootnoteEl.textContent = `Shared vocabulary: ${formatCount(current.lexiconStats.uniqueInvented, "coined word", "coined words")} used ${formatCount(current.lexiconStats.inventedCount, "time", "times")} in this carol and folklore.`;

  feastNameEl.textContent = current.folklore.feastName;
  dishNameEl.textContent = current.folklore.dishName;
  dishNoteEl.textContent = current.folklore.dishNote;
  honorificEl.textContent = current.folklore.honorific;

  renderRecipientText(current);
  karaoke.setLines(current.lines, current.notes);
}

function hydrateControls(): void {
  carolSel.value = params.carol;
  voiceSel.value = params.voice;
  hatSel.value = params.hat;
  backingChk.checked = params.backing;
  morphChk.checked = params.morph;
  snowChk.checked = params.snow;
  audienceSel.value = params.audience;
  recipientInput.value = params.audience === "custom" ? params.to : "";
  yearToneSel.value = params.year;
  wishToneSel.value = params.wish;
  senderInput.value = params.from;
  seedInput.value = String(params.seed);
  midiBacking.setEnabled(params.backing);
}

function syncChoirStage(): void {
  const slots = buildChoirSlots(params);
  choirView?.setSlots(slots, choirAudio.sampleRate);
}

function updateParams(patch: Partial<YuleParams>, opts?: { stopIfSinging?: boolean }): void {
  params = { ...params, ...patch, choir: "trio" };
  sheet = buildYuleBroadsheet(params);
  renderBroadsheet(sheet);
  hydrateControls();
  syncUrl();

  if (opts?.stopIfSinging) {
    clearAutoplayUnlockListeners();
    if (state.kind === "singing" || state.kind === "synthesizing") {
      stopPlayback();
    } else if (state.kind === "ready" && !autoplayPending) {
      setStatus(idleCarolStatus());
    }
  }
}

function ensurePlanner(): Promise<YulePlannerApi> {
  if (plannerApi) return Promise.resolve(plannerApi);
  if (!plannerPromise) {
    plannerPromise = (async () => {
      await initChimera();
      const [
        { planSong, planPhrases, tokenizeIpa, EnglishG2P },
        { ipaToPhrases },
        { mountYuleChoir },
      ] = await Promise.all([
        import("../vocal/chimera/wasm/engine.ts"),
        import("../vocal/chimera/ui/speech.ts"),
        import("./headView.ts"),
      ]);

      const g2p = new EnglishG2P();
      plannerApi = {
        planSong,
        planPhrases,
        tokenizeIpa,
        textToPhrases: (text: string) => g2p.toPhrases(text),
        ipaToPhrases,
      };
      if (!choirView) {
        choirView = mountYuleChoir(headEl, choirAudio, buildChoirSlots(params), {
          getChoreography: getChoreographySnapshot,
        });
      }
      return plannerApi;
    })().catch((err) => {
      plannerPromise = null;
      throw err;
    });
  }
  return plannerPromise;
}

async function ensureAudio(): Promise<void> {
  choirAudio.prime();
  await choirAudio.start();
  if (choirAudio.ctx?.state !== "running") {
    await choirAudio.ctx?.resume();
  }
  if (choirAudio.ctx?.state !== "running") {
    throw new Error("Browser audio is locked. Select Play carol again to enable sound.");
  }
  choirAudio.setVolume(1);
  syncChoirStage();
}

function carolCacheKey(current: YuleBroadsheet): string {
  const p = current.params;
  return `carol:${p.seed}:${p.carol}:trio:${p.voice}:${p.morph ? 1 : 0}`;
}

function decreeCacheKey(current: YuleBroadsheet): string {
  return buildDecreeCacheKey(current.params);
}

function buildBackingSteps(current: YuleBroadsheet): BackingCarolStep[] {
  return current.notes.map((entry, idx) => ({
    startSec: entry.startSec,
    durationSec: Math.max(0.05, entry.endSec - entry.startSec),
    leadMidi: current.partNotes.lead[idx]?.note.midi ?? entry.note.midi,
    upperMidi: current.partNotes.treble[idx]?.note.midi ?? entry.note.midi,
    bassMidi: current.partNotes.bass[idx]?.note.midi ?? entry.note.midi,
    refrain: current.lines[entry.lineIndex]?.refrain ?? false,
  }));
}

function scheduleBackingTransition(
  audioCtx: AudioContext,
  backingDest: AudioNode,
  currentSheet: YuleBroadsheet,
  startAt: number,
  countInStartAt: number | undefined,
  swellLeadSec: number,
  swellRampSec: number,
): void {
  const swellOrigin = countInStartAt ?? startAt;
  midiBacking.setDuckLevel(
    1,
    Math.max(audioCtx.currentTime, swellOrigin - swellLeadSec),
    swellRampSec,
  );
  midiBacking.transitionToCarol(
    audioCtx,
    backingDest,
    buildBackingSteps(currentSheet),
    startAt,
    {
      bpm: currentSheet.bpm,
      beatsPerBar: currentSheet.carol.backing.beatsPerBar,
      feel: currentSheet.carol.backing.feel,
      totalDurationSec: currentSheet.durationSec,
      countInStartAt,
      countInChord: currentSheet.carol.backing.vampChords[0],
    },
  );
}

function clearAutoplayUnlockListeners(): void {
  const wasPending = autoplayPending;
  autoplayPending = false;
  if (autoplayUnlockCleanup) {
    autoplayUnlockCleanup();
    autoplayUnlockCleanup = null;
  }
  if (wasPending) {
    syncControlsFromState();
    if (statusEl.textContent === AUTOPLAY_UNLOCK_PROMPT) {
      setStatus(idleCarolStatus(), false);
    }
  }
}

function isInteractiveChromeTarget(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  return Boolean(
    target.closest("nav, button, input, select, textarea, a, label, summary, details"),
  );
}

function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

function scrollToSection(el: HTMLElement): void {
  el.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "start" });
}

function armAutoplayUnlockOnGesture(): void {
  clearAutoplayUnlockListeners();
  autoplayPending = true;
  setSkipPreludeVisible(false);
  const dedication = currentDedication();
  karaoke.updatePrelude(dedication.body, dedication.signature, currentDedicationBidi());
  playToggleBtn.textContent = "Start with sound";
  setStatus(AUTOPLAY_UNLOCK_PROMPT);

  const activePointers = new Map<number, { readonly x: number; readonly y: number }>();
  let maxPointers = 0;
  let movedOrPinched = false;
  const dragThresholdPx = 8;

  const triggerFromGesture = (): void => {
    clearAutoplayUnlockListeners();
    choirAudio.prime();
    void singCarol();
  };

  const onPointerDown = (event: PointerEvent): void => {
    if (activePointers.size === 0) {
      maxPointers = 0;
      movedOrPinched = false;
    }
    activePointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    maxPointers = Math.max(maxPointers, activePointers.size);
    if (maxPointers > 1) {
      movedOrPinched = true;
    }
  };

  const onPointerMove = (event: PointerEvent): void => {
    const start = activePointers.get(event.pointerId);
    if (!start) return;
    if (Math.hypot(event.clientX - start.x, event.clientY - start.y) > dragThresholdPx) {
      movedOrPinched = true;
    }
  };

  const onPointerUp = (event: PointerEvent): void => {
    const start = activePointers.get(event.pointerId);
    if (start) {
      if (Math.hypot(event.clientX - start.x, event.clientY - start.y) > dragThresholdPx) {
        movedOrPinched = true;
      }
      activePointers.delete(event.pointerId);
    }
  };

  const onPointerCancel = (event: PointerEvent): void => {
    movedOrPinched = true;
    activePointers.delete(event.pointerId);
  };

  const onTouchStart = (event: TouchEvent): void => {
    if (event.touches.length > 1) {
      maxPointers = Math.max(maxPointers, event.touches.length);
      movedOrPinched = true;
    }
  };

  const onTouchEnd = (event: TouchEvent): void => {
    if (event.touches.length > 0 || movedOrPinched || maxPointers > 1) return;
    if (!(event.target instanceof Node) || !heroStageEl.contains(event.target)) return;
    if (isInteractiveChromeTarget(event.target)) return;
    if (event.cancelable) event.preventDefault();
    triggerFromGesture();
  };

  const onClick = (event: MouseEvent): void => {
    if (movedOrPinched || maxPointers > 1) return;
    if (!(event.target instanceof Node) || !heroStageEl.contains(event.target)) return;
    if (isInteractiveChromeTarget(event.target)) return;
    triggerFromGesture();
  };

  const onKeyDown = (event: KeyboardEvent): void => {
    if (event.repeat) return;
    if (event.code !== "Space" && event.code !== "Enter") return;
    if (isInteractiveChromeTarget(event.target)) return;
    event.preventDefault();
    event.stopPropagation();
    triggerFromGesture();
  };

  heroStageEl.addEventListener("pointerdown", onPointerDown, true);
  document.addEventListener("pointermove", onPointerMove, true);
  document.addEventListener("pointerup", onPointerUp, true);
  document.addEventListener("pointercancel", onPointerCancel, true);
  heroStageEl.addEventListener("touchstart", onTouchStart, true);
  document.addEventListener("touchend", onTouchEnd, { capture: true, passive: false });
  document.addEventListener("click", onClick, true);
  document.addEventListener("keydown", onKeyDown, true);
  autoplayUnlockCleanup = () => {
    heroStageEl.removeEventListener("pointerdown", onPointerDown, true);
    document.removeEventListener("pointermove", onPointerMove, true);
    document.removeEventListener("pointerup", onPointerUp, true);
    document.removeEventListener("pointercancel", onPointerCancel, true);
    heroStageEl.removeEventListener("touchstart", onTouchStart, true);
    document.removeEventListener("touchend", onTouchEnd, true);
    document.removeEventListener("click", onClick, true);
    document.removeEventListener("keydown", onKeyDown, true);
  };
}

async function singCarol(opts?: { readonly autoplay?: boolean }): Promise<void> {
  const token = ++actionId;
  const current = ensureSheet();
  activeCountIn = null;
  currentChoirKey = null;
  preludeActive = false;
  preludeSkipped = false;
  clearAutoplayUnlockListeners();
  setSkipPreludeVisible(false);
  setTransportTime("");

  try {
    if (opts?.autoplay) {
      const unlocked = await choirAudio.tryAutoplayUnlock();
      if (!isCurrentAction(token, actionId)) return;
      if (!unlocked) {
        armAutoplayUnlockOnGesture();
        return;
      }
      choirAudio.setVolume(1);
      syncChoirStage();
    } else {
      transition({ kind: "synthesizing", mode: "carol" }, "Preparing choir…");
      setMeterFraction(0.02);
      await ensureAudio();
      if (!isCurrentAction(token, actionId)) return;
    }

    const ctx = choirAudio.ctx!;
    const backingDest = choirAudio.outputNode ?? ctx.destination;
    const backingSpec = current.carol.backing;

    // Start the corny MIDI prelude immediately, gently ducked underneath the spoken dedication.
    midiBacking.setEnabled(params.backing);
    midiBacking.startVamp(ctx, backingDest, {
      bpm: current.bpm,
      beatsPerBar: backingSpec.beatsPerBar,
      vampChords: backingSpec.vampChords,
      feel: backingSpec.feel,
    });
    midiBacking.setDuckLevel(0.36, ctx.currentTime, 0.2);

    preludeActive = true;
    const dedication = currentDedication();
    karaoke.updatePrelude(dedication.body, dedication.signature, currentDedicationBidi());
    if (opts?.autoplay) {
      transition({ kind: "synthesizing", mode: "carol" }, "Preparing choir…");
      setMeterFraction(0.02);
    } else {
      setSkipPreludeVisible(shouldShowSkipPrelude());
    }

    const planner = await ensurePlanner();
    if (!isCurrentAction(token, actionId)) return;

    // Plan the solo narration for the center Lead head.
    const narrationBody = resolvePartBody("lead", current.voice);
    const narrationF0 = resolvePartF0("lead", current.voice);
    const narrationSource = {
      f0: narrationF0,
      ...resolvePartSource("lead", current.voice),
      vibratoDepth: 0,
    };
    const narrationPhrases = buildDedicationPhrases(params, {
      tokenizeIpa: planner.tokenizeIpa,
      textToPhrases: planner.textToPhrases,
    });
    const narrationRate = Math.max(
      0.88,
      Math.min(1.08, Number((0.98 * current.voice.tempoScale).toFixed(2))),
    );
    const narrationPlan =
      narrationPhrases.length > 0
        ? planner.planPhrases(narrationPhrases, {
          body: narrationBody,
          t0: 0,
          rate: narrationRate,
          f0: narrationF0,
        })
        : null;

    // Plan all 3 choir parts to synthesize in parallel while the Lead head narrates.
    const schedules: Partial<Record<VoicePartId, ChoirPartSchedule>> = {};
    for (const part of CHOIR_SIZE_PARTS.trio) {
      const body = resolvePartBody(part, current.voice);
      const source = {
        f0: resolvePartF0(part, current.voice),
        ...resolvePartSource(part, current.voice),
      };
      const rawPlan = planChoirPart(planner.planSong, current.partNotes[part], {
        body,
        bpm: current.bpm,
        vibrato: current.vibrato,
      });
      const plan = {
        ...rawPlan,
        end: Math.max(rawPlan.end, current.durationSec),
      };
      schedules[part] = {
        plan,
        body,
        source,
        gain: resolvePartGain("trio", part),
        pan: resolvePartPan("trio", part),
      };
    }

    const narrationKey = dedicationSpeechCacheKey(params, current.voice.id);
    const choirKey = carolCacheKey(current);
    currentChoirKey = choirKey;

    const narrationPromise = narrationPlan
      ? choirAudio
        .renderAndPlayNarration(narrationKey, {
          plan: narrationPlan,
          body: narrationBody,
          source: narrationSource,
          gain: 1.0,
          pan: 0,
        })
        .catch(() => ({ durationSec: 0, startAt: 0, endAt: 0 }))
      : Promise.resolve({ durationSec: 0, startAt: 0, endAt: 0 });

    const choirPrepPromise = choirAudio.prepareChoir(choirKey, schedules, (fraction) => {
      if (isCurrentAction(token, actionId) && state.kind === "synthesizing") {
        if (!choirAudio.isNarrating()) {
          setMeterFraction(fraction);
        }
        setProgressStatus(fraction >= 1 ? "" : `Preparing choir… ${Math.round(fraction * 100)}%`);
      }
    });

    const [narrationResult, prepResult] = await Promise.all([narrationPromise, choirPrepPromise]);

    const outcome = resolveRenderOutcome(token, actionId, state.kind, prepResult.durationSec);
    if (outcome.action === "ignore") return;
    if (outcome.action === "recover-ready") {
      resetStagePlaybackState();
      transition({ kind: "ready" }, outcome.status);
      return;
    }

    // Wait until BOTH narration finishes (+ 0.25s breath) AND the current prelude bar completes,
    // then swell the MIDI backing back up and count the choir in with jingle bells.
    const narrationTailEnd = narrationResult.endAt > 0 ? narrationResult.endAt + 0.25 : 0;

    const playResult = choirAudio.playPreparedChoir(choirKey, {
      resolveStartAt: (audioCtx) => {
        if (preludeSkipped) {
          const entry = buildSkipCountInSchedule(
            audioCtx.currentTime,
            current.bpm,
            backingSpec.beatsPerBar,
          );
          activeCountIn = entry;
          return entry.carolStartAt;
        }
        const minLeadSec = Math.max(0.18, narrationTailEnd - audioCtx.currentTime);
        const entry = midiBacking.nextCountInEntry(audioCtx, {
          minLeadSec,
          minPreludeBars: 1,
        });
        activeCountIn = entry;
        return entry.carolStartAt;
      },
      onScheduled: (startAt) => {
        if (!isCurrentAction(token, actionId)) return;
        scheduleBackingTransition(
          ctx,
          backingDest,
          current,
          startAt,
          activeCountIn?.countInStartAt,
          0.18,
          0.22,
        );
      },
    });

    if (playResult.durationSec <= 0) {
      resetStagePlaybackState();
      transition({ kind: "ready" }, "Ready to sing. Select Play carol to try again.");
      return;
    }

    transition({ kind: "singing", durationSec: playResult.durationSec, mode: "carol" }, "");
  } catch (err) {
    if (!isCurrentAction(token, actionId)) return;
    resetStagePlaybackState();
    transition({
      kind: "error",
      message: err instanceof Error ? err.message : String(err),
    });
  }
}

async function speakDecree(): Promise<void> {
  const token = ++actionId;
  const current = ensureSheet();

  activeCountIn = null;
  currentChoirKey = null;
  preludeActive = false;
  preludeSkipped = false;
  clearAutoplayUnlockListeners();
  setSkipPreludeVisible(false);
  setTransportTime("");
  choirAudio.stopAll();
  resetStagePlaybackState();

  transition({ kind: "synthesizing", mode: "decree" }, "Preparing folklore decree…");
  setMeterFraction(0);

  try {
    await ensureAudio();
    if (!isCurrentAction(token, actionId)) return;

    const planner = await ensurePlanner();
    if (!isCurrentAction(token, actionId)) return;

    const phrases = planner.ipaToPhrases(current.folklore.decreeSpeakIpa);
    if (phrases.length === 0) {
      resetStagePlaybackState();
      transition({ kind: "ready" }, "Unable to pronounce this decree. Shuffle and try again.");
      return;
    }

    const plan = planner.planPhrases(phrases, {
      body: current.voice.body,
      t0: 0,
      rate: Number((0.96 * current.voice.tempoScale).toFixed(2)),
      f0: current.voice.f0,
    });

    karaoke.updatePrelude(current.folklore.decree, current.folklore.honorific);

    const result = await choirAudio.renderAndPlayChoir(
      decreeCacheKey(current),
      {
        lead: {
          plan,
          body: current.voice.body,
          source: { f0: current.voice.f0, ...current.voice.source },
          gain: 0.96,
          pan: 0,
        },
      },
      (fraction) => {
        if (isCurrentAction(token, actionId) && state.kind === "synthesizing") {
          setMeterFraction(fraction);
          setProgressStatus(`Preparing folklore decree… ${Math.round(fraction * 100)}%`);
        }
      },
    );

    const outcome = resolveRenderOutcome(token, actionId, state.kind, result.durationSec, 0.8);
    if (outcome.action === "ignore") return;
    if (outcome.action === "recover-ready") {
      karaoke.reset();
      transition({ kind: "ready" }, outcome.status);
      return;
    }

    transition(
      { kind: "singing", durationSec: outcome.durationSec, mode: "decree" },
      "Speaking folklore decree…",
    );
  } catch (err) {
    if (!isCurrentAction(token, actionId)) return;
    karaoke.reset();
    transition({
      kind: "error",
      message: err instanceof Error ? err.message : String(err),
    });
  }
}

function stopPlayback(statusMessage = idleCarolStatus()): void {
  actionId += 1;
  clearAutoplayUnlockListeners();
  choirAudio.stopAll();
  resetStagePlaybackState();
  if (state.kind === "singing" || state.kind === "synthesizing") {
    transition({ kind: "ready" }, statusMessage);
  }
}

function clearSeedStatus(): void {
  seedStatusEl.textContent = "";
  seedStatusEl.classList.remove("error");
}

function commitPendingSeed(opts: { readonly stopIfSinging: boolean }): void {
  const parsed = parseSeedInput(seedInput.value, MIN_YULE_SEED, MAX_YULE_SEED);
  if (parsed === null) {
    seedInput.value = String(params.seed);
    seedStatusEl.textContent = `Enter a whole number from 1 to 999,999,999. Kept seed #${params.seed}.`;
    seedStatusEl.classList.add("error");
    return;
  }
  seedInput.value = String(parsed);
  if (parsed !== params.seed) {
    updateParams({ seed: parsed }, opts);
  }
}

spreadJoyBtn.addEventListener("click", () => {
  scrollToSection(spreadJoySection);
  spreadJoyHeadingEl.focus({ preventScroll: true });
});

previewCardBtn.addEventListener("click", () => {
  commitPendingSeed({ stopIfSinging: false });
  scrollToSection(heroStageEl);
  playToggleBtn.focus({ preventScroll: true });
  choirAudio.prime();
  void singCarol();
});

playToggleBtn.addEventListener("click", () => {
  if (state.kind === "singing" || state.kind === "synthesizing") {
    stopPlayback();
    return;
  }
  choirAudio.prime();
  void singCarol();
});

skipPreludeBtn?.addEventListener("click", () => {
  preludeSkipped = true;
  setSkipPreludeVisible(false);
  choirAudio.stopNarration();
  const ctx = choirAudio.ctx;
  const currentSheet = sheet;
  if (state.kind === "synthesizing" && state.mode === "carol") {
    karaoke.reset();
    if (ctx) {
      midiBacking.setDuckLevel(1, ctx.currentTime, 0.12);
    }
  } else if (
    state.kind === "singing" &&
    state.mode === "carol" &&
    currentChoirKey &&
    ctx &&
    currentSheet &&
    activeCountIn &&
    ctx.currentTime < activeCountIn.countInStartAt
  ) {
    karaoke.reset();
    const entry = buildSkipCountInSchedule(
      ctx.currentTime,
      currentSheet.bpm,
      currentSheet.carol.backing.beatsPerBar,
    );
    const backingDest = choirAudio.outputNode ?? ctx.destination;
    activeCountIn = entry;
    choirAudio.playPreparedChoir(currentChoirKey, {
      resolveStartAt: () => entry.carolStartAt,
      onScheduled: (startAt) => {
        scheduleBackingTransition(
          ctx,
          backingDest,
          currentSheet,
          startAt,
          entry.countInStartAt,
          0.05,
          0.05,
        );
      },
    });
  }
});

shuffleBtn.addEventListener("click", () => {
  const wasPlaying = state.kind === "singing" || state.kind === "synthesizing";
  const wasAutoplayPending = autoplayPending;
  clearAutoplayUnlockListeners();
  const next = shuffleAllYuleParams(params);
  clearSeedStatus();
  params = next;
  sheet = buildYuleBroadsheet(params);
  renderBroadsheet(sheet);
  hydrateControls();
  syncUrl();
  syncChoirStage();
  setShareStatus(`Shuffled to ${sheet.carol.title}, seed #${params.seed}.`);

  if (wasPlaying || wasAutoplayPending) {
    choirAudio.prime();
    void singCarol();
  } else {
    setStatus(idleCarolStatus());
  }
});

decreeBtn.addEventListener("click", () => {
  scrollToSection(heroStageEl);
  playToggleBtn.focus({ preventScroll: true });
  choirAudio.prime();
  void speakDecree();
});

carolSel.addEventListener("change", () => {
  updateParams({ carol: carolSel.value as CarolId }, { stopIfSinging: true });
});

voiceSel.addEventListener("change", () => {
  updateParams({ voice: voiceSel.value as VoiceId }, { stopIfSinging: true });
  syncChoirStage();
});

hatSel.addEventListener("change", () => {
  updateParams({ hat: hatSel.value as HeadpieceId });
  syncChoirStage();
});

backingChk.addEventListener("change", () => {
  params = { ...params, backing: backingChk.checked };
  midiBacking.setEnabled(params.backing);
  syncUrl();
});

morphChk.addEventListener("change", () => {
  updateParams({ morph: morphChk.checked }, { stopIfSinging: true });
});

snowChk.addEventListener("change", () => {
  params = { ...params, snow: snowChk.checked };
  snowfall?.setEnabled(params.snow);
  syncUrl();
});

audienceSel.addEventListener("change", () => {
  params = { ...params, audience: audienceSel.value as AudienceId };
  recipientInput.value = params.audience === "custom" ? params.to : "";
  sheet = withSheetParams(ensureSheet(), params);
  renderRecipientText(sheet);
  syncUrl();
});

recipientInput.addEventListener("input", () => {
  const nextTo = sanitizeRecipient(recipientInput.value);
  const nextAudience: AudienceId = nextTo.length > 0 ? "custom" : params.audience;
  if (nextTo === params.to && nextAudience === params.audience) return;
  params = { ...params, to: nextTo, audience: nextAudience };
  audienceSel.value = nextAudience;
  sheet = withSheetParams(ensureSheet(), params);
  renderRecipientText(sheet);
  syncUrl();
});

yearToneSel.addEventListener("change", () => {
  params = { ...params, year: yearToneSel.value as YearToneId };
  sheet = withSheetParams(ensureSheet(), params);
  renderRecipientText(sheet);
  syncUrl();
});

wishToneSel.addEventListener("change", () => {
  params = { ...params, wish: wishToneSel.value as WishId };
  sheet = withSheetParams(ensureSheet(), params);
  renderRecipientText(sheet);
  syncUrl();
});

senderInput.addEventListener("input", () => {
  const nextFrom = sanitizeSender(senderInput.value);
  if (nextFrom === params.from) return;
  params = { ...params, from: nextFrom };
  sheet = withSheetParams(ensureSheet(), params);
  renderRecipientText(sheet);
  syncUrl();
});

function applySeed(): void {
  commitPendingSeed({ stopIfSinging: true });
  // A blur may already have restored the active value. Keep that warning until the next edit.
  if (!seedStatusEl.classList.contains("error")) {
    seedStatusEl.textContent = `Loaded seed #${params.seed}.`;
  }
  seedGroup.scrollIntoView({ block: "nearest", behavior: "instant" });
}

// A press blurs the input before click. Wait for the target to be chosen before
// inserting feedback that could move it, even if the visitor holds the button.
let seedPress: "held" | "changed" | undefined;
function finishSeedPress(): void {
  if (seedPress === "changed") commitPendingSeed({ stopIfSinging: true });
  seedPress = undefined;
}
document.addEventListener("mousedown", (event) => {
  if (event.button === 0 && document.activeElement === seedInput && event.target !== seedInput) {
    seedPress = "held";
  }
});
document.addEventListener("click", finishSeedPress, true);
document.addEventListener("mouseup", () => {
  // Releasing away from the target may not produce a click.
  if (seedPress) requestAnimationFrame(finishSeedPress);
});
window.addEventListener("blur", finishSeedPress);

applySeedBtn.addEventListener("click", applySeed);
seedInput.addEventListener("input", clearSeedStatus);
seedInput.addEventListener("change", () => {
  if (seedPress) seedPress = "changed";
  else commitPendingSeed({ stopIfSinging: true });
});
seedInput.addEventListener("keydown", (event) => {
  if (event.key === "Enter") {
    event.preventDefault();
    applySeed();
  }
});

copyLinkBtn.addEventListener("click", async () => {
  commitPendingSeed({ stopIfSinging: false });
  const url = shareUrl();
  try {
    await navigator.clipboard.writeText(url);
    setShareStatus(`Link copied for seed #${params.seed}.`);
  } catch {
    setShareStatus("Unable to copy automatically. Copy the link from your browser address bar.", true);
  }
});

copyTextBtn.addEventListener("click", async () => {
  commitPendingSeed({ stopIfSinging: false });
  const current = ensureSheet();
  const text = formatShareText(current, shareUrl());
  try {
    await navigator.clipboard.writeText(text);
    setShareStatus("Lyrics and decree copied.");
  } catch {
    setShareStatus(
      `Unable to copy automatically. Select the lyrics under “${hymnTitleEl.textContent}” below.`,
      true,
    );
  }
});

downloadCardBtn.addEventListener("click", async () => {
  if (downloadCardBtn.ariaDisabled === "true") return;
  downloadCardBtn.ariaDisabled = "true";
  try {
    commitPendingSeed({ stopIfSinging: false });
    if (!choirView) {
      setShareStatus("Loading 3D choir for PNG card…");
      await ensurePlanner().catch(() => null);
    }
    const current = ensureSheet();
    setShareStatus("Rendering 1200×630 PNG card…");
    const snapshot =
      choirView?.captureSnapshot?.(CARD_STAGE_WIDTH * 2, CARD_STAGE_HEIGHT * 2) ??
      choirView?.getCanvas() ??
      null;
    const outcome = await downloadYuleCard(current, snapshot);
    if (outcome === "shared") {
      setShareStatus("Opened share sheet for PNG card.");
    } else if (outcome === "canceled") {
      setShareStatus("Share canceled.");
    } else {
      setShareStatus(`Saved unglish-yule-${current.carol.id}-${current.params.seed}.png.`);
    }
  } catch (err) {
    setShareStatus(err instanceof Error ? err.message : String(err), true);
  } finally {
    downloadCardBtn.ariaDisabled = null;
  }
});

// Space bar toggles Play/Stop when no form control or summary has focus.
document.addEventListener("keydown", (event) => {
  if (event.code !== "Space" || event.repeat) return;
  const tag = (event.target as HTMLElement | null)?.tagName;
  if (
    tag === "INPUT" ||
    tag === "SELECT" ||
    tag === "TEXTAREA" ||
    tag === "BUTTON" ||
    tag === "A" ||
    tag === "SUMMARY"
  ) {
    return;
  }
  event.preventDefault();
  playToggleBtn.click();
});

// Suppress CSS color transitions during OS light/dark theme switches so colors snap cleanly.
function installThemeTransitionSuppressor(): void {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
  const schemeQuery = window.matchMedia("(prefers-color-scheme: dark)");
  schemeQuery.addEventListener("change", () => {
    const style = document.createElement("style");
    style.textContent = "*,*::before,*::after{transition:none !important}";
    document.head.appendChild(style);
    void document.body.offsetHeight;
    requestAnimationFrame(() => {
      requestAnimationFrame(() => style.remove());
    });
  });
}

// Immediate frame-0 paint: stage snow, dedication plate, interactive Play button, and URL sync.
installThemeTransitionSuppressor();
snowfall = mountSnowfall(snowCanvas, cinemaWorldEl);
snowfall.setEnabled(params.snow);
hydrateControls();
renderDedicationPreview();
syncUrl();
setStatus("");
setTransportTime("");
setSkipPreludeVisible(false);
syncControlsFromState();

// Non-blocking boot: compose broadsheet on next macrotask (never stalls in background tabs),
// preload Chimera + 3D trio head, and autoplay on load (skipping autoplay under
// prefers-reduced-motion: reduce, and falling back to tap-anywhere unlock when browsers
// block unmuted audio before a user gesture).
window.setTimeout(() => {
  ensureSheet();
  if (state.kind === "ready" && !autoplayPending) {
    setStatus(idleCarolStatus());
  }
  void ensurePlanner()
    .then(() => {
      if (state.kind === "ready" && actionId === 0 && !prefersReducedMotion()) {
        void singCarol({ autoplay: true });
      }
    })
    .catch(() => {
      if (state.kind === "ready") {
        setStatus("Unable to load the 3D choir engine. Reload the page to try again.", true);
      }
    });
}, 0);
