import { initChimera } from "../vocal/chimera/wasm/chimera.ts";
import {
  CHOIR_PART_DEFS,
  CHOIR_SIZE_PARTS,
  resolvePartBody,
  resolvePartF0,
  resolvePartGain,
  resolvePartHeadpiece,
  resolvePartPan,
  resolvePartSource,
  type VoicePartId,
} from "./carols.ts";
import type { ChoirAudioEngine, ChoirPartSchedule } from "./choirAudio.ts";
import { buildYuleBroadsheet, formatLineText, planChoirPart } from "./lyrics.ts";
import { drawStaticSnowflakes } from "./snow.ts";
import { DEFAULT_YULE_PARAMS } from "./state.ts";

const readyEl = document.getElementById("ready");
const headEl = document.getElementById("head");
const snowEl = document.getElementById("og-snow") as HTMLCanvasElement | null;
const verseEl = document.getElementById("sample-verse");
const refrainEl = document.getElementById("sample-refrain");
const ipaEl = document.getElementById("sample-ipa");

const OG_CACHE_KEY = "og:2512:deck:trio:baritone:1";

function markReady(): void {
  document.documentElement.dataset.ogReady = "1";
  readyEl?.setAttribute("hidden", "");
}

function markError(msg: string): void {
  document.documentElement.dataset.ogError = msg;
  if (readyEl) {
    readyEl.hidden = false;
    readyEl.textContent = msg;
  }
}

function buildOgSchedules(
  planSong: typeof import("../vocal/chimera/wasm/engine.ts").planSong,
  sheet: ReturnType<typeof buildYuleBroadsheet>,
): Partial<Record<VoicePartId, ChoirPartSchedule>> {
  const activeParts = CHOIR_SIZE_PARTS[sheet.params.choir];
  const schedules: Partial<Record<VoicePartId, ChoirPartSchedule>> = {};

  for (const part of activeParts) {
    const body = resolvePartBody(part, sheet.voice);
    const source = {
      f0: resolvePartF0(part, sheet.voice),
      ...resolvePartSource(part, sheet.voice),
    };
    const rawPlan = planChoirPart(planSong, sheet.partNotes[part], {
      body,
      bpm: sheet.bpm,
      vibrato: sheet.vibrato,
    });
    const plan = {
      ...rawPlan,
      end: Math.max(rawPlan.end, sheet.durationSec),
    };
    schedules[part] = {
      plan,
      body,
      source,
      gain: resolvePartGain(sheet.params.choir, part),
      pan: resolvePartPan(sheet.params.choir, part),
    };
  }
  return schedules;
}

async function loopChoirCarols(
  audio: ChoirAudioEngine,
  schedules: Partial<Record<VoicePartId, ChoirPartSchedule>>,
  initialDurationSec: number,
): Promise<void> {
  let durationSec = initialDurationSec;
  for (;;) {
    document.documentElement.dataset.ogSpeaking = "1";
    await new Promise((resolve) =>
      window.setTimeout(resolve, Math.max(1200, durationSec * 1000 + 160)),
    );
    document.documentElement.dataset.ogSpeaking = "0";
    await new Promise((resolve) => window.setTimeout(resolve, 200));
    const result = await audio.renderAndPlayChoir(OG_CACHE_KEY, schedules);
    durationSec = result.durationSec || durationSec;
  }
}

void (async () => {
  try {
    if (!headEl) throw new Error("missing #head");
    const sheet = buildYuleBroadsheet({
      ...DEFAULT_YULE_PARAMS,
      seed: 2512,
      carol: "deck",
      choir: "trio",
      voice: "baritone",
      hat: "choir",
      to: "",
      morph: true,
      snow: true,
    });

    const firstLine = sheet.lines[0];
    const secondLine = sheet.lines[1];
    if (verseEl && firstLine) verseEl.textContent = formatLineText(firstLine);
    if (refrainEl && secondLine) refrainEl.textContent = formatLineText(secondLine);
    if (ipaEl && firstLine) ipaEl.textContent = firstLine.ipa;

    if (snowEl) {
      const ctx = snowEl.getContext("2d");
      if (ctx) {
        drawStaticSnowflakes(ctx, snowEl.width, snowEl.height, sheet.params.seed, {
          count: 26,
          dark: false,
          opacity: 0.3,
          marginOnly: true,
        });
      }
    }

    await initChimera();
    const [{ planSong }, { choirAudio }, { mountYuleChoir }] = await Promise.all([
      import("../vocal/chimera/wasm/engine.ts"),
      import("./choirAudio.ts"),
      import("./headView.ts"),
    ]);

    choirAudio.prime();
    await choirAudio.start();
    if (choirAudio.ctx?.state !== "running") await choirAudio.ctx?.resume();
    if (choirAudio.ctx?.state !== "running") {
      throw new Error(`AudioContext is ${choirAudio.ctx?.state ?? "missing"}`);
    }

    choirAudio.setVolume(1);

    const slots = CHOIR_SIZE_PARTS.trio.map((part) => {
      const def = CHOIR_PART_DEFS[part];
      return {
        part,
        label: def.label,
        body: resolvePartBody(part, sheet.voice),
        hat: resolvePartHeadpiece("choir", part),
        colorSpot: def.colorSpot,
      };
    });

    mountYuleChoir(headEl, choirAudio, slots, { introTween: false });

    const schedules = buildOgSchedules(planSong, sheet);
    const { durationSec } = await choirAudio.renderAndPlayChoir(OG_CACHE_KEY, schedules);

    let lastJaw = 0;
    let motionHits = 0;
    window.setInterval(() => {
      const m = choirAudio.telemetryFor("lead");
      if (m) {
        const jaw = m.t.artic?.[0] ?? 0;
        if (Math.abs(jaw - lastJaw) > 0.002) motionHits += 1;
        lastJaw = jaw;
      }
      document.documentElement.dataset.ogMotion = String(motionHits);
      document.documentElement.dataset.ogCtx = choirAudio.ctx?.state ?? "none";
    }, 33);

    await new Promise((resolve) => window.setTimeout(resolve, 400));
    markReady();

    void loopChoirCarols(choirAudio, schedules, durationSec);
  } catch (err) {
    markError(err instanceof Error ? err.message : String(err));
  }
})();
