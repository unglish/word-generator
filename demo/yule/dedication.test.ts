import { greetingTrack } from "./greeting.ts";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { chimeraModule, initChimera } from "../vocal/chimera/wasm/chimera.ts";
import { writeGestures } from "../vocal/chimera/wasm/wire.ts";
import {
  AUDIENCES,
  WISHES,
  YEAR_TONES,
  buildDedicationPhrases,
  dedicationWordSizes,
  composeSolemnDedication,
  dedicationSpeechCacheKey,
  resolveDedicationTarget,
  type AudienceId,
  type DedicationConfig,
  type DedicationSpeechPlanners,
  type WishId,
  type YearToneId,
} from "./dedication.ts";
import {
  DEFAULT_YULE_PARAMS,
  MAX_SENDER_LENGTH,
  parseYuleParams,
  sanitizeSender,
  serializeYuleParams,
  shuffleAllYuleParams,
  type YuleParams,
} from "./state.ts";

function countWords(text: string): number {
  return text
    .trim()
    .split(/\s+/)
    .filter((word) => word.length > 0).length;
}

describe("resolveDedicationTarget", () => {
  it("returns the trimmed custom name when audience is custom and name is non-empty", () => {
    expect(resolveDedicationTarget({ audience: "custom", to: "  Aunt Mabel  " })).toBe(
      "Aunt Mabel",
    );
  });

  it("falls back to followers of Unglish when audience is custom and name is blank", () => {
    expect(resolveDedicationTarget({ audience: "custom", to: "" })).toBe(
      "followers of Unglish",
    );
    expect(resolveDedicationTarget({ audience: "custom", to: "   \t " })).toBe(
      "followers of Unglish",
    );
  });

  it("returns the matching audience addressee for preset audiences", () => {
    expect(resolveDedicationTarget({ audience: "unglish", to: "Ignored" })).toBe(
      "followers of Unglish",
    );
    expect(resolveDedicationTarget({ audience: "friends", to: "Ignored" })).toBe(
      "friends",
    );
    expect(resolveDedicationTarget({ audience: "family", to: "Ignored" })).toBe(
      "family",
    );
    expect(resolveDedicationTarget({ audience: "followers", to: "Ignored" })).toBe(
      "followers",
    );
  });
});

describe("composeSolemnDedication", () => {
  const yearMarkers: Readonly<Record<YearToneId, RegExp>> = {
    hard: /heavy days/i,
    great: /bright, generous year/i,
    strange: /unpredictable, unforgettable year/i,
  };

  const wishMarkers: Readonly<Record<WishId, RegExp>> = {
    peace: /steadier days, deeper rest, and quiet joy/i,
    courage: /open doors, fresh courage, and bright horizons/i,
    together: /fuller tables, unhurried evenings, and more time together/i,
  };

  it("composes concise, solemn, thematic dedications across every audience x year x wish combination", () => {
    for (const audience of AUDIENCES) {
      const to = audience.id === "custom" ? "Uncle Barnaby" : "";
      for (const year of YEAR_TONES) {
        for (const wish of WISHES) {
          const config: DedicationConfig = {
            audience: audience.id,
            to,
            year: year.id,
            wish: wish.id,
            from: "",
          };
          const composed = composeSolemnDedication(config);

          expect(composed.addressee).toBe(resolveDedicationTarget(config));
          expect(composed.body.startsWith(`Dear ${composed.addressee},`)).toBe(true);
          expect(composed.body).toMatch(yearMarkers[year.id]);
          expect(composed.body).toMatch(/bottom of the heart/i);
          expect(composed.body).toMatch(/deep meaning/i);
          expect(composed.body).toMatch(/year ahead/i);
          expect(composed.body).toMatch(wishMarkers[wish.id]);
          expect(composed.body).not.toContain("\u2014");
          expect(composed.body).not.toContain("\u2013");
          expect(composed.body).not.toMatch(/[\u2018\u2019\u201c\u201d]/);

          const words = countWords(composed.body);
          expect(words).toBeGreaterThanOrEqual(35);
          expect(words).toBeLessThanOrEqual(65);
          expect(composed.signature).toBe("");
        }
      }
    }
  });

  it("handles custom name, blank custom fallback, bannerTarget, and optional signature", () => {
    const customNamed = composeSolemnDedication({
      audience: "custom",
      to: "  Aunt Mabel ",
      year: "great",
      wish: "peace",
      from: "  Ryan  ",
    });
    expect(customNamed.bannerTarget).toBe("Aunt Mabel");
    expect(customNamed.addressee).toBe("Aunt Mabel");
    expect(customNamed.body).toContain("Dear Aunt Mabel,");
    expect(customNamed.signature).toBe("With warmth, Ryan");

    const customBlank = composeSolemnDedication({
      audience: "custom",
      to: "   ",
      year: "hard",
      wish: "courage",
      from: "",
    });
    expect(customBlank.bannerTarget).toBe("");
    expect(customBlank.addressee).toBe("followers of Unglish");
    expect(customBlank.body).toContain("Dear followers of Unglish,");
    expect(customBlank.signature).toBe("");

    const presetExpectations: ReadonlyArray<readonly [AudienceId, string]> = [
      ["unglish", "Followers of Unglish"],
      ["friends", "Friends"],
      ["family", "Family"],
      ["followers", "Followers"],
    ];
    for (const [audience, expectedBanner] of presetExpectations) {
      const composed = composeSolemnDedication({
        audience,
        to: "",
        year: "strange",
        wish: "together",
        from: "The Choir",
      });
      expect(composed.bannerTarget).toBe(expectedBanner);
      expect(composed.signature).toBe("With warmth, The Choir");
    }
  });
});

