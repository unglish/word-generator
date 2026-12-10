/**
 * The pair trigram writer (#604 W4): it runs through the public generator
 * under its own config, keeps the seam's contract, and draws whole spellings
 * at the model's probabilities. English's default writer stays `legacy`;
 * `golden-output.test.ts` keeps its output byte-identical.
 */
import { describe, expect, it } from "vitest";
import { createGenerator, englishConfig } from "../../index.js";
import type { LanguageConfig } from "../../config/language.js";
import type { Phoneme, Syllable, Word } from "../../types.js";
import { findExample, searchSeeds } from "../../test-support/find-example.js";
import { createSeededRng } from "../../utils/random.js";
import { TraceCollector } from "../trace.js";
import "./builtin.js";
import { createFittedPairBigramWriter } from "./fitted-pair-bigram.js";
import { FITTED_PAIR_BIGRAM_TABLE_VERSION, loadFittedPairBigramTable } from "./fitted-pair-bigram-data.js";
import type { ShortVowelPair } from "./fitted-pair-chain.js";
import type { JoinOdds } from "./fitted-pair-joins.js";
import { createFittedPairTrigramWriter, FITTED_PAIR_TRIGRAM_WRITER_ID } from "./fitted-pair-trigram.js";
import { FITTED_PAIR_TRIGRAM_TABLE_VERSION } from "./fitted-pair-trigram-data.js";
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

/**
 * P(w | h) smoothed up from the unigram through each level the history has,
 * lowest first, each given as [c(h, w), c(h), T(h)]:
 * (c(h, w) + T(h)·P(w | lower)) / (c(h) + T(h)).
 */
const smoothed = (unigram: number, ...levels: (readonly [number, number, number])[]): number =>
  levels.reduce((lower, [count, total, types]) => (count + types * lower) / (total + types), unigram);

/** One syllable holding `sounds`, with `stress`. */
const syllable = (sounds: string[], stress: Syllable["stress"]): Syllable =>
  ({ onset: sounds.map(phoneme), nucleus: [], coda: [], stress });

/**
 * A pair trigram writer on tables counted from `roots`, each a chain of pair
 * keys as the fit writes them, its last sound already end-keyed.
 */
function toyWriter(
  roots: string[][], fallback: Record<string, string> = {}, joins?: JoinOdds, afterShortVowel: readonly ShortVowelPair[] = [],
): Writer {
  const source = loadFittedPairBigramTable().source;
  const pairs = ["", ...new Set(roots.flat())];
  const number = (key: string) => pairs.indexOf(key);
  const bigram = pairs.map(() => new Map<number, number>());
  const trigram = new Map<number, Map<number, number>>();
  const bump = (counts: Map<number, number>, next: number) => counts.set(next, (counts.get(next) ?? 0) + 1);
  for (const root of roots) {
    const chain = [0, ...root.map(number), 0];
    for (let k = 1; k < chain.length; k++) bump(bigram[chain[k - 1]], chain[k]);
    for (let k = 2; k < chain.length; k++) {
      const history = chain[k - 2] * pairs.length + chain[k - 1];
      if (!trigram.has(history)) trigram.set(history, new Map());
      bump(trigram.get(history)!, chain[k]);
    }
  }
  const flat = (counts: Map<number, number>) => [...counts].sort(([a], [b]) => a - b).flat();
  const histories = [...trigram.keys()].sort((a, b) => a - b);
  return createFittedPairTrigramWriter({
    table: { version: FITTED_PAIR_BIGRAM_TABLE_VERSION, source, pairs, follows: bigram.map(flat) },
    trigrams: {
      version: FITTED_PAIR_TRIGRAM_TABLE_VERSION, source, pairCount: pairs.length,
      histories: histories.flatMap((history) => [Math.floor(history / pairs.length), history % pairs.length]),
      follows: histories.map((history) => flat(trigram.get(history)!)),
    },
    fallback, misread: [], afterShortVowel, joins,
  });
}

/** The draw for `sound`: its letter groups and their chances, on seed 0. */
function soundDraw(spell: Writer, syllables: Syllable[], sound: string): Record<string, number> {
  const trace = new TraceCollector();
  writeRoot(spell, { syllables, rand: createSeededRng(0), trace });
  return Object.fromEntries(trace.graphemeSelections.find((selection) => selection.phoneme === sound)!.weights);
}

