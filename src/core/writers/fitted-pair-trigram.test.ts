/**
 * The pair trigram writer (#604 W4): it runs through the public generator
 * under its own config, keeps the seam's contract, and draws whole spellings
 * at the model's probabilities. English's default writer stays `legacy`;
 * `golden-output.test.ts` keeps its output byte-identical.
 */
import { describe, expect, it } from "vitest";
import { createGenerator, englishConfig } from "../../index.js";
import type { LanguageConfig } from "../../config/language.js";
import type { Phoneme, Syllable } from "../../types.js";
import { searchSeeds } from "../../test-support/find-example.js";
import { createSeededRng } from "../../utils/random.js";
import { TraceCollector } from "../trace.js";
import "./builtin.js";
import { FITTED_PAIR_BIGRAM_TABLE_VERSION, loadFittedPairBigramTable } from "./fitted-pair-bigram-data.js";
import { createFittedPairTrigramWriter, FITTED_PAIR_TRIGRAM_WRITER_ID } from "./fitted-pair-trigram.js";
import { FITTED_PAIR_TRIGRAM_TABLE_VERSION, type FittedPairTrigramTable } from "./fitted-pair-trigram-data.js";
import { fittedPairTrigramConfigFromLanguage } from "./language-adapters.js";
import { createWriterFromLanguage, DEFAULT_WRITER_ID, writeRoot, type Writer } from "./registry.js";

/** The writer's config: English with this writer, and no pipeline stage that respells what it wrote. */
const doubling = { ...englishConfig.doubling! };
delete doubling.medialOnset;
const trigramConfig: LanguageConfig = {
  ...englishConfig, writer: FITTED_PAIR_TRIGRAM_WRITER_ID, gapSpellings: [], doubling,
};
const generator = createGenerator(trigramConfig);
const writer = createWriterFromLanguage(trigramConfig);

const phonemes = new Map(englishConfig.phonemes.map((phoneme) => [phoneme.sound, phoneme]));
const phoneme = (sound: string): Phoneme => {
  const found = phonemes.get(sound);
  if (!found) throw new Error(`No English phoneme /${sound}/`);
  return found;
};
/** One syllable holding `sounds`. The writer does not check slots. */
const root = (...sounds: string[]): Syllable[] => [{ onset: sounds.map(phoneme), nucleus: [], coda: [], stress: "ˈ" }];

