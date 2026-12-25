/**
 * Unglish × Chimera vocal demo: generate a nonce word, speak its IPA via Chimera.
 * Chimera sources under ./chimera are vendored from jamesondh/chimera-vocal-synth (MIT).
 *
 * Boot order matches Chimera: await initChimera() before importing any module that
 * calls into the engine at load time (speech → engine catalog). The 3D head comes last:
 * it is the largest script and only decoration, so Speak neither waits for it nor needs it.
 */
import { generateWord, toNarrowPronunciation } from "../../dist/index.js";
import { initChimera } from "./chimera/wasm/chimera.ts";
import workletUrl from "./chimera/worklet/processor.ts?worker&url";
import type { AudioEngine } from "./chimera/audio/AudioEngine.ts";
import type { BodyMix } from "./chimera/wasm/types.ts";
import { isLikelyIosSafari, unlockIosPlaybackSession } from "./iosAudio.ts";
import type { HeadHandle } from "./chimera/ui/headView.ts";
import { untilConnected } from "../untilConnected.js";

type GeneratedWord = ReturnType<typeof generateWord>;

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
const ipaEl = $<HTMLDivElement>("ipa");
const statusEl = $<HTMLDivElement>("status");
const levelEl = $<HTMLElement>("level");
const generateBtn = $<HTMLButtonElement>("generate");
const speakBtn = $<HTMLButtonElement>("speak");
const stopBtn = $<HTMLButtonElement>("stop");
const bothBtn = $<HTMLButtonElement>("both");
const bodySel = $<HTMLSelectElement>("body");
const rateSel = $<HTMLSelectElement>("rate");
const morphChk = $<HTMLInputElement>("morph");

let current: { written: string; ipa: string; word: GeneratedWord } | null = null;
let ready = false;
let failure = ""; // Why there is no voice.
let speaking = false;
let head: HeadHandle | null = null;

type EngineApi = Pick<typeof import("./chimera/ui/speech.ts"), "speakText" | "stopSpeaking"> & {
  engine: AudioEngine;
};

let api: EngineApi | null = null;

function setStatus(msg: string, error = false): void {
  statusEl.textContent = msg;
  statusEl.classList.toggle("error", error);
}

function flashWord(): void {
  wordEl.classList.remove("flash");
  void wordEl.offsetWidth;
  wordEl.classList.add("flash");
  window.setTimeout(() => wordEl.classList.remove("flash"), 260);
}

function showWord(word: GeneratedWord): void {
  // UI keeps broad legacy IPA; Speak projects separately (docs/narrow-ipa.md).
  current = { written: word.written.clean, ipa: word.pronunciation, word };
  wordEl.textContent = current.written;
  ipaEl.textContent = current.ipa ? `/${current.ipa}/` : "/ /";
  speakBtn.disabled = !ready || !current.ipa;
  flashWord();
}

function generate(): void {
  const word = generateWord({ morphology: morphChk.checked });
  showWord(word);
  if (failure) setStatus(failure, true);
  else setStatus(ready ? "Ready." : "Voice still loading…");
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
  speaking = true;
  speakBtn.disabled = true;
  stopBtn.disabled = false;
  const spoken = current.written;
  setStatus(`Speaking “${spoken}”…`);
  try {
    await ensureAudio();
    const pick = BODIES[bodySel.value] ?? BODIES.female;
    const rate = Number(rateSel.value) || 1;
    // Prefer syllable-backed phones → chimera-english-v1 glyphs; display stays broad.
    const speakIpa = toNarrowPronunciation(current.word);
    const plan = api.speakText(speakIpa, { body: pick.body, rate, f0: pick.f0 });
    // speakText returns when the gesture plan is queued, not when audio ends.
    const endSec = plan?.plan.end ?? 0;
    window.setTimeout(() => {
      if (!speaking && statusEl.textContent?.startsWith(`Speaking “${spoken}”`)) {
        setStatus("Ready.");
      }
    }, Math.max(400, endSec * 1000 + 150));
  } catch (err) {
    setStatus(err instanceof Error ? err.message : String(err), true);
  } finally {
    speaking = false;
    speakBtn.disabled = !current?.ipa;
  }
}

function stop(): void {
  api?.stopSpeaking();
  setStatus("Stopped.");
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
  void speak();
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

generate();

void (async () => {
  try {
    await untilConnected(() => initChimera());
    // The first click needs this small file. Cache it now, or it queues behind the head's download.
    void fetch(workletUrl).then((res) => res.arrayBuffer()).catch(() => {});
    const [speech, { engine }] = await Promise.all([
      import("./chimera/ui/speech.ts"),
      import("./chimera/audio/AudioEngine.ts"),
    ]);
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
    setStatus(
      isLikelyIosSafari()
        ? "Voice ready — tap Generate or Speak (unlocks audio; ignores Ring/Silent on iOS 17+)."
        : "Voice ready — generate a word, then Speak.",
    );
    void showHead(engine);
  } catch (err) {
    failure = `Voice engine failed: ${err instanceof Error ? err.message : String(err)}`;
    setStatus(failure, true);
    // Without a voice the page is no use. This tells repairPage.js.
    if (!api) document.querySelector("script[type=module]")?.dispatchEvent(new Event("error"));
  }
})();