describe("dedication state persistence in state.ts", () => {
  it("keeps default serialization minimal and backward-compatible", () => {
    expect(serializeYuleParams(DEFAULT_YULE_PARAMS)).toBe("?seed=2512&carol=deck");
    expect(parseYuleParams("")).toEqual(DEFAULT_YULE_PARAMS);
  });

  it("preserves backward-compatible ?to= URLs by inferring audience=custom when omitted", () => {
    const parsed = parseYuleParams("?seed=2512&carol=deck&to=Aunt+Mabel");
    expect(parsed.audience).toBe("custom");
    expect(parsed.to).toBe("Aunt Mabel");
    expect(serializeYuleParams(parsed)).toBe("?seed=2512&carol=deck&to=Aunt+Mabel");
  });

  it("keeps a specific person selected when reloading an unfinished draft", () => {
    const draft = serializeYuleParams({ ...DEFAULT_YULE_PARAMS, audience: "custom", to: "" });
    expect(parseYuleParams(draft).audience).toBe("custom");
  });

  it("round-trips non-default audience, year, wish, and sender cleanly", () => {
    const cases: readonly YuleParams[] = [
      {
        ...DEFAULT_YULE_PARAMS,
        audience: "friends",
        year: "great",
        wish: "peace",
        from: "",
      },
      {
        ...DEFAULT_YULE_PARAMS,
        audience: "followers",
        year: "hard",
        wish: "courage",
        from: "Aunt Clara",
      },
      {
        ...DEFAULT_YULE_PARAMS,
        audience: "family",
        year: "strange",
        wish: "together",
        from: "The Carolers",
      },
      {
        ...DEFAULT_YULE_PARAMS,
        audience: "custom",
        to: "Inspector Puddle",
        year: "hard",
        wish: "together",
        from: "Barnaby",
      },
    ];

    for (const params of cases) {
      const serialized = serializeYuleParams(params);
      expect(parseYuleParams(serialized)).toEqual(params);
    }

    const explicitFriends = parseYuleParams("?audience=friends&year=invalid&wish=nope");
    expect(explicitFriends.audience).toBe("friends");
    expect(explicitFriends.year).toBe("great");
    expect(explicitFriends.wish).toBe("peace");
  });

  it("sanitizes sender control characters and caps length at MAX_SENDER_LENGTH", () => {
    expect(sanitizeSender("  A\u0000B\nC\u001bD\u007fE  ")).toBe("ABCDE");
    const overlong = "S".repeat(MAX_SENDER_LENGTH + 15);
    expect(parseYuleParams(`?from=${overlong}`).from.length).toBe(MAX_SENDER_LENGTH);
  });

  it("preserves dedication settings during shuffleAllYuleParams", () => {
    const current: YuleParams = {
      ...DEFAULT_YULE_PARAMS,
      audience: "family",
      to: "Aunt Mabel",
      year: "strange",
      wish: "together",
      from: "Ryan",
      morph: false,
      snow: false,
      backing: false,
    };

    const shuffled = shuffleAllYuleParams(current, () => 0.42);
    expect(shuffled.audience).toBe(current.audience);
    expect(shuffled.to).toBe(current.to);
    expect(shuffled.year).toBe(current.year);
    expect(shuffled.wish).toBe(current.wish);
    expect(shuffled.from).toBe(current.from);
    expect(shuffled.morph).toBe(current.morph);
    expect(shuffled.snow).toBe(current.snow);
    expect(shuffled.backing).toBe(current.backing);
    expect(shuffled.carol).not.toBe(current.carol);
    expect(shuffled.seed).not.toBe(current.seed);
  });
});

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const WASM_PATH = path.resolve(__dirname, "../vocal/chimera/wasm/chimera.wasm");

