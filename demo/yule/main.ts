import { greetingTrack, greetingLines } from "./greeting.ts";
import { mountSky, paintAurora } from "./aurora.ts";
import { mountBroadcast } from "./broadcast.ts";
import { initChoirEngine } from "./choirEngine.ts";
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
  cardFilename,
  downloadYuleCard,
} from "./cardExport.ts";
import { drawDedication } from "./dedicationArt.ts";
import { choirAudio, type ChoirPartSchedule } from "./choirAudio.ts";
import type { ChoirHandle, ChoirSlotConfig, ChoreographySnapshot } from "./headView.ts";
import {
  buildDedicationPhrases,
  composeSolemnDedication,
  salutation,
  suggestMessage,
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
  formatLineText,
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
  buildSkipCountInSchedule,
  canShowSkipPrelude,
  formatIdleCarolStatus,
  isCurrentAction,
  parseSeedInput,
  resolveRenderOutcome,
  type PlaybackState,
} from "./playback.ts";
import { mountPlayDisc } from "./playDisc.ts";
import { mountSnowfall, type SnowfallHandle } from "./snow.ts";
import { currentStage } from "./stage.ts";
import {
  sanitizeMessage,
  type Lock,
  MAX_YULE_SEED,
  randomYuleSeed,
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
  readonly plannedCounts: typeof import("../vocal/chimera/wasm/engine.ts").plannedCounts;
  readonly planPhrases: typeof import("../vocal/chimera/wasm/engine.ts").planPhrases;
  readonly tokenizeIpa: typeof import("../vocal/chimera/wasm/engine.ts").tokenizeIpa;
  readonly textToPhrases: (text: string) => import("../vocal/chimera/wasm/types.ts").Phrase[];
  readonly ipaToPhrases: typeof import("../vocal/chimera/ui/speech.ts").ipaToPhrases;
}

const stage = currentStage();
const { edition } = stage;
const PLAY = `Play ${edition.song}`;

const $ = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;
/** A control that a simpler editor leaves out. */
const optional = <T extends HTMLElement>(id: string): T | null => document.getElementById(id) as T | null;

const heroStageEl = $<HTMLElement>("hero-stage");
const cinemaWorldEl = $<HTMLElement>("cinema-world");
const snowCanvas = $<HTMLCanvasElement>("snow-canvas");
const headEl = $<HTMLDivElement>("head");
const dedicationBannerEl = $<HTMLParagraphElement>("dedication-banner");
const karaokeRootEl = $<HTMLDivElement>("karaoke-root");

const spreadJoyBtn = $<HTMLButtonElement>("spread-joy-btn");
const spreadJoySection = $<HTMLElement>("spread-joy");
const spreadJoyHeadingEl = $<HTMLHeadingElement>("spread-joy-heading");
const previewCardBtn = optional<HTMLButtonElement>("preview-card");

const playToggleBtn = $<HTMLButtonElement>("play-toggle");
const playLabel = $<HTMLSpanElement>("play-label");
const preludeCue = $<HTMLSpanElement>("prelude-cue");
const karaokeBall = $<HTMLSpanElement>("karaoke-ball");
const moveDisc = mountPlayDisc($<HTMLSpanElement>("play-disc"));
const shuffleBtn = optional<HTMLButtonElement>("shuffle-all");
const skipPreludeBtn = document.getElementById("skip-prelude") as HTMLButtonElement | null;
const statusEl = $<HTMLDivElement>("status");
const statusProgressEl = document.getElementById("status-progress") as HTMLSpanElement | null;
const transportTimeEl = document.getElementById("transport-time") as HTMLSpanElement | null;

// A card with one song has no menu of songs.
const carolSel = document.getElementById("carol") as HTMLSelectElement | null;
const voiceSel = $<HTMLSelectElement>("voice");
const hatSel = $<HTMLSelectElement>("hat");
const backingChk = $<HTMLInputElement>("backing");
// A card that always sings suffixed words has no switch for them.
const morphChk = document.getElementById("morph") as HTMLInputElement | null;
const snowChk = $<HTMLInputElement>("snow");

const audienceSel = optional<HTMLSelectElement>("audience");
const recipientInput = $<HTMLInputElement>("recipient");
const yearToneSel = optional<HTMLSelectElement>("year-tone");
const wishToneSel = optional<HTMLSelectElement>("wish-tone");
const senderInput = $<HTMLInputElement>("sender");
// The tabs for a handwritten or a ready-made greeting, and the panel of prompts.
const readyMade = optional<HTMLButtonElement>("ready-made");
const prompts = optional<HTMLDetailsElement>("prompt-details");
const seedGroup = $<HTMLDivElement>("seed-group");
const seedStatusEl = $<HTMLParagraphElement>("seed-status");
const seedInput = $<HTMLInputElement>("seed-input");
const applySeedBtn = optional<HTMLButtonElement>("apply-seed");
const seedVerse = optional("seed-verse");
const copyLinkBtn = $<HTMLButtonElement>("copy-link");
const copyTextBtn = $<HTMLButtonElement>("copy-text");
const downloadCardBtn = $<HTMLButtonElement>("download-card");
const shareFeedback = $("share-feedback");
const manualCopy = $("manual-copy");

