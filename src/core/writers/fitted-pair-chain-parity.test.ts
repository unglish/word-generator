/**
 * Differential parity tests comparing the factorized group-major pair-chain
 * writer against the unregistered reference oracle.
 */
import { describe, expect, it } from "vitest";
import { createGenerator, englishConfig } from "../../index.js";
import type { Phoneme, Syllable } from "../../types.js";
import { createSeededRng } from "../../utils/random.js";
import { createReferencePairChainWriter } from "../../test-support/reference-pair-chain.js";
import { TraceCollector } from "../trace.js";
import { FITTED_PAIR_BIGRAM_TABLE_VERSION, loadFittedPairBigramTable } from "./fitted-pair-bigram-data.js";
import { createFittedPairChainWriter, type MisreadPair } from "./fitted-pair-chain.js";
import type { JoinOdds } from "./fitted-pair-joins.js";
import { FITTED_PAIR_TRIGRAM_TABLE_VERSION } from "./fitted-pair-trigram-data.js";
import { configSections } from "../config-sections.js";
import { fittedPairTrigramConfig } from "./spelling-adapter.js";
import { writeRoot } from "./registry.js";

const englishWriterConfig = fittedPairTrigramConfig(configSections(englishConfig).spelling);
const fastWriter = createFittedPairChainWriter("fitted-pair-trigram", englishWriterConfig);
const refWriter = createReferencePairChainWriter("fitted-pair-trigram", englishWriterConfig);
const generator = createGenerator(englishConfig);

const phoneBySound = new Map(englishConfig.phonemes.map((p) => [p.sound, p]));
const phone = (sound: string): Phoneme => {
  const found = phoneBySound.get(sound);
  if (!found) throw new Error(`Missing phoneme /${sound}/`);
  return found;
};

const syllable = (sounds: string[], stress?: Syllable["stress"]): Syllable => ({
  onset: sounds.map(phone),
  nucleus: [],
  coda: [],
  stress,
});

function toyWriters(
  roots: string[][],
  fallback: Record<string, string> = {},
  joins?: JoinOdds,
  misread: readonly MisreadPair[] = [],
) {
  const source = loadFittedPairBigramTable().source;
  const pairs = ["", ...new Set(roots.flat())];
  const number = (key: string) => pairs.indexOf(key);
  const bigram = pairs.map(() => new Map<number, number>());
  const trigram = new Map<number, Map<number, number>>();
  const bump = (counts: Map<number, number>, next: number) => counts.set(next, (counts.get(next) ?? 0) + 1);
  for (const r of roots) {
    const chain = [0, ...r.map(number), 0];
    for (let k = 1; k < chain.length; k++) bump(bigram[chain[k - 1]], chain[k]);
    for (let k = 2; k < chain.length; k++) {
      const history = chain[k - 2] * pairs.length + chain[k - 1];
      if (!trigram.has(history)) trigram.set(history, new Map());
      bump(trigram.get(history)!, chain[k]);
    }
  }
  const flat = (counts: Map<number, number>) => [...counts].sort(([a], [b]) => a - b).flat();
  const histories = [...trigram.keys()].sort((a, b) => a - b);
  const config = {
    table: { version: FITTED_PAIR_BIGRAM_TABLE_VERSION, source, pairs, follows: bigram.map(flat) },
    trigrams: {
      version: FITTED_PAIR_TRIGRAM_TABLE_VERSION, source, pairCount: pairs.length,
      histories: histories.flatMap((history) => [Math.floor(history / pairs.length), history % pairs.length]),
      follows: histories.map((history) => flat(trigram.get(history)!)),
    },
    fallback, misread, joins,
  };
  return {
    fast: createFittedPairChainWriter("toy", config),
    ref: createReferencePairChainWriter("toy", config),
  };
}