async function loadChimeraPlanners() {
  const wasmBytes = await readFile(WASM_PATH);
  await initChimera(new Uint8Array(wasmBytes));
  const engine = await import("../vocal/chimera/wasm/engine.ts");
  const g2p = new engine.EnglishG2P();
  const planners: DedicationSpeechPlanners = {
    tokenizeIpa: engine.tokenizeIpa,
    textToPhrases: (text: string) => g2p.toPhrases(text),
  };
  return { engine, planners };
}

describe("dedication speech cache key and fallbacks", () => {
  it("follows spoken words through diphthongs, punctuation, line breaks and the sign-off", async () => {
    const {planners, engine} = await loadChimeraPlanners();
    const config = {...DEFAULT_YULE_PARAMS, message: "Save me a seat at the piano. 🎹\nI’ll bring the terrible harmonies.", from: "Ryan"};
    const phrases = buildDedicationPhrases(config, planners);
    const plan = engine.planPhrases(phrases, {body: {female:0, child:0}, t0:0, rate:1, f0:118});
    const {lines, notes} = greetingTrack(config, phrases, plan, engine.plannedCounts);
    expect(lines[0].words.map(w => w.written).join(" ")).toBe("Save me a seat at the piano. 🎹");
    expect(lines.at(-1)?.words.map(w => w.written).join(" ")).toBe("With warmth, Ryan");
    expect(notes[0].startSec).toBe(plan.segments[0].t0);
    expect(notes[1].startSec).toBe(plan.segments[4].t0);
    expect(notes.at(-1)?.endSec).toBe(plan.segments.at(-1)?.t1);
  });

  it("speaks only the written note, followed by the optional signature", async () => {
    const { planners } = await loadChimeraPlanners();
    const message = "See you by the tree.";
    const config = { ...DEFAULT_YULE_PARAMS, message };
    const phrases = buildDedicationPhrases(config, planners);
    expect(phrases.map(p => p.segments)).toEqual(planners.textToPhrases(message).map(p => p.segments));
    const signed = buildDedicationPhrases({ ...config, from: "Morgan" }, planners);
    expect(signed.length).toBe(phrases.length + 1);
    expect(signed[phrases.length - 1].pause).toBeGreaterThan(0);
  });

  it("builds distinct, whitespace-normalized cache keys across dedication fields and voiceId", () => {
    const base: DedicationConfig = {
      audience: "custom",
      to: "Aunt Mabel",
      year: "hard",
      wish: "together",
      from: "Ryan",
    };
    const baseKey = dedicationSpeechCacheKey(base, "baritone");

    expect(
      dedicationSpeechCacheKey(
        { ...base, to: "  Aunt Mabel  ", from: "  Ryan " },
        " baritone ",
      ),
    ).toBe(baseKey);
    expect(dedicationSpeechCacheKey({ ...base, audience: "friends" }, "baritone")).not.toBe(
      baseKey,
    );
    expect(dedicationSpeechCacheKey({ ...base, to: "Uncle Barnaby" }, "baritone")).not.toBe(
      baseKey,
    );
    expect(dedicationSpeechCacheKey({ ...base, year: "great" }, "baritone")).not.toBe(
      baseKey,
    );
    expect(dedicationSpeechCacheKey({ ...base, wish: "peace" }, "baritone")).not.toBe(
      baseKey,
    );
    expect(dedicationSpeechCacheKey({ ...base, from: "" }, "baritone")).not.toBe(baseKey);
    expect(dedicationSpeechCacheKey(base, "soprano")).not.toBe(baseKey);

    const friendsA = dedicationSpeechCacheKey(
      { ...base, audience: "friends", to: "Aunt Mabel" },
      "baritone",
    );
    const friendsB = dedicationSpeechCacheKey(
      { ...base, audience: "friends", to: "Ignored" },
      "baritone",
    );
    expect(friendsA).toBe(friendsB);
  });

  it("falls back gracefully when G2P returns no segments for custom target or sender", async () => {
    const { engine } = await loadChimeraPlanners();
    const emptyG2pPlanners: DedicationSpeechPlanners = {
      tokenizeIpa: engine.tokenizeIpa,
      textToPhrases: () => [],
    };
    const phrases = buildDedicationPhrases(
      {
        audience: "custom",
        to: "???",
        year: "great",
        wish: "peace",
        from: "!!!",
      },
      emptyG2pPlanners,
    );

    expect(phrases.length).toBe(6);
    for (const phrase of phrases) {
      expect(phrase.segments.length).toBeGreaterThan(0);
      expect(phrase.words).toEqual([]);
      expect(phrase.intonation).toBe("statement");
    }
    expect(phrases[phrases.length - 1].pause).toBe(0);
  });
});