// Keep the wrapping label in sync for both native and programmatic changes.
function bindSelectLabel(select: HTMLSelectElement): () => void {
  const label = document.createElement("span");
  label.className = "select-value";
  label.setAttribute("aria-hidden", "true");
  select.after(label);
  const sync = () => {
    const text = select.selectedOptions[0]?.label ?? "";
    if (label.textContent !== text) label.textContent = text;
  };
  select.addEventListener("change", sync);
  return sync;
}
const syncAudience = audienceSel && bindSelectLabel(audienceSel);
const syncPickers = [carolSel, voiceSel, hatSel, yearToneSel, wishToneSel]
  .filter((select) => select !== null)
  .map(bindSelectLabel);

const midiBacking = new MidiBackingEngine({ sleighBells: edition.id === "yule" });
const karaoke: KaraokeHandle = mountKaraokeStage(karaokeRootEl, heroStageEl.querySelector<HTMLElement>(".karaoke-prelude")!);

// Keep personal notes out of HTTP requests. Shared links open a clean
// recipient view, while editing keeps the same data in the current tab.
function isCard(fragment: URLSearchParams): boolean {
  return fragment.has("card") || fragment.has("c");
}
let incoming = false;
const writing = new URLSearchParams(location.search).has("write");
let params: YuleParams = parseYuleParams(location.search + location.hash, edition);
if (edition.freshWords && !new URLSearchParams(location.search).has("seed") && !isCard(new URLSearchParams(location.hash.slice(1)))) {
  params = { ...params, seed: randomYuleSeed() };
}
const messageInput = $<HTMLTextAreaElement>("message");
const editGreeting = optional<HTMLButtonElement>("edit-greeting");
const undoMessage = $<HTMLButtonElement>("undo-message");
type NoteDraft = { text: string; opening?: string };
let previousMessage: NoteDraft | undefined;
let linkedOpening = restoredOpening();
const locks = new Set<Lock>();
const undoShuffle = optional<HTMLButtonElement>("undo-shuffle");
const mixStatus = $("mix-status");
const customizeDetails = $<HTMLDetailsElement>("customize-details");
let previousShow: Pick<YuleParams, Lock> | undefined;

function rememberShow(show?: Pick<YuleParams, Lock>): void {
  previousShow = show;
  if (undoShuffle) undoShuffle.hidden = !show;
  mixStatus.replaceChildren();
}

const paint = mountBroadcast((scene) => {
  if (scene !== params.scene) rememberShow();
  params = { ...params, scene };
  sheet = withSheetParams(ensureSheet(), params);
  paint(scene);
  updateMix();
  syncUrl();
}, stage);
const mixFields = {
  scene: "Scene",
  carol: "Carol",
  voice: "Voice",
  hat: "Headpiece",
  seed: "Words",
} as const;
const mixKeys = (Object.keys(mixFields) as Lock[]).filter((key) => key !== "carol" || carolSel);
const lockButtons = (shuffleBtn ? mixKeys : []).map((key) => {
  const button = document.createElement("button");
  button.type = "button";
  button.onclick = () => {
    if (locks.has(key)) locks.delete(key);
    else locks.add(key);
    updateMix();
  };
  $("locks").appendChild(button);
  return button;
});
function mixLabels() {
  return {
    scene: params.scene ?? edition.scenes[0],
    carol: carolSel?.selectedOptions[0].text.replace(/^No\. \d+ · /, "") ?? "",
    voice: voiceSel.selectedOptions[0].text,
    hat: hatSel.selectedOptions[0].text,
    seed: "Words #" + params.seed,
  };
}

function updateMix() {
  if (!shuffleBtn) return;
  const labels = mixLabels();
  lockButtons.forEach((button, i) => {
    const key = mixKeys[i];
    button.setAttribute("aria-pressed", String(locks.has(key)));
    button.setAttribute("aria-label", "Lock " + mixFields[key].toLowerCase() + ", " + labels[key]);
    // Replacing every label can briefly collapse a wrapped row in WebKit.
    if (button.textContent !== labels[key]) button.textContent = labels[key];
  });
  $("lock-count").textContent = locks.size ? `${locks.size} locked` : "";
  const allLocked = locks.size === mixKeys.length;
  $("shuffle-label").textContent = allLocked ? "Edit locks" : "Shuffle";
  shuffleBtn.classList.toggle("edit-locks", allLocked);
}
// A preview and a received card have the same URL. Only the writer's history
// entry remembers the editor layout. Keep names and notes out of this state.
type PreviewContext = {
  offset: number;
  locks: Lock[];
  tuning: boolean;
  prompts: boolean;
};
let preview: PreviewContext | undefined;
function restoreCardMode(fragment: URLSearchParams): void {
  const card = isCard(fragment);
  const saved = history.state?.yulePreview;
  preview = card && Number.isFinite(saved?.offset) && Array.isArray(saved.locks) ? saved : undefined;
  incoming = card && !preview;
  locks.clear();
  if (preview) {
    for (const key of mixKeys) if (preview.locks.includes(key)) locks.add(key);
    customizeDetails.open = preview.tuning;
    if (prompts) prompts.open = preview.prompts;
  }
  spreadJoyBtn.textContent = preview ? "Back to editing" : incoming ? "Make your own" : "Spread the joy";
}

