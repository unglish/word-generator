/**
 * Unglish × Chimera vocal demo: generate a nonce word, speak its IPA via Chimera.
 * Chimera sources under ./chimera are vendored from jamesondh/chimera-vocal-synth (MIT).
 *
 * Boot order matches Chimera: await initChimera() before importing any module that
 * calls into the engine at load time (speech → engine catalog). Then comes the word generator,
 * because the page already has ready-made words to speak (scripts/inject-ready-words.js), and then
 * the 3D head, which is only decoration. Speak neither waits for these two nor needs them.
 */
import { makeWord } from "./words.js";
import { initChimera } from "./chimera/wasm/chimera.ts";
import workletUrl from "./chimera/worklet/processor.ts?worker&url";
import { engine, type AudioEngine } from "./chimera/audio/AudioEngine.ts";
import type { BodyMix } from "./chimera/wasm/types.ts";
import { isLikelyIosSafari, unlockIosPlaybackSession } from "./iosAudio.ts";
import type { HeadHandle } from "./chimera/ui/headView.ts";
import { untilConnected } from "../untilConnected.js";

type Word = ReturnType<typeof makeWord>;

// From the script in vocal.html, which shows the first word before this code arrives.
declare const firstWord: Word | undefined;
declare function nextReadyWord(affixes: boolean): Word | undefined;
declare function fillWord(word: Word): void;

/**
 * Voice presets: BodyMix weights (male = both axes 0) plus default f0 (Hz).
 * Retune f0 here, or blend BodyMix continuously (e.g. female: 0.5) for in-between bodies.
 * Chimera's engine also exposes `defaultF0` blending in ui/body.ts.
 */
const BODIES: Record<string, { body: BodyMix; f0: number }> = {
  male: { body: { female: 0, child: 0 }, f0: 110 },
  female: { body: { female: 1, child: 0 }, f0: 205 },
  child: { body: { female: 0, child: 1 }, f0: 260 },
};

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

const wordEl = $<HTMLDivElement>("word");
const statusEl = $<HTMLDivElement>("status");
const levelEl = $<HTMLElement>("level");
const generateBtn = $<HTMLButtonElement>("generate");
const speakBtn = $<HTMLButtonElement>("speak");
const stopBtn = $<HTMLButtonElement>("stop");
const bothBtn = $<HTMLButtonElement>("both");
const bodySel = $<HTMLSelectElement>("body");
const rateSel = $<HTMLSelectElement>("rate");
const morphChk = $<HTMLInputElement>("morph");

let current = firstWord;
let generator: typeof import("../../dist/index.js") | null = null;
let ready = false;
let speaking = false;
let head: HeadHandle | null = null;

/** Set while a press on "Generate + speak" waits for the voice. */
let waiting: ReturnType<typeof setTimeout> | undefined;
/** After this long, nobody expects the word any more. */
const MAX_WAIT_MS = 60_000;
/** Grows with every word to speak and with Stop, which can come before the sound of a word has started. */
let turn = 0;
let voiceFailed = false;

type EngineApi = Pick<typeof import("./chimera/ui/speech.ts"), "speakText" | "stopSpeaking"> & {
  engine: AudioEngine;
};

let api: EngineApi | null = null;

function setStatus(msg: string, error = false): void {
  statusEl.textContent = msg;
  statusEl.classList.toggle("error", error);
}

/** What did not load. Only a reload can fix that, so the status line keeps coming back to it. */
const failures: string[] = [];

/** What the status line says while no word is being spoken. */
function setIdleStatus(readyMsg = "Ready."): void {
  if (failures.length) setStatus(failures.join(" "), true);
  else if (ready) setStatus(readyMsg);
  else setStatus(waiting ? "Voice still loading… It will speak your word as soon as it is ready." : "Voice still loading…");
}

function flashWord(): void {
  wordEl.classList.remove("flash");
  void wordEl.offsetWidth;
  wordEl.classList.add("flash");
  window.setTimeout(() => wordEl.classList.remove("flash"), 260);
}