/** The /k/ draw's letter groups and their chances, on seed 0. */
const kDraw = (spell: Writer, syllables: Syllable[]): Record<string, number> => soundDraw(spell, syllables, "k");

/** Expect `observed` within five standard errors of `expected` over `draws`. */
function expectShare(observed: number | undefined, expected: number, draws: number, label: string) {
  const tolerance = 5 * Math.sqrt(expected * (1 - expected) / draws);
  expect(Math.abs((observed ?? 0) - expected), `${label}: ${observed} against ${expected}`).toBeLessThanOrEqual(tolerance);
}

/** The writer's letter groups, each with the sound of every phone it spells. */
function letterGroups(word: Word): { letters: string; sounds: string[] }[] {
  const { units, phones } = word.trace!.baseSpelling!;
  const groups: { letters: string; sounds: string[] }[] = [];
  units.forEach((unit, i) => {
    const sound = phones[i].soundAtSpelling;
    if (unit.selected) groups.push({ letters: unit.selected, sounds: [sound] });
    else groups.at(-1)!.sounds.push(sound);
  });
  return groups;
}

const part = (word: Word, role: string) =>
  word.trace!.morphology?.realization?.assembledParts.find((p) => p.role === role)?.text;

/**
 * Each group of the root that the letter after it misreads, once the suffix
 * is attached: `c` for /k/ (`c`, `cc`) before e, i or y, and `c` or `sc` for
 * /s/ before a, o or u. A group the join respelled (`c` to `ck`) is read as
 * the join left it.
 */