function setEditorOpen(open: boolean): void {
  document.body.classList.toggle("composing", open);
  spreadJoySection.hidden = !open;
  spreadJoyBtn.setAttribute("aria-expanded", String(open));
}
restoreCardMode(new URLSearchParams(location.hash.slice(1)));

// A pasted card can have exactly the same path and query as the open
// draft. In that case the browser only navigates between fragments.
window.addEventListener("hashchange", () => {
  const fragment = new URLSearchParams(location.hash.slice(1));
  if (location.hash && !isCard(fragment) && !fragment.has("message")) return;
  if (state.kind === "singing" || state.kind === "synthesizing") stopPlayback();
  restoreCardMode(fragment);
  rememberShow();
  setEditorOpen(false);
  params = parseYuleParams(location.search + location.hash, edition);
  previousMessage = undefined;
  linkedOpening = restoredOpening();
  messageInput.value = params.message ?? "";
  sheet = buildYuleBroadsheet(params);
  hydrateControls();
  renderBroadsheet(sheet);
  syncChoirStage();
  snowfall?.setEnabled(params.snow);
  clearShareStatus();
  heroStageEl.scrollIntoView({ block: "start", behavior: "instant" });
});

let sheet: YuleBroadsheet | null = null;
let state: PlaybackState = { kind: "ready" };
let plannerApi: YulePlannerApi | null = null;
let plannerPromise: Promise<YulePlannerApi> | null = null;
let choirView: ChoirHandle | null = null;
let snowfall: SnowfallHandle | null = null;
let animRaf = 0;
let actionId = 0;
let activeCountIn: CountInSchedule | null = null;
let preludeActive = false;
let preludeSkipped = false;
let currentChoirKey: string | null = null;

const idleCarolStatus = (): string => formatIdleCarolStatus(sheet?.carol);

function currentDedication() {
  return composeSolemnDedication(params);
}

function currentDedicationBidi(): PreludeBidiTokens {
  return {
    addressee: effectiveCustomRecipient(params) || undefined,
    sender: params.from.trim() || undefined,
  };
}

function renderDedicationBanner(target: string, redraw = false): void {
  if (!redraw && dedicationBannerEl.querySelector("bdi")?.textContent === target) return;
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
    const label = document.createElement("span");
    label.append(
      leftOrn,
      document.createTextNode("For "),
      bdi,
      rightOrn,
    );
    const art = (stage.dedication?.draw ?? drawDedication)(target);
    dedicationBannerEl.replaceChildren(label);
    if (art) dedicationBannerEl.append(art);
  } else {
    dedicationBannerEl.dataset.empty = "1";
    dedicationBannerEl.textContent = "";
  }
}

// Keep the original greeting intact. A long addressee can push it past the
// writing limit, in which case offer the existing shorter, complete wording.
function editableGreeting(body: string): string {
  return body.length > messageInput.maxLength ? suggestMessage(params) : body;
}

function openingOverflow(): number {
  if (!linkedOpening) return 0;
  const bodyLength = messageInput.value.length - linkedOpening.length;
  return Math.max(0, bodyLength + salutation(params).length - messageInput.maxLength);
}

function renderDedicationPreview(): void {
  const dedication = currentDedication();
  const bidi = currentDedicationBidi();
  renderDedicationBanner(dedication.bannerTarget);
  // The TV reveals the greeting in time with the voice. Keep a static
  // transcript for readers who can't follow the timed words.
  renderTextWithBdi($("personal-note"), dedication.body, bidi.addressee);
  const preset = !!params.preset && !!readyMade;
  if (readyMade) {
    $("write-note").setAttribute("aria-pressed", String(!preset));
    readyMade.setAttribute("aria-pressed", String(preset));
  }
  $("own-note").hidden = $("message-help").hidden = preset;
  if (prompts && preset !== prompts.classList.contains("preset")) {
    prompts.classList.toggle("preset", preset);
    prompts.open = preset;
  }
  if (editGreeting) $("dedication-preview").hidden = editGreeting.hidden = !preset;
  undoMessage.hidden = preset || previousMessage === undefined;
  const excess = preset ? 0 : openingOverflow();
  const warning = excess > 0
    ? `Shorten your note by ${excess} character${excess === 1 ? "" : "s"} to update the name.`
    : "";
  messageInput.setCustomValidity(warning);
  $("message-hint").textContent = warning || (params.message
    ? "Anyone with the link can read this."
    : stage.notes ? "Leave blank and the choir will say something kind." : "Leave blank for a ready-made greeting.");
  if (preset && editGreeting) {
    const shorter = editableGreeting(dedication.body) !== dedication.body;
    const replace = !!sanitizeMessage(messageInput.value);
    editGreeting.textContent = shorter
      ? (replace ? "Replace my note with a shorter version" : "Edit a shorter version")
      : (replace ? "Replace my note with this greeting" : "Edit this greeting");
  }
  renderTextWithBdi($("signed"), dedication.signature, bidi.sender);
  $("remaining").textContent = (messageInput.maxLength - messageInput.value.length) + " left";
  if (!prompts) return;
  renderTextWithBdi($("suggestion"), suggestMessage(params), bidi.addressee);
  $("use-suggestion").textContent = params.message
    ? "Replace my note with this wording"
    : "Use this wording";

  renderTextWithBdi($("dedication-preview-body"), dedication.body, bidi.addressee);
  renderTextWithBdi($("dedication-preview-sig"), dedication.signature, bidi.sender);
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
      hat: resolvePartHeadpiece(current.hat, part, edition.trioHats),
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

// A clipboard prompt or PNG render can outlive the draft that started it.
let shareRevision = 0;
function setShareStatus(message: string, isError = false): void {
  manualCopy.replaceChildren();
  shareFeedback.textContent = message;
  $("share-status").classList.toggle("error", isError);
}

function clearShareStatus(): void {
  shareRevision++;
  setShareStatus("");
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
    nowSec: choirAudio.ctx?.currentTime ?? 0,
    countInStartAt: activeCountIn?.countInStartAt ?? null,
  });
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

