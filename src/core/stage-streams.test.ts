import { describe, expect, it } from "vitest";
import { createGenerator, createSeededRng, englishConfig, generateWord, generateWords } from "../index.js";
import type { LanguageConfig, UnstressedFinalNuclei } from "../config/language.js";
import type { Word } from "../types.js";
import { createAttemptStreams, createWordStreams, deriveStreamSeed, drawStreamKey, formatStreamKey, STAGE_STREAM_SCHEME } from "./stage-streams.js";

const KEY = { hi: 0x01234567, lo: 0x89abcdef };
const untraced = (word: Word): Word => ({ ...word, trace: undefined });
const first = (rand: () => number, count = 4) => Array.from({ length: count }, rand);

/** A caller stream that gives a traced word's key back, `hi` then `lo`. */
function replayKey(key: string): () => number {
  const draws = [key.slice(0, 8), key.slice(8)].map((half) => parseInt(half, 16) / 2 ** 32);
  return () => draws.shift() ?? NaN;
}

describe("the random streams of a word", () => {
  // A changed value here means every word changes: it needs a new STAGE_STREAM_SCHEME,
  // with these seeds and docs/stage-random-streams.md. A new stage only needs a new row.
  it.each([
    ["set_constraints", 0, 0xdcfa87f7], ["plan_morphology", 0, 0x389f5e60], ["plan_second_suffix", 0, 0x85afec58],
    ["plan_shape", 1, 0xe4552a42], ["select_segments", 1, 0x0282e1a7], ["adjust_boundary", 1, 0xcc35bfc0],
    ["repair_vowel_hiatus", 1, 0x98b06d7f], ["assign_stress", 1, 0xd3e93052], ["post_stress_repair", 1, 0x8f420d90],
    ["preview_morphology", 1, 0x8cff5056], ["spell", 1, 0x93129b51], ["render_pronunciation", 1, 0x52076d70], ["spell", 3, 0x3e2add64],
  ] as const)("start %s, attempt %i, at the documented seed", (stage, index, seed) => {
    expect(STAGE_STREAM_SCHEME).toBe("stage-streams/1");
    expect(deriveStreamSeed(KEY, stage, index)).toBe(seed);
  });

  it("follow the key's two draws, and count attempts from index 1", () => {
    expect(drawStreamKey(replayKey("0123456789abcdef"))).toEqual(KEY);
    expect(formatStreamKey(KEY)).toBe("0123456789abcdef");
    expect(createWordStreams(KEY)("set_constraints")()).toBe(0.8011963446624577);
    expect(createAttemptStreams(KEY, 0)("spell")()).toBe(0.28082819120027125);
    expect(createAttemptStreams(KEY, 2)("render_pronunciation")()).toBe(0.9092820787336677);
  });

  it("differ by stage and attempt, do not move each other, and resume where a stage left off", () => {
    const spell = first(createAttemptStreams(KEY, 0)("spell"));
    const streams = createAttemptStreams(KEY, 0);
    first(streams("select_segments"));
    expect([...first(streams("spell"), 2), ...first(streams("spell"), 2)]).toEqual(spell);
    expect(first(createAttemptStreams(KEY, 1)("spell"))).not.toEqual(spell);
    expect(first(createAttemptStreams(KEY, 0)("render_pronunciation"))).not.toEqual(spell);
  });
});

describe("the caller's stream", () => {
  it.each([false, true])("gives exactly two draws to each word (trace %s)", (trace) => {
    const stream = createSeededRng(556);
    let draws = 0;
    generateWords(100, { rand: () => { draws++; return stream(); }, trace });
    expect(draws).toBe(200);
  });

  it.each([1, 2, -0.5, NaN])("may not return %s", (value) => {
    expect(() => generateWord({ rand: () => value })).toThrow(RangeError);
  });

  it("can give a traced word's key back to make the word again", () => {
    for (const morphology of [true, false]) {
      const words = generateWords(40, { morphology, seed: 556, trace: true });
      expect(new Set(words.map(({ trace }) => trace?.random?.key)).size).toBe(40);
      for (const word of words) {
        expect(word.trace?.random?.scheme).toBe(STAGE_STREAM_SCHEME);
        expect(generateWord({ morphology, rand: replayKey(word.trace?.random?.key ?? ""), trace: true })).toEqual(word);
      }
    }
  });
});

describe("what one stage draws", () => {
  const { root, morphology, pronunciation } = englishConfig;
  const words = (config: LanguageConfig, count = 2_000) => createGenerator(config).generateWords(count, { seed: 556 });
  const alternating = (unstressedFinalNuclei: UnstressedFinalNuclei | undefined): LanguageConfig => ({ ...englishConfig, root: { ...root, unstressedFinalNuclei } });

  it("stays the same with tracing on", () => {
    expect(generateWords(2_000, { seed: 1, trace: true }).map(untraced)).toEqual(generateWords(2_000, { seed: 1 }));
  });

  it("gives a bare word the root it has with morphology off", () => {
    const [on, off] = [true, false].map((withAffixes) => generateWords(300, { seed: 1, morphology: withAffixes, trace: true }));
    const bare = on.flatMap((word, i) => word.trace?.morphology?.template === "bare" ? [[untraced(word), untraced(off[i])]] : []);
    expect(bare.length).toBeGreaterThan(100);
    for (const [withPlan, without] of bare) expect(withPlan).toEqual(without);
  });

  it("does not move when another stage draws more", () => {
    const rules = root.unstressedFinalNuclei;
    if (!rules) throw new Error("English alternates final vowels.");
    // At 0 each rule still draws for every vowel it could change.
    const never = { ...rules, alternations: rules.alternations.map((rule) => ({ ...rule, probability: 0 })) };
    const plain = words(alternating(undefined));
    expect(words(alternating(never))).toEqual(plain);
    expect(words(englishConfig)).not.toEqual(plain);
  });

  it("does not move the spelling when only the pronunciation changes, or the other way round", () => {
    const pick = ({ lexical, written }: Word) => ({ lexical, written });
    const english = words(englishConfig);
    const plain = words({ ...englishConfig, pronunciation: { stressedRootOpening: pronunciation?.stressedRootOpening } });
    expect(plain.map(pick)).toEqual(english.map(pick));
    expect(plain).not.toEqual(english);
    const unwritten = words({ ...englishConfig, spelling: undefined, pronunciation: { ...pronunciation, stressedRootOpening: undefined } });
    const written = words({ ...englishConfig, pronunciation: { ...pronunciation, stressedRootOpening: undefined } });
    expect(unwritten.map((word) => word.pronunciation)).toEqual(written.map((word) => word.pronunciation));
    expect(new Set(unwritten.map((word) => word.written.clean))).toEqual(new Set([""]));
  });

  it("does not move a root when a second suffix becomes possible", () => {
    const one = words({ ...englishConfig, morphology: morphology && { ...morphology, secondSuffixes: undefined } });
    const two = words(englishConfig);
    expect(two.map(({ written }) => written)).not.toEqual(one.map(({ written }) => written));
    expect(two.map(({ lexical }) => lexical?.root.length)).toEqual(one.map(({ lexical }) => lexical?.root.length));
  });
});