describe("factorized pair-chain writer parity", () => {
  it("matches the reference oracle across 5,000 English roots (morphology on/off and forced syllable counts)", { timeout: 60_000 }, () => {
    const roots: Array<{ syllables: Syllable[]; seed: number; affixed: boolean }> = [];
    for (let i = 0; i < 2_000; i++) {
      const word = generator.generateWord({ seed: i, morphology: false });
      roots.push({ syllables: word.lexical!.root, seed: 10_000 + i, affixed: false });
    }
    for (let i = 0; i < 2_000; i++) {
      const word = generator.generateWord({ seed: 20_000 + i, morphology: true });
      roots.push({ syllables: word.lexical!.root, seed: 30_000 + i, affixed: true });
    }
    for (let sc = 1; sc <= 7; sc++) {
      for (let i = 0; i < 143; i++) {
        const seed = 40_000 + sc * 1_000 + i;
        const word = generator.generateWord({ seed, morphology: false, syllableCount: sc });
        roots.push({ syllables: word.lexical!.root, seed: 50_000 + sc * 1_000 + i, affixed: false });
      }
    }
    expect(roots.length).toBeGreaterThanOrEqual(5_000);

    for (let i = 0; i < roots.length; i++) {
      const { syllables, seed, affixed } = roots[i];
      const acceptsLength = () => true;
      const fastRes = writeRoot(fastWriter, { syllables, rand: createSeededRng(seed), acceptsLength, affixed });
      const refRes = writeRoot(refWriter, { syllables, rand: createSeededRng(seed), acceptsLength, affixed });
      expect(fastRes.written, `root ${i} seed ${seed}`).toEqual(refRes.written);
      expect(fastRes.spelling.current().units, `units root ${i}`).toEqual(refRes.spelling.current().units);
    }
  });

  it("matches on roots that start with /z/ behind a prefix (#487)", () => {
    const root: Syllable[] = [{ onset: [phone("z")], nucleus: [phone("ɛ")], coda: [phone("n")], stress: "ˈ" }];
    const starts = { bare: new Set<string>(), prefixed: new Set<string>() };
    for (let seed = 0; seed < 1_000; seed++) {
      for (const prefixed of [false, true]) {
        const written = [fastWriter, refWriter].map(writer => writeRoot(writer, {
          syllables: root, rand: createSeededRng(seed), acceptsLength: () => true, affixed: prefixed, prefixed,
        }).written.clean);
        expect(written[0], `seed ${seed}`).toBe(written[1]);
        starts[prefixed ? "prefixed" : "bare"].add(written[0][0]);
      }
    }
    expect([...starts.bare].sort()).toEqual(["x", "z"]);
    expect([...starts.prefixed]).toEqual(["z"]);
  });

  it("matches traced grapheme selection weights, rolls, and choices across 500 roots", { timeout: 30_000 }, () => {
    for (let i = 0; i < 500; i++) {
      const syllables = generator.generateWord({ seed: 70_000 + i, morphology: false }).lexical!.root;
      const fastTrace = new TraceCollector();
      const refTrace = new TraceCollector();
      const fastRes = writeRoot(fastWriter, {
        syllables, rand: createSeededRng(80_000 + i), trace: fastTrace, acceptsLength: () => true,
      });
      const refRes = writeRoot(refWriter, {
        syllables, rand: createSeededRng(80_000 + i), trace: refTrace, acceptsLength: () => true,
      });
      expect(fastRes.written, `seed ${i}`).toEqual(refRes.written);
      expect(fastTrace.graphemeSelections.length).toBe(refTrace.graphemeSelections.length);
      for (let d = 0; d < refTrace.graphemeSelections.length; d++) {
        const fg = fastTrace.graphemeSelections[d];
        const rg = refTrace.graphemeSelections[d];
        expect(fg.selected).toBe(rg.selected);
        expect(fg.emitted).toBe(rg.emitted);
        expect(fg.candidates).toEqual(rg.candidates);
        expect(fg.roll).toBeCloseTo(rg.roll, 12);
        expect(fg.weights.length).toBe(rg.weights.length);
        for (let k = 0; k < rg.weights.length; k++) {
          expect(fg.weights[k][0]).toBe(rg.weights[k][0]);
          expect(fg.weights[k][1]).toBeCloseTo(rg.weights[k][1], 12);
        }
      }
    }
  });

  it("matches on empty roots, standalone one-vowel words, and unsupported initial spellings", () => {
    const emptyFast = writeRoot(fastWriter, { syllables: [], rand: createSeededRng(0) });
    const emptyRef = writeRoot(refWriter, { syllables: [], rand: createSeededRng(0) });
    expect(emptyFast.written).toEqual(emptyRef.written);

    for (const sound of ["eɪ", "aɪ", "i:", "ə", "ɑ"]) {
      const oneVowel: Syllable[] = [{ onset: [], nucleus: [phone(sound)], coda: [], stress: "ˈ" }];
      for (let seed = 0; seed < 20; seed++) {
        const fastRes = writeRoot(fastWriter, { syllables: oneVowel, rand: createSeededRng(seed), acceptsLength: () => true });
        const refRes = writeRoot(refWriter, { syllables: oneVowel, rand: createSeededRng(seed), acceptsLength: () => true });
        expect(fastRes.written, `/${sound}/ seed ${seed}`).toEqual(refRes.written);
      }
    }

    for (const [seed, expected] of [[124, "foy"], [14740, "ked"], [4226, "faw"]] as const) {
      const word = generator.generateWord({ seed, syllableCount: 1, morphology: false, trace: true });
      expect(word.written.clean).toBe(expected);
      expect(word.trace!.baseSpelling!.surface).toBe(expected);
    }
  });

  it("matches join spy calls, end-only toy tables, fallbacks, and misread relaxation/errors", () => {
    const fastCalls: string[] = [];
    const refCalls: string[] = [];
    const spy = (log: string[]): JoinOdds => ({
      at: (first, second, after) => (letter, own) => {
        log.push(`${letter}|${first} ${second}|${after ? `${after.sound}:${after.vowel}` : "$"}|${own.toFixed(12)}`);
        return 0.42;
      },
    });
    const joinRoots = [
      ["ea æ", "x k s", "t t+$"], ["ea æ", "c k", "s s", "t t+$"],
      ["n n", "ea æ", "x k s+$"], ["x k s", "a æ+$"], ["k k", "s s", "a æ+$"],
    ];
    const joinFast = toyWriters(joinRoots, {}, spy(fastCalls)).fast;
    const joinRef = toyWriters(joinRoots, {}, spy(refCalls)).ref;
    const closed = (onset: string[], nucleus: string[], coda: string[]): Syllable[] =>
      [{ onset: onset.map(phone), nucleus: nucleus.map(phone), coda: coda.map(phone), stress: "ˈ" }];
    for (const syl of [closed([], ["æ"], ["k", "s", "t"]), closed(["n"], ["æ"], ["k", "s"]), closed(["k", "s"], ["æ"], [])]) {
      expect(writeRoot(joinFast, { syllables: syl, rand: createSeededRng(7) }).written)
        .toEqual(writeRoot(joinRef, { syllables: syl, rand: createSeededRng(7) }).written);
    }
    expect(fastCalls).toEqual(refCalls);

    const endOnly = toyWriters([["b b", "a æ", "ck k+$"]], { ɜ: "er" });
    expect(writeRoot(endOnly.fast, { syllables: [syllable(["b", "æ", "k"], "ˈ")], rand: createSeededRng(0) }).written)
      .toEqual(writeRoot(endOnly.ref, { syllables: [syllable(["b", "æ", "k"], "ˈ")], rand: createSeededRng(0) }).written);
    expect(() => writeRoot(endOnly.fast, { syllables: [syllable(["k", "æ", "b"], "ˈ")], rand: createSeededRng(0) }))
      .toThrow(/has no spelling for \/k\//);

    const unreachable = toyWriters(
      [["b b", "a æ", "ch k+$"], ["b b", "a æ", "k k+$"]],
      {},
      undefined,
      [
        { letters: "a", sound: "æ", before: ["k"] },
        { letters: "ch", sound: "k", before: ["e", "i", "y"], atEnd: true },
      ],
    );
    expect(writeRoot(unreachable.fast, { syllables: [syllable(["b", "æ", "k"], "ˈ")], rand: createSeededRng(0) }).written)
      .toEqual(writeRoot(unreachable.ref, { syllables: [syllable(["b", "æ", "k"], "ˈ")], rand: createSeededRng(0) }).written);

    const allBlocked = toyWriters(
      [["b b", "a æ", "k k+$"]],
      {},
      undefined,
      [{ letters: "a", sound: "æ", before: ["k"] }],
    );
    expect(() => writeRoot(allBlocked.fast, { syllables: [syllable(["b", "æ", "k"], "ˈ")], rand: createSeededRng(0) }))
      .toThrow(/has no valid spelling for \/b æ k\/ under its misread rules/);
  });

  it("handles reentrant calls from a custom RNG without corrupting scratch buffers", () => {
    const outerSyl = generator.generateWord({ seed: 101, morphology: false }).lexical!.root;
    const innerSyl = generator.generateWord({ seed: 102, morphology: false }).lexical!.root;
    const expectedInner = writeRoot(refWriter, { syllables: innerSyl, rand: createSeededRng(999) }).written.clean;
    const expectedOuter = writeRoot(refWriter, { syllables: outerSyl, rand: createSeededRng(555) }).written.clean;
    const rng = createSeededRng(555);
    let innerResult = "";
    let nested = false;
    const reentrantRand = () => {
      if (!nested) {
        nested = true;
        innerResult = writeRoot(fastWriter, { syllables: innerSyl, rand: createSeededRng(999) }).written.clean;
      }
      return rng();
    };
    const outerResult = writeRoot(fastWriter, { syllables: outerSyl, rand: reentrantRand }).written.clean;
    expect(innerResult).toBe(expectedInner);
    expect(outerResult).toBe(expectedOuter);
  });

  it("preserves literal custom fallback sounds containing spaces or end markers", () => {
    const customFallbacks: Record<string, string> = { "a ɪ": "aye", "custom+$": "aye" };
    const writers = toyWriters([["r r", "i ɪ+$"]], customFallbacks);
    const vowelTemplate = phone("æ");
    for (const sound of Object.keys(customFallbacks)) {
      const syl: Syllable = { onset: [phone("r")], nucleus: [{ ...vowelTemplate, sound }], coda: [], stress: "ˈ" };
      const fastOut = writeRoot(writers.fast, { syllables: [syl], rand: createSeededRng(10) }).written;
      const refOut = writeRoot(writers.ref, { syllables: [syl], rand: createSeededRng(10) }).written;
      expect(fastOut).toEqual(refOut);
      expect(fastOut.clean).toBe("raye");
    }

    const endKeyWriters = toyWriters([["kh k+$", "o æ+$"]], { "k+$": "kh" });
    const endKeySyl: Syllable = { onset: [{ ...phone("k"), sound: "k+$" }], nucleus: [phone("æ")], coda: [], stress: "ˈ" };
    const fastEnd = writeRoot(endKeyWriters.fast, { syllables: [endKeySyl], rand: createSeededRng(10) }).written;
    const refEnd = writeRoot(endKeyWriters.ref, { syllables: [endKeySyl], rand: createSeededRng(10) }).written;
    expect(fastEnd).toEqual(refEnd);
    expect(fastEnd.clean).toBe("kho");
  });
});