/** Each spelling's share of `draws` seeds. */
function shares(spell: Writer, syllables: Syllable[], draws: number): Map<string, number> {
  const counts = new Map<string, number>();
  for (let seed = 0; seed < draws; seed++) {
    const units = writeRoot(spell, { syllables, rand: createSeededRng(seed) }).spelling.current().units;
    const key = units.map((unit) => unit.selected).join("|");
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return new Map([...counts].map(([key, count]) => [key, count / draws]));
}

/** Each spelling's letters, unit by unit, joined by `|`. */
const spelled = (spell: Writer, syllables: Syllable[], seed: number): string =>
  writeRoot(spell, { syllables, rand: createSeededRng(seed) }).spelling.current().units.map((unit) => unit.selected).join("|");

/** No letter levels: every history below two pairs that the table never saw passes P(w | b) through. */
const NO_LETTERS = { letterAndPair: {}, lastTwoLetters: {}, lastLetter: {} } as const;

/** Expect `observed` within five standard errors of `expected` over `draws`. */
function expectShare(observed: number | undefined, expected: number, draws: number, label: string) {
  const tolerance = 5 * Math.sqrt(expected * (1 - expected) / draws);
  expect(Math.abs((observed ?? 0) - expected), `${label}: ${observed} against ${expected}`).toBeLessThanOrEqual(tolerance);
}

describe("pair trigram writer (#604 W4)", () => {
  it("is registered but never the default", () => {
    expect(englishConfig.writer).toBe(DEFAULT_WRITER_ID);
    expect(DEFAULT_WRITER_ID).not.toBe(FITTED_PAIR_TRIGRAM_WRITER_ID);
    expect(generator.generateWord({ seed: 604_401, trace: true }).trace?.writer).toBe(FITTED_PAIR_TRIGRAM_WRITER_ID);
  });

  it("gives the same words for the same seed", () => {
    const again = createGenerator(trigramConfig);
    for (let seed = 0; seed < 50; seed++) {
      expect(again.generateWord({ seed, trace: true }), `seed ${seed}`).toEqual(generator.generateWord({ seed, trace: true }));
    }
  });

  it("keeps its letters, base spelling and traced output in step", () => {
    for (let seed = 0; seed < 300; seed++) {
      const traced = generator.generateWord({ seed, trace: true });
      expect(generator.generateWord({ seed }).written, `seed ${seed}`).toEqual(traced.written);
      const bare = generator.generateWord({ seed, trace: true, morphology: false });
      expect(bare.trace?.baseSpelling?.surface, `bare seed ${seed}`).toBe(bare.written.clean);
    }
  });

  it("spells one unit per sound, in order, without changing its input", () => {
    for (let seed = 0; seed < 300; seed++) {
      const syllables = generator.generateWord({ seed, morphology: false }).lexical!.root;
      const before = structuredClone(syllables);
      const { written, spelling } = writeRoot(writer, { syllables, rand: createSeededRng(seed) });
      expect(syllables).toEqual(before);
      const { phones, units } = spelling.current();
      const sounds = syllables.flatMap((s) => [...s.onset, ...s.nucleus, ...s.coda].map((p) => p.sound));
      expect(phones.map((phone) => phone.soundAtSpelling)).toEqual(sounds);
      expect(units.map((unit) => unit.choiceId)).toEqual(phones.map((phone) => phone.id));
      expect(units.map((unit) => unit.selected).join("")).toBe(written.clean);
      expect(written.hyphenated.split("&shy;")).toHaveLength(syllables.length);
      expect(written.hyphenated.replaceAll("&shy;", "")).toBe(written.clean);
    }
  });

  it("draws whole spellings at the model's probabilities, two pairs back", () => {
    // Five roots: c s t, c s, k s, x t, x t for /k s t/, /k s/, /k s/, /k s t/, /k s t/.
    const source = loadFittedPairBigramTable().source;
    const table = {
      version: FITTED_PAIR_BIGRAM_TABLE_VERSION, source,
      pairs: ["", "s s", "t t", "c k", "x k s", "k k"],
      follows: [[3, 2, 4, 2, 5, 1], [0, 2, 2, 1], [0, 3], [1, 2], [2, 2], [1, 1]],
    };
    const trigrams = {
      version: FITTED_PAIR_TRIGRAM_TABLE_VERSION, source, pairCount: 6,
      // (edge, c) (edge, x) (edge, k) (s, t) (c, s) (x, t) (k, s)
      histories: [0, 3, 0, 4, 0, 5, 1, 2, 3, 1, 4, 2, 5, 1],
      follows: [[1, 2], [2, 2], [1, 1], [0, 1], [0, 1, 2, 1], [0, 2], [0, 1]],
      ...NO_LETTERS,
    };
    // Unigram, as followers: s 3, t 3, c 2, x 2, k 1, edge 5, of 16.
    // One pair back, P(w | b) = (c(b, w) + T(b)·P(w)) / (c(b) + T(b)):
    //   after the edge (c 5, T 3): c 19/64, x 19/64, k 19/128
    //   s after c 35/48, s after k 19/32, t after x 35/48, t after s 11/40, edge after t 53/64
    // Two pairs back, P(w | a b) = (c(ab, w) + T(ab)·P(w | b)) / (c(ab) + T(ab)); a root's first pair has none:
    //   s after (edge, c) 131/144, s after (edge, k) 51/64, t after (edge, x) 131/144
    //   t after (c, s) 31/80, t after (k, s) 11/80, edge after (s, t) 117/128, edge after (x, t) 181/192
    const cst = (19 / 64) * (131 / 144) * (31 / 80) * (117 / 128);
    const kst = (19 / 128) * (51 / 64) * (11 / 80) * (117 / 128);
    const xt = (19 / 64) * (131 / 144) * (181 / 192);
    const total = cst + kst + xt;
    // A left-to-right draw would give x 19/64 ÷ 95/128 = 0.4; the whole-root draw gives 0.697.
    const draws = 20_000;
    const observed = shares(createFittedPairTrigramWriter({ table, trigrams, fallback: {} }), root("k", "s", "t"), draws);
    expect([...observed.keys()].sort()).toEqual(["c|s|t", "k|s|t", "x||t"]);
    expectShare(observed.get("x||t"), xt / total, draws, "x t");
    expectShare(observed.get("c|s|t"), cst / total, draws, "c s t");
    expectShare(observed.get("k|s|t"), kst / total, draws, "k s t");
  });

  it("keeps the letters before the last pair in view when two pairs back never saw the next sound", () => {
    // Four roots: h a ck, d a k, b a k, a sh for /h æ k/, /d æ k/, /b æ k/, /æ ʃ/.
    const source = loadFittedPairBigramTable().source;
    const table = {
      version: FITTED_PAIR_BIGRAM_TABLE_VERSION, source,
      pairs: ["", "a æ", "k k", "b b", "ck k", "d d", "h h", "sh ʃ"],
      follows: [[1, 1, 3, 1, 5, 1, 6, 1], [2, 2, 4, 1, 7, 1], [0, 2], [1, 1], [0, 1], [1, 1], [1, 1], [0, 1]],
    };
    const twoPairs = {
      pairCount: 8,
      // (edge, a) (edge, b) (edge, d) (edge, h) (a, k) (a, ck) (a, sh) (b, a) (d, a) (h, a)
      histories: [0, 1, 0, 3, 0, 5, 0, 6, 1, 2, 1, 4, 1, 7, 3, 1, 5, 1, 6, 1],
      follows: [[7, 1], [1, 1], [1, 1], [1, 1], [0, 2], [0, 1], [0, 1], [2, 1], [2, 1], [4, 1]],
    };
    const trigrams: FittedPairTrigramTable = {
      version: FITTED_PAIR_TRIGRAM_TABLE_VERSION, source, ...twoPairs,
      // The letter before a pair (`^` before a root's first), then the pair.
      letterAndPair: {
        "^ 1": [7, 1], "^ 3": [1, 1], "^ 5": [1, 1], "^ 6": [1, 1],
        "a 2": [0, 2], "a 4": [0, 1], "a 7": [0, 1], "b 1": [2, 1], "d 1": [2, 1], "h 1": [4, 1],
      },
      lastTwoLetters: {
        "^": [1, 1, 3, 1, 5, 1, 6, 1], "^a": [7, 1], "^b": [1, 1], "^d": [1, 1], "^h": [1, 1],
        "ak": [0, 2], "ba": [2, 1], "ck": [0, 1], "da": [2, 1], "ha": [4, 1], "sh": [0, 1],
      },
      lastLetter: {
        "^": [1, 1, 3, 1, 5, 1, 6, 1], "a": [2, 2, 4, 1, 7, 1], "b": [1, 1], "d": [1, 1], "h": [0, 1, 1, 1], "k": [0, 3],
      },
    };
    // /ʃ æ k/: no root has `sh` before `a`, so the two-pair level never saw what follows them.
    const history = Array.from({ length: trigrams.histories.length / 2 }, (_, k) => trigrams.histories.slice(2 * k, 2 * k + 2).join(" "));
    expect(history).not.toContain("7 1");
    const shack = root("ʃ", "æ", "k");
    const withLetters = createFittedPairTrigramWriter({ table, trigrams, fallback: {} });
    const withoutLetters = createFittedPairTrigramWriter({ table, trigrams: { ...trigrams, ...NO_LETTERS }, fallback: {} });

    // After `a` alone, `k` follows twice and `ck` once. After an `h` and `a`, only `ck` has followed.
    const kDraw = (spell: Writer) => {
      const trace = new TraceCollector();
      writeRoot(spell, { syllables: shack, rand: createSeededRng(0), trace });
      return Object.fromEntries(trace.graphemeSelections.find((selection) => selection.phoneme === "k")!.weights);
    };
    const backed = kDraw(withoutLetters);
    const lettered = kDraw(withLetters);
    expect(backed.k).toBeGreaterThan(backed.ck);
    expect(lettered.ck).toBeGreaterThan(lettered.k);

    const seed = searchSeeds({ property: "a seed the letter levels respell", limit: 100 }, (candidate) =>
      spelled(withLetters, shack, candidate) !== spelled(withoutLetters, shack, candidate) ? candidate : undefined);
    expect(spelled(withLetters, shack, seed)).toBe("sh|a|ck");
    expect(spelled(withoutLetters, shack, seed)).toBe("sh|a|k");
  });

  it("spells a sound no one-sound pair spells with the inventory's most frequent spelling", () => {
    const { fallback } = fittedPairTrigramConfigFromLanguage(englishConfig);
    expect(fallback).toEqual({ "ɜ": "e" });
    for (const { sound } of englishConfig.phonemes) {
      const { written } = writeRoot(writer, { syllables: root(sound), rand: createSeededRng(1) });
      expect(written.clean, `/${sound}/`).not.toBe("");
    }
    for (let seed = 0; seed < 20; seed++) {
      const { units } = writeRoot(writer, { syllables: root("k", "ɜ", "t"), rand: createSeededRng(seed) }).spelling.current();
      expect(units[1].selected, `seed ${seed}`).toBe("e");
    }
  });
});