function misreadGroups(word: Word): string[] {
  const attached = (part(word, "root") ?? word.written.clean) + (part(word, "suffix") ?? "");
  let offset = 0;
  return letterGroups(word).flatMap(({ letters, sounds }) => {
    const at = offset;
    offset += letters.length;
    if (sounds.length !== 1 || attached.slice(at, offset) !== letters) return [];
    const next = attached.slice(offset, offset + 1);
    const hard = sounds[0] === "k" && letters.endsWith("c") && /^[eiy]$/.test(next);
    const soft = sounds[0] === "s" && /^s?c$/.test(letters) && /^[aou]$/.test(next);
    return hard || soft ? [`${word.written.clean}: ${letters} /${sounds[0]}/ before ${next}`] : [];
  });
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
    };
    // Unigram, as followers: s 3, t 3, c 2, x 2, k 1, edge 5, of 16. Every letter group here is one letter,
    // so each draw's levels, lowest first, are the last letter, the last two letters, the last pair, the
    // letter before it and that pair, then the two pairs. A root's first pair has none of the last two.
    // After the edge every level reads c 2, k 1, x 2 of 5, and the edge.
    const first = (count: number) => smoothed(count / 16, [count, 5, 3], [count, 5, 3], [count, 5, 3]);
    // s after `^c`: c, ^c, c, ^ c, (edge, c) each saw s 2 of 2. After `^k`: each saw s 1 of 1.
    const sAfterC = smoothed(3 / 16, [2, 2, 1], [2, 2, 1], [2, 2, 1], [2, 2, 1], [2, 2, 1]);
    const sAfterK = smoothed(3 / 16, [1, 1, 1], [1, 1, 1], [1, 1, 1], [1, 1, 1], [1, 1, 1]);
    // t after `^x`: x, ^x, x, ^ x, (edge, x) each saw t 2 of 2.
    const tAfterX = smoothed(3 / 16, [2, 2, 1], [2, 2, 1], [2, 2, 1], [2, 2, 1], [2, 2, 1]);
    // t after `cs`: s saw t 1 and the edge 2; cs, c s and (c, s) saw t 1 and the edge 1. After `ks`: only the edge, 1.
    const tAfterCS = smoothed(3 / 16, [1, 3, 2], [1, 2, 2], [1, 3, 2], [1, 2, 2], [1, 2, 2]);
    const tAfterKS = smoothed(3 / 16, [1, 3, 2], [0, 1, 1], [1, 3, 2], [0, 1, 1], [0, 1, 1]);
    // The edge after `st`: t saw it 3 of 3; st, s t and (s, t) 1 of 1. After `xt`: xt, x t and (x, t) 2 of 2.
    const endAfterST = smoothed(5 / 16, [3, 3, 1], [1, 1, 1], [3, 3, 1], [1, 1, 1], [1, 1, 1]);
    const endAfterXT = smoothed(5 / 16, [3, 3, 1], [2, 2, 1], [3, 3, 1], [2, 2, 1], [2, 2, 1]);
    const cst = first(2) * sAfterC * tAfterCS * endAfterST;
    const kst = first(1) * sAfterK * tAfterKS * endAfterST;
    const xt = first(2) * tAfterX * endAfterXT;
    const total = cst + kst + xt;
    // A left-to-right draw would give x 2/5 = 0.4; the whole-root draw gives 0.670.
    const spell = createFittedPairTrigramWriter({ table, trigrams, fallback: {}, misread: [] });
    const trace = new TraceCollector();
    writeRoot(spell, { syllables: root("k", "s", "t"), rand: createSeededRng(0), trace });
    const firstDraw = Object.fromEntries(trace.graphemeSelections[0].weights);
    expect(firstDraw.c).toBeCloseTo(cst / total, 12);
    expect(firstDraw.k).toBeCloseTo(kst / total, 12);
    expect(firstDraw.x).toBeCloseTo(xt / total, 12);
    const draws = 20_000;
    const observed = shares(spell, root("k", "s", "t"), draws);
    expect([...observed.keys()].sort()).toEqual(["c|s|t", "k|s|t", "x||t"]);
    expectShare(observed.get("x||t"), xt / total, draws, "x t");
    expectShare(observed.get("c|s|t"), cst / total, draws, "c s t");
    expectShare(observed.get("k|s|t"), kst / total, draws, "k s t");
  });

  it("keeps the letters before the last pair in view when two pairs back never saw the next sound", () => {
    // Four roots: ch a ck, d a k, b a k, a sh for /tʃ æ k/, /d æ k/, /b æ k/, /æ ʃ/.
    const source = loadFittedPairBigramTable().source;
    const table = {
      version: FITTED_PAIR_BIGRAM_TABLE_VERSION, source,
      pairs: ["", "a æ", "k k", "b b", "ck k", "d d", "ch tʃ", "sh ʃ"],
      follows: [[1, 1, 3, 1, 5, 1, 6, 1], [2, 2, 4, 1, 7, 1], [0, 2], [1, 1], [0, 1], [1, 1], [1, 1], [0, 1]],
    };
    const trigrams = {
      version: FITTED_PAIR_TRIGRAM_TABLE_VERSION, source, pairCount: 8,
      // (edge, a) (edge, b) (edge, d) (edge, ch) (a, k) (a, ck) (a, sh) (b, a) (d, a) (ch, a)
      histories: [0, 1, 0, 3, 0, 5, 0, 6, 1, 2, 1, 4, 1, 7, 3, 1, 5, 1, 6, 1],
      follows: [[7, 1], [1, 1], [1, 1], [1, 1], [0, 2], [0, 1], [0, 1], [2, 1], [2, 1], [4, 1]],
    };
    // /ʃ æ k/: no root has `sh` before `a`, so the two-pair level never saw what follows them.
    const history = Array.from({ length: trigrams.histories.length / 2 }, (_, k) => trigrams.histories.slice(2 * k, 2 * k + 2).join(" "));
    expect(history).not.toContain("7 1");
    const shack = root("ʃ", "æ", "k");
    // The pair bigram on the same pairs draws /k/ after `a` alone, as the trigram did before it had letter levels.
    const lastPairAlone = createFittedPairBigramWriter({ table, fallback: {} });
    const withLetters = createFittedPairTrigramWriter({ table, trigrams, fallback: {}, misread: [] });

    // After `a` alone, `k` follows twice and `ck` once. After the `h` that ends a pair (`ch`, `sh`) and `a`, only `ck`
    // has followed.
    const kDraw = (spell: Writer) => {
      const trace = new TraceCollector();
      writeRoot(spell, { syllables: shack, rand: createSeededRng(0), trace });
      return Object.fromEntries(trace.graphemeSelections.find((selection) => selection.phoneme === "k")!.weights);
    };
    const backed = kDraw(lastPairAlone);
    const lettered = kDraw(withLetters);
    expect(backed.k).toBeGreaterThan(backed.ck);
    expect(lettered.ck).toBeGreaterThan(lettered.k);

    const seed = searchSeeds({ property: "a seed the letter levels respell", limit: 100 }, (candidate) =>
      spelled(withLetters, shack, candidate) !== spelled(lastPairAlone, shack, candidate) ? candidate : undefined);
    expect(spelled(withLetters, shack, seed)).toBe("sh|a|ck");
    expect(spelled(lastPairAlone, shack, seed)).toBe("sh|a|k");
  });

  it("reads a letter that continues a pair apart from the same letter written alone (#604 W5)", () => {
    // Four roots: b u ff, d u ff, n ou f, k au t. A lone `u` is followed by `ff`, the `u` that ends `ou` by `f`.
    const spell = toyWriter([["b b", "u ʌ", "ff f+$"], ["d d", "u ʌ", "ff f+$"], ["n n", "ou aʊ", "f f+$"], ["k k", "au ɔ", "t t+$"]]);
    // /k ɔ f/: two pairs back, `k au`, the letter before and `au`, `au` alone and the last two letters `a·u` each saw
    // only `t`. The last letter is the `·u` that ends a pair, which `ou` and `au` share: f 1, t 1 of 2. A lone `u` would
    // have read ff 2, f 1, t 1, and drawn `ff`. Unigram, as followers: ff 2, f 1 and the edge 4 of 16.
    const f = smoothed(1 / 16, [1, 2, 2], [0, 1, 1], [0, 1, 1], [0, 1, 1], [0, 1, 1]);
    const ff = smoothed(2 / 16, [0, 2, 2], [0, 1, 1], [0, 1, 1], [0, 1, 1], [0, 1, 1]);
    // The root ends after either. After `f`: `f`, `·uf`, `f` alone and `·u f` saw the edge 1 of 1. After `ff`: `·f`,
    // `f·f` and `ff` alone saw it 2 of 2; no root had `ff` after a `·u`.
    const fEnds = smoothed(4 / 16, [1, 1, 1], [1, 1, 1], [1, 1, 1], [1, 1, 1]);
    const ffEnds = smoothed(4 / 16, [2, 2, 1], [2, 2, 1], [2, 2, 1]);
    const draw = soundDraw(spell, [syllable(["k", "ɔ", "f"], "ˈ")], "f");
    expect(draw.f).toBeCloseTo(f * fEnds / (f * fEnds + ff * ffEnds), 12);
    expect(draw.ff).toBeCloseTo(ff * ffEnds / (f * fEnds + ff * ffEnds), 12);
    expect(draw.f).toBeGreaterThan(draw.ff);
    // /k ʌ f/: a lone `u` keeps its `ff`.
    const alone = soundDraw(spell, [syllable(["k", "ʌ", "f"], "ˈ")], "f");
    expect(alone.ff).toBeGreaterThan(alone.f);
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
  it("gives no chance to a pair the next letter would misread, and leaves every other draw as it was (#604 W5)", () => {
    // Four roots: c a, c a, c e, k e for /k æ/, /k æ/, /k ɛ/, /k ɛ/.
    const source = loadFittedPairBigramTable().source;
    const table = {
      version: FITTED_PAIR_BIGRAM_TABLE_VERSION, source,
      pairs: ["", "c k", "k k", "a æ", "e ɛ"],
      follows: [[1, 3, 2, 1], [3, 2, 4, 1], [4, 1], [0, 2], [0, 2]],
    };
    const trigrams = {
      version: FITTED_PAIR_TRIGRAM_TABLE_VERSION, source, pairCount: 5,
      // (edge, c) (edge, k) (c, a) (c, e) (k, e)
      histories: [0, 1, 0, 2, 1, 3, 1, 4, 2, 4],
      follows: [[3, 2, 4, 1], [4, 1], [0, 2], [0, 1], [0, 1]],
    };
    const plain = createFittedPairTrigramWriter({ table, trigrams, fallback: {}, misread: [] });
    const ruled = createFittedPairTrigramWriter({
      table, trigrams, fallback: {}, misread: [{ letters: "c", sound: "k", before: ["e", "i", "y"] }],
    });
    const firstDraw = (spell: Writer, syllables: Syllable[]) => {
      const trace = new TraceCollector();
      writeRoot(spell, { syllables, rand: createSeededRng(0), trace });
      return Object.fromEntries(trace.graphemeSelections[0].weights);
    };

    // /k ɛ/: the table has seen c before e, but the rule leaves only k.
    const keg = root("k", "ɛ");
    expect(firstDraw(plain, keg).c).toBeGreaterThan(0);
    expect(firstDraw(ruled, keg)).toEqual({ c: 0, k: 1 });
    const seed = searchSeeds({ property: "a seed the plain chain spells c e", limit: 100 }, (candidate) =>
      spelled(plain, keg, candidate) === "c|e" ? candidate : undefined);
    expect(spelled(ruled, keg, seed)).toBe("k|e");

    // /k æ/: nothing misreads, so the draws are the plain chain's.
    const cat = root("k", "æ");
    expect(firstDraw(ruled, cat)).toEqual(firstDraw(plain, cat));
    for (let candidate = 0; candidate < 20; candidate++) {
      expect(spelled(ruled, cat, candidate), `seed ${candidate}`).toBe(spelled(plain, cat, candidate));
    }
  });

  it("draws a root's last sound from its end key, and the same sound inside a root from its plain key (#604 W5)", () => {
    // Two roots: b a ck for /ˈb æ k/ and a c b for /ˈæ k b/. The fit keys each root's last sound with its stress and end.
    const spell = toyWriter([["b b", "a æ", "ck k+$"], ["a æ", "c k", "b b+$"]]);
    expect(kDraw(spell, [syllable(["b", "æ", "k"], "ˈ")])).toEqual({ ck: 1 });
    expect(kDraw(spell, [syllable(["æ", "k", "b"], "ˈ")])).toEqual({ c: 1 });
    for (let seed = 0; seed < 5; seed++) {
      expect(spelled(spell, [syllable(["b", "æ", "k"], "ˈ")], seed), `seed ${seed}`).toBe("b|a|ck");
      expect(spelled(spell, [syllable(["æ", "k", "b"], "ˈ")], seed), `seed ${seed}`).toBe("a|c|b");
    }
  });

  it("looks a last sound up under its own end key, the other stress's, its plain key, then the fallback (#604 W5)", () => {
    const stressedBack = [syllable(["b", "æ", "k"], "ˈ")];
    const unstressedBack = [syllable(["b", "æ", "k"], undefined)];
    const stressedEnd = ["b b", "a æ", "ck k+$"], unstressedEnd = ["b b", "a æ", "c k-$"], inside = ["b b", "a æ", "k k", "b b+$"];
    // Both end keys: each stress takes its own.
    const both = toyWriter([stressedEnd, unstressedEnd, inside]);
    expect(kDraw(both, stressedBack)).toEqual({ ck: 1 });
    expect(kDraw(both, unstressedBack)).toEqual({ c: 1 });
    // No unstressed end key: the stressed one.
    expect(kDraw(toyWriter([stressedEnd, inside]), unstressedBack)).toEqual({ ck: 1 });
    // No end key: the plain key.
    const plainOnly = toyWriter([inside]);
    expect(kDraw(plainOnly, stressedBack)).toEqual({ k: 1 });
    expect(kDraw(plainOnly, unstressedBack)).toEqual({ k: 1 });
    // No pair for /k/ at all: the fallback.
    expect(kDraw(toyWriter([["b b", "a æ", "b b+$"]], { k: "q" }), stressedBack)).toEqual({ q: 1 });
    // A two-sound pair that ends a root is looked up under the end key alone: `x` spells /k s/ only inside a root here.
    const ks = toyWriter([["a æ", "x k s", "t t+$"], ["a æ", "c k", "s s", "t t+$"], ["a æ", "c k", "s s+$"]]);
    expect(kDraw(ks, [syllable(["æ", "k", "s", "t"], "ˈ")])).toEqual({ c: expect.any(Number), x: expect.any(Number) });
    expect(kDraw(ks, [syllable(["æ", "k", "s"], "ˈ")])).toEqual({ c: 1 });
  });

  it("takes the share of one pair against two from the join odds, whatever follows, and the letters from the chain (#604 W5)", () => {
    // x then t was seen; k, s then t never was, so the chain's own odds lean hard to x. The join odds still set
    // the share of x exactly: what follows each side does not move it.
    const roots = [["x k s", "t t+$"], ["k k", "s s", "i ɪ+$"], ["c k", "s s", "i ɪ+$"]];
    const kst = [syllable(["k", "s", "t"], "ˈ")];
    const fixed = (join: number): JoinOdds => ({ at: () => () => join });
    expect(kDraw(toyWriter(roots), kst).x).toBeGreaterThan(0.8);
    for (const join of [0.1, 0.5, 0.9]) {
      const draw = kDraw(toyWriter(roots, {}, fixed(join)), kst);
      expect(draw.x).toBeCloseTo(join, 12);
      // The two one-sound pairs share the rest in the chain's own proportions.
      const own = kDraw(toyWriter(roots), kst);
      expect(draw.k / draw.c).toBeCloseTo(own.k / own.c, 9);
    }
    // Join odds that return the chain's own chance leave the draw as it was.
    expect(kDraw(toyWriter(roots, {}, { at: () => (_letter, own) => own }), kst)).toEqual(kDraw(toyWriter(roots), kst));
    // The whole-root draw follows the weights.
    const draws = 20_000;
    expectShare(shares(toyWriter(roots, {}, fixed(0.3)), kst, draws).get("x||t"), 0.3, draws, "x for /k s/");
  });

  it("reads the join odds with the last letter written, the chain's own chance and the sound after (#604 W5)", () => {
    const asked: string[] = [];
    const recording: JoinOdds = {
      at: (first, second, after) => (letter, own) => {
        asked.push(`${letter} | ${first} ${second} | ${after ? `${after.sound} ${after.vowel ? "vowel" : "consonant"}` : "$"}`);
        expect(own).toBeGreaterThan(0);
        expect(own).toBeLessThan(1);
        return 0.5;
      },
    };
    const spell = toyWriter([
      ["ea æ", "x k s", "t t+$"], ["ea æ", "c k", "s s", "t t+$"], ["n n", "ea æ", "x k s+$"], ["x k s", "a æ+$"], ["k k", "s s", "a æ+$"],
    ], {}, recording);
    /** One stressed syllable: the sound after is a vowel only when the writer sees it in a nucleus. */
    const closed = (onset: string[], nucleus: string[], coda: string[]): Syllable[] =>
      [{ onset: onset.map(phoneme), nucleus: nucleus.map(phoneme), coda: coda.map(phoneme), stress: "ˈ" }];
    for (const syllables of [closed([], ["æ"], ["k", "s", "t"]), closed(["n"], ["æ"], ["k", "s"]), closed(["k", "s"], ["æ"], [])]) {
      writeRoot(spell, { syllables, rand: createSeededRng(0) });
    }
    // The letter is the last one written, not the sound before: `a` of `ea`, `^` at the root's start.
    expect(asked).toEqual(["a | k s | t consonant", "a | k s | $", "^ | k s | æ vowel"]);
  });

  it("draws a root with no two-sound pair as the chain does without join odds (#604 W5)", () => {
    const config = fittedPairTrigramConfigFromLanguage(englishConfig);
    // The English config carries join odds for /k s/, so the roots below are drawn with them in place.
    expect(config.joins?.at("k", "s", undefined)).toBeTypeOf("function");
    const withJoins = createFittedPairTrigramWriter(config);
    const without = createFittedPairTrigramWriter({ ...config, joins: undefined });
    const cat = [syllable(["k", "æ", "t"], "ˈ")];
    for (let seed = 0; seed < 50; seed++) {
      const traces = [new TraceCollector(), new TraceCollector()];
      const spelledWith = writeRoot(withJoins, { syllables: cat, rand: createSeededRng(seed), trace: traces[0] }).written.clean;
      expect(spelledWith).toBe(writeRoot(without, { syllables: cat, rand: createSeededRng(seed), trace: traces[1] }).written.clean);
      expect(traces[0].graphemeSelections.map((selection) => selection.weights))
        .toEqual(traces[1].graphemeSelections.map((selection) => selection.weights));
    }
  });

  it("takes the misread pairs from the language's hard-letter and letter-context rules (#604 W5)", () => {
    const { misread } = fittedPairTrigramConfigFromLanguage(englishConfig);
    const hard = misread.filter((pair) => pair.sound === "k");
    expect(hard.map((pair) => pair.letters)).toContain("c");
    expect(hard.map((pair) => pair.letters)).toContain("cc");
    for (const pair of hard) {
      expect(pair.letters.endsWith("c"), pair.letters).toBe(true);
      expect(pair.before).toEqual(["e", "i", "y"]);
    }
    expect(misread.filter((pair) => pair.sound !== "k")).toEqual([
      { letters: "sc", sound: "s", before: ["a", "o", "u"] },
      { letters: "c", sound: "s", before: ["a", "o", "u"] },
    ]);
  });

  it("gives a pair that follows only a short vowel letter no chance elsewhere, and leaves every other draw as it was (#604 W5)", () => {
    // ee then ck, at the root's end and inside it, as the tables could hold it; a then ck as English writes it.
    const roots = [
      ["s s", "ee i:", "ck k+$"], ["s s", "ee i:", "k k+$"], ["s s", "ee i:", "ck k", "t t+$"], ["s s", "ee i:", "k k", "t t+$"],
      ["b b", "a æ", "ck k+$"], ["b b", "a æ", "k k+$"],
    ];
    const rule: ShortVowelPair = { letters: "ck", sound: "k", vowels: ["æ"] };
    const plain = toyWriter(roots);
    const ruled = toyWriter(roots, {}, undefined, [rule]);
    for (const sounds of [["s", "i:", "k"], ["s", "i:", "k", "t"]]) {
      const seek = [syllable(sounds, "ˈ")];
      expect(kDraw(plain, seek).ck, sounds.join(" ")).toBeGreaterThan(0);
      expect(kDraw(ruled, seek), sounds.join(" ")).toEqual({ ck: 0, k: 1 });
    }
    // /b æ k/: `a` spells a short vowel in one letter, so the draws are the plain chain's.
    const back = [syllable(["b", "æ", "k"], "ˈ")];
    expect(kDraw(ruled, back)).toEqual(kDraw(plain, back));
    for (let seed = 0; seed < 20; seed++) expect(spelled(ruled, back, seed), `seed ${seed}`).toBe(spelled(plain, back, seed));
    // A vowel the rule does not name bars `ck` after `a` too.
    expect(kDraw(toyWriter(roots, {}, undefined, [{ ...rule, vowels: ["ɪ"] }]), back)).toEqual({ ck: 0, k: 1 });
  });

  it("takes the pairs that follow only a short vowel letter from the language's hard-letter rules (#604 W5)", () => {
    const [hardC] = englishConfig.writtenFormConstraints!.hardLetters!;
    expect(fittedPairTrigramConfigFromLanguage(englishConfig).afterShortVowel)
      .toEqual([{ letters: hardC.afterShortVowel, sound: hardC.phoneme, vowels: hardC.shortVowels }]);
    const lenient: LanguageConfig = {
      ...englishConfig,
      writtenFormConstraints: { ...englishConfig.writtenFormConstraints, hardLetters: [{ ...hardC, onlyAfterShortVowel: false }] },
    };
    expect(fittedPairTrigramConfigFromLanguage(lenient).afterShortVowel).toEqual([]);

    // Through the generator, every `ck` for /k/ follows one letter spelling one of the rule's short vowels.
    const words = Array.from({ length: 3_000 }, (_, k) => generator.generateWord({ seed: 3_604_000 + k, trace: true }));
    const strays = words.flatMap((word) => letterGroups(word).flatMap((group, i, groups) => {
      const before = groups[i - 1];
      const follows = before?.letters.length === 1 && before.sounds.length === 1 && hardC.shortVowels.includes(before.sounds[0]);
      return group.letters === "ck" && group.sounds.join(" ") === "k" && !follows ? [`${word.written.clean}: ck after ${before?.letters}`] : [];
    }));
    expect(strays).toEqual([]);
  });

  it("writes no c the letter after it misreads, in the root or before a suffix (#604 W5)", () => {
    const firstSeed = 3_604_000;
    const words = Array.from({ length: 3_000 }, (_, k) => generator.generateWord({ seed: firstSeed + k, trace: true }));
    expect(words.flatMap(misreadGroups)).toEqual([]);

    // The join respells a root-final c for /k/ before an e, i or y suffix that the writer left.
    const { word } = findExample((w) => {
      const last = letterGroups(w).at(-1);
      return last?.letters === "c" && last.sounds[0] === "k" && /^[eiy]/.test(part(w, "suffix") ?? "");
    }, { property: "a root-final c for /k/ before an e, i or y suffix", generator, limit: 3_000, firstSeed });
    expect(part(word, "root")).toMatch(/c?k$/);
    expect(misreadGroups(word)).toEqual([]);
  });
});