describe("Chimera spoken dedication planning and synthesis", () => {
  it("plans solemn spoken phrases for every audience x year x wish combination and custom names", async () => {
    const { engine, planners } = await loadChimeraPlanners();
    const body = { female: 0, child: 0 };

    let minGestures = Number.POSITIVE_INFINITY;
    let maxGestures = 0;
    let minEnd = Number.POSITIVE_INFINITY;
    let maxEnd = 0;

    for (const audience of AUDIENCES) {
      const to = audience.id === "custom" ? "Aunt Mabel" : "";
      for (const year of YEAR_TONES) {
        for (const wish of WISHES) {
          for (const from of ["", "Ryan"]) {
            const config: DedicationConfig = {
              audience: audience.id,
              to,
              year: year.id,
              wish: wish.id,
              from,
            };
            const phrases = buildDedicationPhrases(config, planners);
            expect(phrases.length).toBeGreaterThanOrEqual(4);
            expect(phrases.length).toBe(from.length > 0 ? 6 : 5);
            for (const phrase of phrases) {
              expect(phrase.segments.length).toBeGreaterThan(0);
              expect(phrase.words).toEqual([]);
            }
            expect(phrases[phrases.length - 1].pause).toBe(0);

            const plan = engine.planPhrases(phrases, {
              body,
              t0: 0,
              rate: 0.92,
              f0: 118,
            });
            const {body: text, signature} = composeSolemnDedication(config);
            const track = greetingTrack(config, phrases, plan, engine.plannedCounts);
            const words = (text + " " + signature).trim().split(/\s+/);
            expect(dedicationWordSizes(config, phrases)).toHaveLength(words.length);
            expect(track.lines.flatMap(line => line.words.map(word => word.written))).toEqual(words);
            expect(track.notes.at(-1)?.endSec).toBe(plan.segments.at(-1)?.t1);
            expect(track.notes.every((note,i) => note.startSec >= (track.notes[i-1]?.endSec ?? 0))).toBe(true);
            expect(plan.gestures.length).toBeGreaterThan(0);
            expect(plan.gestures.length).toBeLessThanOrEqual(4000);
            expect(plan.end).toBeGreaterThanOrEqual(5);
            expect(plan.end).toBeLessThanOrEqual(22);

            minGestures = Math.min(minGestures, plan.gestures.length);
            maxGestures = Math.max(maxGestures, plan.gestures.length);
            minEnd = Math.min(minEnd, plan.end);
            maxEnd = Math.max(maxEnd, plan.end);
          }
        }
      }
    }

    expect(minGestures).toBeGreaterThan(0);
    expect(maxGestures).toBeLessThanOrEqual(4000);
    expect(minEnd).toBeGreaterThanOrEqual(5);
    expect(maxEnd).toBeLessThanOrEqual(22);
  });

  it("synthesizes a spoken dedication through Chimera WASM at 32 kHz with zero NaNs and audible RMS", async () => {
    const { engine, planners } = await loadChimeraPlanners();
    const config: DedicationConfig = {
      audience: "custom",
      to: "Aunt Mabel",
      year: "hard",
      wish: "together",
      from: "Ryan",
    };
    const phrases = buildDedicationPhrases(config, planners);
    const body = { female: 0, child: 0 };
    const plan = engine.planPhrases(phrases, {
      body,
      t0: 0,
      rate: 0.92,
      f0: 118,
    });

    type Fn = (...args: number[]) => number;
    type Exports = { memory: WebAssembly.Memory } & Record<string, Fn>;
    const SOURCE_KEYS = [
      "f0",
      "glide",
      "pressure",
      "breathiness",
      "tension",
      "fry",
      "roughness",
      "vibratoDepth",
      "vibratoRate",
      "drift",
      "voiced",
      "brightness",
    ];
    const SAMPLE_RATE = 32000;
    const QUANTUM = 128;
    const SYNTH_WINDOW_SEC = 4;

    const instance = new WebAssembly.Instance(chimeraModule(), {});
    const x = instance.exports as unknown as Exports;
    const h = x.engine_new(SAMPLE_RATE);

    x.engine_stop_speech(h);
    x.engine_set_body(h, body.female, body.child);
    const values = new Float64Array(x.memory.buffer, x.engine_values(h), 32).fill(NaN);
    const source = { f0: 118 };
    for (const [key, val] of Object.entries(source)) {
      const idx = SOURCE_KEYS.indexOf(key);
      if (idx >= 0 && val !== undefined) {
        values[idx] = val;
      }
    }
    x.engine_set_source(h);

    const written = writeGestures(x.memory.buffer, x.engine_records(h), plan.gestures, 4000);
    expect(written).toBe(plan.gestures.length);
    x.engine_schedule(h, written, 0.03, 1);

    // Render the first 4 seconds so the test stays well under 5s while verifying real WASM audio.
    const renderSec = Math.min(plan.end + 0.15, SYNTH_WINDOW_SEC);
    const totalSamples = Math.ceil(renderSec * SAMPLE_RATE);
    const totalQuanta = Math.ceil(totalSamples / QUANTUM);

    let nonFiniteCount = 0;
    let sumSq = 0;
    let sampleCount = 0;

    for (let q = 0; q < totalQuanta; q += 1) {
      const ptr = x.engine_render(h, QUANTUM);
      const block = new Float32Array(x.memory.buffer, ptr, QUANTUM);
      for (let i = 0; i < QUANTUM && sampleCount < totalSamples; i += 1) {
        const s = block[i];
        if (!Number.isFinite(s)) {
          nonFiniteCount += 1;
        } else {
          sumSq += s * s;
        }
        sampleCount += 1;
      }
    }

    const rms = Math.sqrt(sumSq / Math.max(1, sampleCount));
    expect(nonFiniteCount).toBe(0);
    expect(rms).toBeGreaterThan(0.01);
  });
});