/** How long the fireworks last when midnight strikes and nobody is singing. */
const CELEBRATION_SEC = 45;
const aurora = mountSky($<HTMLCanvasElement>("aurora"), stage.sky ?? paintAurora);
let greeting: {startAt: number; track: ReturnType<typeof greetingTrack>} | undefined;

function tickGreeting(): void {
  const now = choirAudio.ctx?.currentTime ?? 0;
  if (!greeting || now < greeting.startAt) return;
  const {startAt, track} = greeting;
  karaoke.updateSinging(now - startAt, track);
}

function resetStagePlaybackState(): void {
  greeting = undefined;
  aurora.clear();
  activeCountIn = null;
  currentChoirKey = null;
  preludeActive = false;
  preludeSkipped = false;
  choirAudio.stopNarration();
  midiBacking.stop();
}

function stopAnimLoop(): void {
  if (animRaf) {
    cancelAnimationFrame(animRaf);
    animRaf = 0;
  }
}

function tickAnim(): void {
  if (state.kind !== "singing" && state.kind !== "synthesizing") {
    animRaf = 0;
    return;
  }

  if (state.kind === "synthesizing") {
    setSkipPreludeVisible(shouldShowSkipPrelude());
    setTransportTime("");
    if (state.mode === "carol" && preludeActive && !preludeSkipped) tickGreeting();
    animRaf = requestAnimationFrame(tickAnim);
    return;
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
      const now = choirAudio.ctx?.currentTime ?? 0;
      if (activeCountIn && now < activeCountIn.countInStartAt) {
        if (!preludeSkipped) tickGreeting();
      } else if (activeCountIn) {
        const rawBeat = Math.floor((now - activeCountIn.countInStartAt) / activeCountIn.beatSec);
        const { countInBeats } = activeCountIn;
        const beatIndex = Math.max(0, Math.min(countInBeats - 1, rawBeat));
        const countBeatPhase = (signedElapsed * sheet.bpm) / 60;
        moveDisc(karaokeBall, () => {
          setSkipPreludeVisible(false);
          karaoke.updateCountIn(beatIndex, countInBeats, countBeatPhase);
          setStatus("");
        });
      }
    } else {
      moveDisc(karaokeBall, () => {
        setSkipPreludeVisible(false);
        karaoke.updateSinging(signedElapsed);
      });
      aurora.draw(signedElapsed, sheet.bpm);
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
  heroStageEl.classList.toggle("playing", isActive);
  playToggleBtn.toggleAttribute("data-playing", isActive);
  playLabel.textContent = isActive ? "Stop" : PLAY;
  playToggleBtn.title = playLabel.textContent;
  playToggleBtn.disabled = false;
  setSkipPreludeVisible(shouldShowSkipPrelude());
}

function transition(next: PlaybackState, statusMessage?: string): void {
  if (next.kind === "singing") {
    // The spoken dedication can still be playing until the count-in starts.
    updatePlaybackControls(next, statusMessage);
    return;
  }
  const preparing = next.kind === "synthesizing";
  moveDisc(preparing ? preludeCue : playToggleBtn, () => {
    if (preparing && next.mode === "carol") {
      karaoke.cueGreeting(greetingLines(currentDedication()));
    } else {
      karaoke.reset();
    }
    updatePlaybackControls(next, statusMessage);
  });
}

function updatePlaybackControls(next: PlaybackState, statusMessage?: string): void {
  state = next;
  if (next.kind === "singing" || next.kind === "synthesizing") {
    startAnimLoop();
  } else {
    stopAnimLoop();
    setTransportTime("");
  }
  syncControlsFromState();
  if (next.kind === "error") {
    setStatus(next.message, true);
  } else if (statusMessage !== undefined) {
    setStatus(statusMessage, false);
  }
}

// Only the writer's history entry knows that the opening came from a template.
// Its length lets us recover even a name containing commas without storing text.
function restoredOpening(): string | undefined {
  const length = history.state?.yuleOpeningLength;
  if (!Number.isInteger(length) || length <= 0 || !params.message || length > params.message.length) return;
  return params.message.slice(0, length);
}

function syncUrl(): void {
  // Closing a draft must not turn it into an incoming card on refresh.
  const serialized = serializeYuleParams(params, incoming || !!preview, edition);
  const path = document.body.classList.contains("composing")
    ? serialized.replace(/^\?/, "?write=1&")
    : serialized;
  const length = params.preset ? undefined : linkedOpening?.length;
  if (window.location.search + window.location.hash !== path || history.state?.yuleOpeningLength !== length) {
    const entry = preview || length ? { yulePreview: preview, yuleOpeningLength: length } : null;
    history.replaceState(entry, "", location.pathname + path);
    clearShareStatus();
  }
}
function shareUrl(): string {
  return new URL(location.pathname + serializeYuleParams(params, true, edition), window.location.href).href;
}

function renderBroadsheet(current: YuleBroadsheet): void {
  renderDedicationPreview();
  karaoke.setLines(current.lines, current.notes);
  seedVerse?.replaceChildren(current.lines.slice(0, 2).map(formatLineText).join("\n"));
}

function hydrateControls(): void {
  paint(params.scene ?? edition.scenes[0]);
  if (!params.preset && sanitizeMessage(messageInput.value) !== (params.message ?? ""))
    messageInput.value = params.message ?? "";

  if (carolSel) carolSel.value = params.carol;
  voiceSel.value = params.voice;
  hatSel.value = params.hat;
  backingChk.checked = params.backing;
  if (morphChk) morphChk.checked = params.morph;
  snowChk.checked = params.snow;
  if (audienceSel) audienceSel.value = params.audience;
  recipientInput.value = params.audience === "custom" ? params.to : "";
  if (yearToneSel) yearToneSel.value = params.year;
  if (wishToneSel) wishToneSel.value = params.wish;
  syncAudience?.();
  for (const sync of syncPickers) sync();
  senderInput.value = params.from;
  seedInput.value = String(params.seed);
  midiBacking.setEnabled(params.backing);
  updateMix();
}

function syncChoirStage(): void {
  const slots = buildChoirSlots(params);
  choirView?.setSlots(slots, choirAudio.sampleRate);
}

function updateParams(patch: Partial<YuleParams>, opts?: { stopIfSinging?: boolean }): void {
  if (mixKeys.some((key) => key in patch && patch[key] !== params[key])) rememberShow();
  params = { ...params, ...patch, choir: "trio" };
  sheet = buildYuleBroadsheet(params);
  renderBroadsheet(sheet);
  hydrateControls();
  syncUrl();

  if (opts?.stopIfSinging) {
    if (state.kind === "singing" || state.kind === "synthesizing") {
      stopPlayback();
    } else if (state.kind === "ready") {
      setStatus(idleCarolStatus());
    }
  }
}

function ensurePlanner(): Promise<YulePlannerApi> {
  if (plannerApi) return Promise.resolve(plannerApi);
  if (!plannerPromise) {
    plannerPromise = (async () => {
      await initChoirEngine();
      const [
        { planSong, planPhrases, plannedCounts, tokenizeIpa, EnglishG2P },
        { ipaToPhrases },
        { mountYuleChoir },
        figures,
      ] = await Promise.all([
        import("../vocal/chimera/wasm/engine.ts"),
        import("../vocal/chimera/ui/speech.ts"),
        import("./headView.ts"),
        stage.figures?.(),
      ]);

      const g2p = new EnglishG2P();
      plannerApi = {
        planSong,
        planPhrases,
        plannedCounts,
        tokenizeIpa,
        textToPhrases: (text: string) => g2p.toPhrases(text),
        ipaToPhrases,
      };
      if (!choirView) {
        choirView = mountYuleChoir(headEl, choirAudio, buildChoirSlots(params), {
          getChoreography: getChoreographySnapshot,
          soloPreview: () => !figures && !heroStageEl.classList.contains("playing"),
          figures,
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
    throw new Error(`Browser audio is locked. Select ${PLAY} again to enable sound.`);
  }
  choirAudio.setVolume(1);
  syncChoirStage();
}

function carolCacheKey(current: YuleBroadsheet): string {
  const p = current.params;
  return `carol:${p.seed}:${p.carol}:trio:${p.voice}:${p.morph ? 1 : 0}`;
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
      bars: currentSheet.bars,
      countInStartAt,
      countInChord: currentSheet.carol.backing.vampChords[0],
    },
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

async function singCarol(): Promise<void> {
  const token = ++actionId;
  const current = ensureSheet();
  activeCountIn = null;
  currentChoirKey = null;
  greeting = undefined;
  aurora.clear();
  preludeActive = true;
  preludeSkipped = false;
  setTransportTime("");

  try {
    transition({ kind: "synthesizing", mode: "carol" }, "Preparing choir…");
    await ensureAudio();
    if (!isCurrentAction(token, actionId)) return;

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

    const track = narrationPlan
      ? greetingTrack(current.params, narrationPhrases, narrationPlan, planner.plannedCounts)
      : null;
    const narrationKey = dedicationSpeechCacheKey(params, current.voice.id);
    const choirKey = carolCacheKey(current);
    currentChoirKey = choirKey;

    const narrationPromise = narrationPlan && !preludeSkipped
      ? choirAudio
        .renderAndPlayNarration(narrationKey, {
          plan: narrationPlan,
          body: narrationBody,
          source: narrationSource,
          gain: 1.0,
          pan: 0,
        })
        .then(result => {
          if (track?.notes.length && result.durationSec > 0 && !preludeSkipped && isCurrentAction(token, actionId)) {
            greeting = {startAt: result.startAt, track};
          }
          return result;
        })
        .catch(() => ({ durationSec: 0, startAt: 0, endAt: 0 }))
      : Promise.resolve({ durationSec: 0, startAt: 0, endAt: 0 });

    const choirPrepPromise = choirAudio.prepareChoir(choirKey, schedules, (fraction) => {
      if (isCurrentAction(token, actionId) && state.kind === "synthesizing") {
        setProgressStatus(fraction >= 1 ? "" : `Preparing choir… ${Math.round(fraction * 100)}%`);
      }
    });

    const [narrationResult, prepResult] = await Promise.all([narrationPromise, choirPrepPromise]);

    const outcome = resolveRenderOutcome(token, actionId, state.kind, prepResult.durationSec);
    if (outcome.action === "ignore") return;
    if (outcome.action === "recover-ready") {
      resetStagePlaybackState();
      transition({ kind: "ready" }, outcome.status.replace("Play carol", PLAY));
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
      transition({ kind: "ready" }, `Ready to sing. Select ${PLAY} to try again.`);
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

function stopPlayback(statusMessage = idleCarolStatus()): void {
  actionId += 1;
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
  if (incoming) {
    // A new draft must never inherit another person's private message.
    location.assign(
      location.pathname +
        serializeYuleParams({ ...params, audience: "custom", from: "", to: "", message: undefined, preset: undefined }, false, edition) +
        "&write=1"
    );
    return;
  }
  if (state.kind === "singing" || state.kind === "synthesizing") stopPlayback();
  spreadJoyBtn.textContent = "Spread the joy";
  const offset = preview?.offset;
  preview = undefined;
  setEditorOpen(true);
  syncUrl();
  if (offset !== undefined) {
    // The hero can change height while previewing. Restore relative to the editor.
    window.scrollBy({
      top: spreadJoySection.getBoundingClientRect().top - offset,
      behavior: "instant",
    });
    if (!previewCardBtn) return;
    previewCardBtn.focus({ preventScroll: true });
    const button = previewCardBtn.getBoundingClientRect();
    if (button.top < 0 || button.bottom > window.innerHeight) {
      previewCardBtn.scrollIntoView({ block: "nearest", behavior: "instant" });
    }
  } else {
    scrollToSection(spreadJoySection);
    spreadJoyHeadingEl.focus({ preventScroll: true });
  }
});

function closeEditor(): void {
  setEditorOpen(false);
  syncUrl();
  // Without a preview button, closing the editor is how the writer looks at the card.
  if (!previewCardBtn) spreadJoyBtn.textContent = "Keep editing";
  heroStageEl.scrollIntoView({ block: "start", behavior: "instant" });
  spreadJoyBtn.focus({ preventScroll: true });
}
$("close-editor").addEventListener("click", closeEditor);
document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape" || event.defaultPrevented || event.isComposing || event.repeat) return;
  if (!preview && spreadJoySection.hidden) return;
  event.preventDefault();
  if (preview) spreadJoyBtn.click();
  else closeEditor();
});

previewCardBtn?.addEventListener("click", () => {
  if (!messageInput.reportValidity()) return;
  commitPendingSeed({ stopIfSinging: false });
  if (state.kind === "singing" || state.kind === "synthesizing") stopPlayback();
  preview = {
    offset: spreadJoySection.getBoundingClientRect().top,
    locks: [...locks],
    tuning: customizeDetails.open,
    prompts: !!prompts?.open,
  };
  setEditorOpen(false);
  syncUrl();
  spreadJoyBtn.textContent = "Back to editing";
  scrollToSection(heroStageEl);
  playToggleBtn.focus({ preventScroll: true });
});

playToggleBtn.addEventListener("click", () => {
  if (state.kind === "singing" || state.kind === "synthesizing") {
    stopPlayback();
    return;
  }
  choirAudio.prime();
  void singCarol();
  scrollToSection(heroStageEl);
});

skipPreludeBtn?.addEventListener("click", () => {
  preludeSkipped = true;
  moveDisc(karaokeBall, () => {
    setSkipPreludeVisible(false);
    karaoke.reset();
  });
  choirAudio.stopNarration();
  const ctx = choirAudio.ctx;
  const currentSheet = sheet;
  if (state.kind === "synthesizing" && state.mode === "carol") {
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

function showShuffleResult(before: YuleParams): void {
  const labels = mixLabels();
  const result: string[] = [];
  if (before.carol !== params.carol || before.voice !== params.voice) {
    if (labels.carol) result.push(labels.carol);
    result.push(labels.voice);
  } else {
    if (before.hat !== params.hat) result.push(labels.hat);
    if (before.seed !== params.seed) result.push(labels.seed);
  }
  // The selected illustration already identifies the scene to sighted visitors.
  const scene = document.createElement("span");
  scene.className = "sr-only";
  scene.textContent = labels.scene + (result.length ? " · " : "");
  mixStatus.replaceChildren(scene, result.join(" · "));

  const summary = customizeDetails.querySelector("summary")!;
  const footer = spreadJoySection.querySelector(".editor-footer")!;
  if (summary.getBoundingClientRect().bottom > Math.min(innerHeight, footer.getBoundingClientRect().top)) {
    summary.scrollIntoView({ block: "nearest", behavior: "instant" });
  }
}

function applyShow(next: YuleParams): void {
  const wasPlaying = state.kind === "singing" || state.kind === "synthesizing";
  const before = params;
  clearSeedStatus();
  params = next;
  sheet = buildYuleBroadsheet(params);
  renderBroadsheet(sheet);
  hydrateControls();
  syncUrl();
  syncChoirStage();
  showShuffleResult(before);

  if (wasPlaying) {
    choirAudio.prime();
    void singCarol();
  } else {
    setStatus(idleCarolStatus());
  }
}

shuffleBtn?.addEventListener("click", () => {
  if (locks.size === mixKeys.length) {
    customizeDetails.open = true;
    lockButtons[0].focus({ preventScroll: true });
    lockButtons[0].scrollIntoView({ block: "center", behavior: "instant" });
    return;
  }
  const { scene, carol, voice, hat, seed } = params;
  rememberShow({ scene, carol, voice, hat, seed });
  applyShow(shuffleAllYuleParams(params, undefined, locks, edition));
});

undoShuffle?.addEventListener("click", () => {
  if (!previousShow) return;
  const restored = { ...params, ...previousShow };
  rememberShow();
  applyShow(restored);
  shuffleBtn?.focus({ preventScroll: true });
});

carolSel?.addEventListener("change", () => {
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

morphChk?.addEventListener("change", () => {
  updateParams({ morph: morphChk.checked }, { stopIfSinging: true });
});

snowChk.addEventListener("change", () => {
  params = { ...params, snow: snowChk.checked };
  snowfall?.setEnabled(params.snow);
  syncUrl();
});

audienceSel?.addEventListener("change", () => {
  params = { ...params, audience: audienceSel.value as AudienceId };
  recipientInput.value = params.audience === "custom" ? params.to : "";
  updateGreeting(!!params.preset);
});

recipientInput.addEventListener("input", () => {
  const nextTo = sanitizeRecipient(recipientInput.value);
  const nextAudience: AudienceId = nextTo.length > 0 ? "custom" : params.audience;
  if (nextTo === params.to && nextAudience === params.audience) return;
  params = { ...params, to: nextTo, audience: nextAudience };
  if (audienceSel) audienceSel.value = nextAudience;
  syncAudience?.();
  updateGreeting(!!params.preset);
});

yearToneSel?.addEventListener("change", () => {
  params = { ...params, year: yearToneSel.value as YearToneId };
  sheet = withSheetParams(ensureSheet(), params);
  renderDedicationPreview();
  syncUrl();
});

wishToneSel?.addEventListener("change", () => {
  params = { ...params, wish: wishToneSel.value as WishId };
  sheet = withSheetParams(ensureSheet(), params);
  renderDedicationPreview();
  syncUrl();
});

function syncOpening(): void {
  if (!linkedOpening) return;
  if (!messageInput.value.startsWith(linkedOpening)) {
    linkedOpening = undefined;
    return;
  }
  const next = salutation(params);
  if (next === linkedOpening) return;
  // Leave the whole note editable while the writer makes room for a longer name.
  if (openingOverflow() > 0) return;
  messageInput.setRangeText(next, 0, linkedOpening.length, "preserve");
  linkedOpening = next;
}

function updateGreeting(preset: boolean): void {
  if (!preset) syncOpening();
  // The inactive draft and one-step undo stay in this tab, out of shared links.
  params = { ...params, preset, message: preset ? undefined : sanitizeMessage(messageInput.value) };
  sheet = withSheetParams(ensureSheet(), params);
  renderDedicationPreview();
  syncUrl();
}
if (readyMade) {
  $("write-note").onclick = () => updateGreeting(false);
  readyMade.onclick = () => updateGreeting(true);
}

messageInput.addEventListener("input", () => {
  previousMessage = undefined;
  updateGreeting(false);
});

function replaceMessage(note: NoteDraft, remember = true): void {
  previousMessage = remember && note.text !== messageInput.value
    ? { text: messageInput.value, opening: linkedOpening }
    : undefined;
  undoMessage.textContent = previousMessage?.text ? "Restore my note" : "Undo";
  messageInput.value = note.text;
  linkedOpening = note.opening;
  updateGreeting(false);
  messageInput.focus({ preventScroll: true });
  messageInput.setSelectionRange(0, 0);
  messageInput.scrollTop = 0;
  if (!undoMessage.hidden) undoMessage.scrollIntoView({ block: "nearest", behavior: "instant" });
  messageInput.scrollIntoView({ block: "nearest", behavior: "instant" });
}

if (editGreeting) editGreeting.onclick = () => replaceMessage({ text: editableGreeting(currentDedication().body), opening: salutation(params) });
if (prompts) $("use-suggestion").onclick = () => replaceMessage({ text: suggestMessage(params), opening: salutation(params) });

// One button, a different note each time.
const suggestBtn = optional<HTMLButtonElement>("suggest-note");
let nextNote = Math.floor(Math.random() * (stage.notes?.length ?? 1));
suggestBtn?.addEventListener("click", () => {
  const notes = stage.notes ?? [];
  const opening = salutation(params);
  replaceMessage({ text: `${opening} ${notes[nextNote++ % notes.length]}`, opening });
  suggestBtn.textContent = "Suggest another";
  suggestBtn.focus({ preventScroll: true });
});
undoMessage.onclick = () => {
  if (previousMessage !== undefined) replaceMessage(previousMessage, false);
};

senderInput.addEventListener("input", () => {
  const nextFrom = sanitizeSender(senderInput.value);
  if (nextFrom === params.from) return;
  params = { ...params, from: nextFrom };
  sheet = withSheetParams(ensureSheet(), params);
  renderDedicationPreview();
  syncUrl();
});

function applySeed(): void {
  commitPendingSeed({ stopIfSinging: true });
  // A blur may already have restored the active value. Keep that warning until the next edit.
  if (applySeedBtn && !seedStatusEl.classList.contains("error")) {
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

applySeedBtn?.addEventListener("click", applySeed);
optional("new-seed")?.addEventListener("click", () => {
  clearSeedStatus();
  updateParams({ seed: randomYuleSeed() }, { stopIfSinging: true });
});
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

async function copyCard(kind: "link" | "lyrics"): Promise<void> {
  if (!messageInput.reportValidity()) return;
  commitPendingSeed({ stopIfSinging: false });
  const revision = ++shareRevision;
  const focus = document.activeElement;
  const link = kind === "link";
  const url = shareUrl();
  const text = link ? url : formatShareText(ensureSheet(), url);
  try {
    await navigator.clipboard.writeText(text);
    if (revision !== shareRevision) return;
    setShareStatus(link ? "Card link copied. Anyone with the link can read your message." : "Lyrics copied.");
  } catch {
    if (revision !== shareRevision) return;
    const stillHere = document.activeElement === focus;
    setShareStatus(link ? "Copy the link below." : "Copy the lyrics below.");
    const field = link ? document.createElement("input") : document.createElement("textarea");
    field.readOnly = true;
    field.value = text;
    field.setAttribute("aria-label", link ? "Card link" : edition.song === "carol" ? "Carol lyrics" : "Song lyrics");
    field.setAttribute("aria-describedby", shareFeedback.id);
    const done = document.createElement("button");
    done.type = "button";
    done.className = "ghost";
    done.textContent = "Done";
    done.onclick = () => {
      clearShareStatus();
      (link ? copyLinkBtn : copyTextBtn).focus();
    };
    manualCopy.append(field, done);
    if (stillHere) {
      field.focus({ preventScroll: true });
      field.select();
      const rect = field.getBoundingClientRect();
      if (rect.bottom > window.innerHeight || rect.top < 0) {
        field.scrollIntoView({ block: "nearest", behavior: "instant" });
      }
    }
  }
}

manualCopy.addEventListener("keydown", event => {
  if (event.key !== "Escape" || event.defaultPrevented) return;
  event.preventDefault();
  manualCopy.querySelector("button")?.click();
});
copyLinkBtn.addEventListener("click", () => copyCard("link"));
copyTextBtn.addEventListener("click", () => copyCard("lyrics"));

downloadCardBtn.addEventListener("click", async () => {
  if (downloadCardBtn.ariaDisabled === "true" || !messageInput.reportValidity()) return;
  commitPendingSeed({ stopIfSinging: false });
  const revision = ++shareRevision;
  downloadCardBtn.ariaDisabled = "true";
  try {
    if (!choirView) {
      setShareStatus("Loading 3D choir for PNG card…");
      await ensurePlanner().catch(() => null);
      if (revision !== shareRevision) return;
    }
    const current = ensureSheet();
    setShareStatus("Rendering 1200×630 PNG card…");
    const snapshot =
      choirView?.captureSnapshot?.(CARD_STAGE_WIDTH * 2, CARD_STAGE_HEIGHT * 2) ??
      choirView?.getCanvas() ??
      null;
    const outcome = await downloadYuleCard(current, snapshot);
    if (revision !== shareRevision) return;
    if (outcome === "shared") {
      setShareStatus("Opened share sheet for PNG card.");
    } else if (outcome === "canceled") {
      setShareStatus("Share canceled.");
    } else {
      setShareStatus(`Saved ${cardFilename(current)}.`);
    }
  } catch (err) {
    if (revision !== shareRevision) return;
    setShareStatus(err instanceof Error ? err.message : String(err), true);
  } finally {
    downloadCardBtn.ariaDisabled = null;
  }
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
snowfall = mountSnowfall(snowCanvas, cinemaWorldEl, stage.falling);
snowfall.setEnabled(params.snow);
hydrateControls();
renderDedicationPreview();
syncUrl();
setStatus("");
setTransportTime("");
setSkipPreludeVisible(false);
syncControlsFromState();
if (writing && !incoming) spreadJoyBtn.click();
stage.midnight?.(() => {
  // A choir that is already singing has the sky.
  const start = performance.now();
  const celebrate = (now: number) => {
    if (state.kind !== "ready") return;
    const seconds = Math.max(0, now - start) / 1000;
    if (seconds > CELEBRATION_SEC) return aurora.clear();
    aurora.draw(seconds, 100);
    requestAnimationFrame(celebrate);
  };
  requestAnimationFrame(celebrate);
});
// The name is measured in its own typeface, so draw it again once that arrives.
void stage.dedication?.ready().then(() => renderDedicationBanner(currentDedication().bannerTarget, true)).catch(() => {});

// Warm the visual stage without requesting audio or capturing page gestures.
window.setTimeout(() => {
  ensureSheet();
  if (state.kind === "ready") {
    setStatus(idleCarolStatus());
  }
  void ensurePlanner().then(() => choirAudio.warmWorkers()).catch(() => {
    if (state.kind === "ready") {
      setStatus("Unable to load the 3D choir engine. Reload the page to try again.", true);
    }
  });
}, 0);