function showWord(word: Word): void {
  current = word;
  fillWord(word);
  speakBtn.disabled = !ready || !current.ipa;
  flashWord();
}

function generate(): void {
  const morphology = morphChk.checked;
  const word = generator ? makeWord(generator, { morphology }) : nextReadyWord(morphology);
  if (!word) return; // no ready-made words in this page, and the generator is not here yet
  showWord(word);
  setIdleStatus();
}

async function ensureAudio(): Promise<void> {
  if (!api) throw new Error("voice not ready");
  // Sync unlock must run in the click turn before any await (WebKit mute-after-await /
  // iOS Ring/Silent ambient session).
  unlockIosPlaybackSession();
  api.engine.prime();
  await api.engine.start();
  unlockIosPlaybackSession();
  if (api.engine.ctx?.state !== "running") {
    await api.engine.ctx?.resume();
  }
  if (api.engine.ctx?.state !== "running") {
    throw new Error(`AudioContext is ${api.engine.ctx?.state ?? "missing"} — tap Speak again to unlock sound`);
  }
  const pick = BODIES[bodySel.value] ?? BODIES.female;
  api.engine.setBody(pick.body);
  api.engine.setSource({ f0: pick.f0 });
  api.engine.setVolume(1);
  head?.setBody(pick.body, api.engine.sampleRate);
}

async function speak(): Promise<void> {
  if (!current?.ipa || !ready || !api) return;
  const mine = ++turn;
  speaking = true;
  speakBtn.disabled = true;
  stopBtn.disabled = false;
  const spoken = current.written;
  setStatus(`Speaking “${spoken}”…`);
  try {
    await ensureAudio();
    if (mine !== turn) return;
    const pick = BODIES[bodySel.value] ?? BODIES.female;
    const rate = Number(rateSel.value) || 1;
    const plan = api.speakText(current.narrow, { body: pick.body, rate, f0: pick.f0 });
    // speakText returns when the gesture plan is queued, not when audio ends.
    const endSec = plan?.plan.end ?? 0;
    window.setTimeout(() => {
      if (!speaking && statusEl.textContent?.startsWith(`Speaking “${spoken}”`)) {
        setIdleStatus();
      }
    }, Math.max(400, endSec * 1000 + 150));
  } catch (err) {
    if (mine === turn) setStatus(err instanceof Error ? err.message : String(err), true);
  } finally {
    if (mine === turn) {
      speaking = false;
      speakBtn.disabled = !current?.ipa;
    }
  }
}

function stopWaiting(): void {
  clearTimeout(waiting);
  waiting = undefined;
}

/** Speak the word on the page as soon as the voice is there. */
function speakWhenReady(): void {
  engine.prime(); // Safari only lets a press open the sound
  stopWaiting();
  waiting = setTimeout(() => {
    stopWaiting();
    setIdleStatus();
  }, MAX_WAIT_MS);
  stopBtn.disabled = false;
  setIdleStatus();
}

function stop(): void {
  turn++;
  speaking = false;
  speakBtn.disabled = !current?.ipa || !ready;
  stopWaiting();
  api?.stopSpeaking();
  setIdleStatus("Stopped.");
}

/** Keep destination unlocked on any early gesture (Generate, Voice change, etc.). */
function primeAudioFromGesture(): void {
  unlockIosPlaybackSession();
  api?.engine.prime();
}

generateBtn.addEventListener("click", () => {
  primeAudioFromGesture();
  generate();
  // Warm the worklet on Generate so Speak's gesture is not spent on addModule.
  if (ready && api && !api.engine.graphReady) void api.engine.start().catch(() => {});
});
speakBtn.addEventListener("click", () => {
  primeAudioFromGesture();
  void speak();
});
stopBtn.addEventListener("click", () => stop());
bothBtn.addEventListener("click", () => {
  primeAudioFromGesture();
  generate();
  if (ready) void speak();
  else if (!voiceFailed) speakWhenReady();
});
bodySel.addEventListener("change", () => {
  primeAudioFromGesture();
  const pick = BODIES[bodySel.value] ?? BODIES.female;
  if (api) {
    head?.setBody(pick.body, api.engine.sampleRate);
    if (api.engine.running) {
      api.engine.setBody(pick.body);
      api.engine.setSource({ f0: pick.f0 });
    }
  }
});
document.addEventListener("pointerdown", primeAudioFromGesture, { capture: true });
document.addEventListener("touchstart", primeAudioFromGesture, { capture: true, passive: true });
document.addEventListener("keydown", primeAudioFromGesture, { capture: true });

/** Tells repairPage.js that a part did not load, so that it opens the page again once that can help. */
function askForRepair(): void {
  document.querySelector("script[type=module]")?.dispatchEvent(new Event("error"));
}

/** Load the word generator. Until it is here, and if it fails, Generate shows ready-made words. */
async function loadGenerator(): Promise<void> {
  try {
    generator = await import("../../dist/index.js");
    if (!current) generate();
  } catch (err) {
    console.warn("Word generator:", err);
    // First, because the voice's message has no full stop.
    failures.unshift("New words did not load. Check your connection, then reload the page.");
    setIdleStatus();
    askForRepair();
  }
}

/** Load and mount the 3D head. A failure is shown in the head's own box and leaves the voice alone. */
async function showHead(engine: AudioEngine): Promise<void> {
  const headEl = $<HTMLDivElement>("head");
  try {
    const { mountHead } = await import("./chimera/ui/headView.ts");
    const pick = BODIES[bodySel.value] ?? BODIES.female;
    head = mountHead(headEl, engine, pick.body);
  } catch (err) {
    console.warn("3D head:", err);
    headEl.textContent = "The 3D head did not load. The voice still works.";
    headEl.classList.add("head-failed");
  }
}

/** Load the voice and enable Speak. Gives its engine, or nothing if it did not load. */
async function loadVoice(): Promise<AudioEngine | undefined> {
  try {
    await untilConnected(() => initChimera());
    // The first click needs this small file. Cache it now, or it queues behind the head's download.
    void fetch(workletUrl).then((res) => res.arrayBuffer()).catch(() => {});
    const speech = await import("./chimera/ui/speech.ts");
    api = { engine, speakText: speech.speakText, stopSpeaking: speech.stopSpeaking };
    // Meter from the destination-bound analyser (speaker path), not lung telemetry alone —
    // telemetry can move while WebKit has the destination muted.
    let timeBuf = new Uint8Array(0);
    const tickMeter = () => {
      const a = engine.analyser;
      if (a) {
        if (timeBuf.length !== a.fftSize) timeBuf = new Uint8Array(a.fftSize);
        a.getByteTimeDomainData(timeBuf);
        let peak = 0;
        for (let i = 0; i < timeBuf.length; i++) peak = Math.max(peak, Math.abs(timeBuf[i] - 128));
        levelEl.style.width = `${Math.min(100, Math.round((peak / 128) * 160))}%`;
      }
      requestAnimationFrame(tickMeter);
    };
    requestAnimationFrame(tickMeter);
    ready = true;
    speakBtn.disabled = !current?.ipa;
    setIdleStatus(
      isLikelyIosSafari()
        ? "Voice ready — tap Generate or Speak (unlocks audio; ignores Ring/Silent on iOS 17+)."
        : "Voice ready — generate a word, then Speak.",
    );
    if (waiting) {
      stopWaiting();
      if (!document.hidden) void speak(); // a hidden tab must not start to talk
    }
    return engine;
  } catch (err) {
    voiceFailed = true;
    stopWaiting();
    failures.push(`Voice engine failed: ${err instanceof Error ? err.message : String(err)}`);
    setIdleStatus();
    if (!api) askForRepair();
  }
}

void (async () => {
  const voice = loadVoice();
  // Without a ready-made word, the voice has nothing to say yet. If its download is stuck, new words need not wait.
  if (current) await Promise.race([voice, new Promise((done) => setTimeout(done, 20_000))]);
  await loadGenerator();
  const engine = await voice;
  if (engine) void showHead(engine);
})();
