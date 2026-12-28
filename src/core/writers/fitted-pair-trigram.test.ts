/**
 * The pair trigram writer (#604 W4): it runs through the public generator
 * under its own config, keeps the seam's contract, and draws whole spellings
 * at the model's probabilities. It is English's writer (#604 W6), and
 * `golden-output.test.ts` records its output.
 */
import { describe, expect, it } from "vitest";
import { createGenerator, englishConfig, generateWord } from "../../index.js";
import type { LanguageConfig, WrittenFormConstraints } from "../../config/language.js";
import type { Phoneme, Syllable, Word } from "../../types.js";
import { findExample, searchSeeds } from "../../test-support/find-example.js";
import { createSeededRng } from "../../utils/random.js";
import { TraceCollector } from "../trace.js";
import "./builtin.js";
import { FITTED_PAIR_BIGRAM_TABLE_VERSION } from "./fitted-pair-bigram-data.js";
import { initialSpellingPolicy } from "./initial-spelling.js";
import type { MisreadPair } from "./fitted-pair-chain.js";
import type { JoinOdds } from "./fitted-pair-joins.js";
import { DEFAULT_WRITER_ID, FITTED_PAIR_TRIGRAM_WRITER_ID } from "../../config/builtin-ids.js";
import { createFittedPairTrigramWriter } from "./fitted-pair-trigram.js";
import { FITTED_PAIR_TRIGRAM_TABLE_VERSION } from "./fitted-pair-trigram-data.js";
import { configSections } from "../config-sections.js";
import { fittedPairTrigramConfig } from "./spelling-adapter.js";
import { createWriter, writeRoot, type Writer } from "./registry.js";

/** The writer's config: English, which names this writer and has no pipeline stage that respells what it wrote. */
const trigramConfig: LanguageConfig = englishConfig;
const generator = createGenerator(trigramConfig);
const writer = createWriter(configSections(trigramConfig).spelling);

const phonemes = new Map(englishConfig.phonology.phonemes.map((phoneme) => [phoneme.sound, phoneme]));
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

/** Single-sound spellings for `target` present in the fitted bigram table, longest first. */
function fittedFormsForSound(target: string, exclude?: string): string[] {
  const forms = new Set<string>();
  for (const entry of englishConfig.spelling.fittedSpellings.bigrams.pairs.slice(1)) {
    const parts = entry.split(" ");
    if (parts.length !== 2) continue;
    const [letters, sound] = parts;
    if (sound.replace(/[+-]\$$/, "") === target && letters !== exclude) forms.add(letters);
  }
  return [...forms].sort((a, b) => b.length - a.length || a.localeCompare(b));
}

/**
 * A pair trigram writer on tables counted from `roots`, each a chain of pair
 * keys as the fit writes them, its last sound already end-keyed.
 */
function toyWriter(
  roots: string[][],
  fallback: Record<string, string> = {},
  joins?: JoinOdds,
  misread: readonly MisreadPair[] = [],
): Writer {
  const { source } = englishConfig.spelling.fittedSpellings.bigrams;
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
    fallback, misread, joins,
  });
}

/** The /k/ draw's letter groups and their chances, on seed 0. */
function kDraw(spell: Writer, syllables: Syllable[]): Record<string, number> {
  const trace = new TraceCollector();
  writeRoot(spell, { syllables, rand: createSeededRng(0), trace });
  return Object.fromEntries(trace.graphemeSelections.find((selection) => selection.phoneme === "k")!.weights);
}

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
 * Each one-sound group of the root with the letter after it once the suffix
 * is attached, empty at the end of the word. A group the join respelled (`c`
 * to `ck`) is left out. A final sound the suffix changed counts as it sounds in
 * the word: the `c` of *criticism* is /s/.
 */
function groupSites(word: Word): { letters: string; sound: string; next: string; atRootEnd: boolean }[] {
  const rootText = part(word, "root") ?? word.written.clean;
  const attached = rootText + (part(word, "suffix") ?? "");
  const change = word.trace!.morphology?.alternations?.find((a) => a.boundary === "root-suffix" && a.soundAfter);
  let offset = 0;
  return letterGroups(word).flatMap(({ letters, sounds }) => {
    const at = offset;
    offset += letters.length;
    const atRootEnd = offset === rootText.length;
    if (sounds.length !== 1 || attached.slice(at, offset) !== letters) return [];
    const sound = atRootEnd && change?.soundBefore === sounds[0] ? change.soundAfter! : sounds[0];
    return [{ letters, sound, next: attached.slice(offset, offset + 1), atRootEnd }];
  });
}

/**
 * Each group of the root that the letter after it misreads: `c` for /k/
 * (`c`, `cc`) before e, i or y, `ch` for /k/ before e, i, y or at root end
 * (#536), `c` or `sc` for /s/ before a, o or u, `g` or `gg` for /dʒ/ or
 * /ʒ/ before anything but e, i or y (#504), and `u` or `qu` for /w/ before
 * u (#686).
 */
function misreadGroups(word: Word): string[] {
  return groupSites(word).flatMap(({ letters, sound, next, atRootEnd }) => {
    const hard = sound === "k" && letters.endsWith("c") && /^[eiy]$/.test(next);
    const hardCh = sound === "k" && letters === "ch" && (atRootEnd || /^[eiy]$/.test(next));
    const soft = sound === "s" && /^s?c$/.test(letters) && /^[aou]$/.test(next);
    const softG = (sound === "dʒ" || sound === "ʒ") && /^g+$/.test(letters) && !/^[eiy]$/.test(next);
    const doubleU = sound === "w" && /^q?u$/.test(letters) && next === "u";
    return hard || hardCh || soft || softG || doubleU
      ? [`${word.written.clean}: ${letters} /${sound}/ before ${atRootEnd ? "root end" : next || "the end"}`]
      : [];
  });
}

const isVowelRun = ({ letters }: MisreadPair): boolean => /^[aeiou]{2,}$/.test(letters);
/** A rule the adapter reads from the table: a vowel run, a tripled consonant, or a vowel letter before a closing group. */
const isUnseenRun = (pair: MisreadPair): boolean => isVowelRun(pair)
  || pair.before.length > 0 && pair.before.every((start) => start.length > 1 || start === "x" || pair.letters.endsWith(start + start));

describe("pair trigram writer (#604 W4)", () => {
  it("is English's writer and the default for a config that names none", () => {
    expect(englishConfig.spelling.writer).toBe(FITTED_PAIR_TRIGRAM_WRITER_ID);
    expect(generateWord({ seed: 604_401, trace: true }).trace?.writer).toBe(FITTED_PAIR_TRIGRAM_WRITER_ID);
    expect(DEFAULT_WRITER_ID).toBe(FITTED_PAIR_TRIGRAM_WRITER_ID);
  });

  it("gives the same words for the same seed", () => {
    const again = createGenerator(trigramConfig);
    for (let seed = 0; seed < 50; seed++) {
      expect(again.generateWord({ seed, trace: true }), `seed ${seed}`).toEqual(generator.generateWord({ seed, trace: true }));
    }
  });

  it.each([
    [124, "ph", "foy", "fɔɪ"],
    [14740, "kh", "ked", "kʰɛd"],
    [4226, "pf", "faw", "fɔ"],
  ] as const)("limits unsupported initial spellings at seed %i (%s)", (seed, _initial, clean, pronunciation) => {
    const options = { seed, syllableCount: 1, morphology: false };
    const word = generateWord({ ...options, trace: true });
    expect(word.written.clean).toBe(clean);
    expect(word.pronunciation).toBe(pronunciation);
    expect(word.trace!.graphemeSelections[0].emitted).toBe(clean[0]);
    expect(word.trace!.baseSpelling!.surface).toBe(clean);
    expect(generateWord(options).written).toEqual(word.written);
  });

  // Dictionary shares by root length (#619): "ph" starts long roots, "gn" starts short ones.
  it.each([
    ["ph", "f", 1, 7 / 222],
    ["kh", "k", 1, 1 / 290],
    ["kh", "k", 2, 2 / 1719],
    ["gn", "n", 2, 3 / 444],
  ] as const)("holds %s for a starting %s to its share of roots at %i syllables", (letters, sound, syllableCount, most) => {
    const alone = new Set(englishConfig.spelling.fittedSpellings.bigrams.pairs.filter(pair => pair.endsWith(` ${sound}`)).map(pair => pair.split(" ")[0]));
    let checked = 0;
    for (let seed = 0; seed < 1_500; seed++) {
      const first = generator.generateWord({ seed, syllableCount, morphology: false, trace: true }).trace!.graphemeSelections[0];
      if (first?.phoneme !== sound) continue;
      const weights = first.weights.filter(([form]) => alone.has(form));
      const total = weights.reduce((sum, [, weight]) => sum + weight, 0);
      const share = weights.filter(([form]) => form === letters).reduce((sum, [, weight]) => sum + weight, 0) / total;
      expect(share, `seed ${seed}`).toBeLessThanOrEqual(most + 1e-9);
      checked++;
    }
    expect(checked).toBeGreaterThan(20);
  });

  it("gives none of a capped kh's share to ch (#619)", () => {
    const { bigrams: table, trigrams } = englishConfig.spelling.fittedSpellings;
    const singles = ["kh k", "ch k", "c k", "k k"].map(pair => table.pairs.indexOf(pair));
    const policy = initialSpellingPolicy(table, trigrams, [
      { letters: "kh", sound: "k", avoid: ["ch"], mostShare: { oneSyllable: 0.1 } },
    ]);
    const weights = Float64Array.of(4, 1, 3, 2);
    policy.limitByLength(true, singles, weights, 10);
    expect([...weights].map(weight => +weight.toFixed(9))).toEqual([1, 1, 4.8, 3.2]);
    policy.limitByLength(false, singles, weights, 10);
    expect(weights[0]).toBe(1);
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
    const { source } = englishConfig.spelling.fittedSpellings.bigrams;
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

  it("uses the configured fallback when the table lacks a one-sound pair", () => {
    const { fallback } = fittedPairTrigramConfig(configSections(englishConfig).spelling);
    expect(fallback).toEqual({ "ɜ": "e" });
    for (const { sound } of englishConfig.phonology.phonemes) {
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
    const { source } = englishConfig.spelling.fittedSpellings.bigrams;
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
    const config = fittedPairTrigramConfig(configSections(englishConfig).spelling);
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

  it("takes the misread pairs from the language's hard-letter and letter-context rules (#604 W5, #536)", () => {
    const { misread } = fittedPairTrigramConfig(configSections(englishConfig).spelling);
    const kRules = misread.filter((pair) => pair.sound === "k" && !isUnseenRun(pair));
    const cRules = kRules.filter((pair) => !["ch", "x"].includes(pair.letters) && !pair.letters.startsWith("qu"));
    expect(cRules.map((pair) => pair.letters)).toContain("c");
    expect(cRules.map((pair) => pair.letters)).toContain("cc");
    for (const pair of cRules) {
      expect(pair.letters.endsWith("c"), pair.letters).toBe(true);
      expect(pair.before).toEqual(["e", "i", "y"]);
    }
    expect(kRules.filter((pair) => pair.letters === "ch")).toEqual([
      { letters: "ch", sound: "k", before: ["e", "i", "y"], atEnd: true },
    ]);
    expect(kRules.filter((pair) => pair.letters === "x")).toEqual([
      { letters: "x", sound: "k", before: ["s"], exceptBeforeSounds: ["s", "ʃ"], atEnd: true },
    ]);
    expect(kRules.filter((pair) => pair.letters.startsWith("qu"))).toEqual([
      { letters: "que", sound: "k", before: [], beforeSounds: ["j"] },
      { letters: "qu", sound: "k", before: [], beforeSounds: ["j"] },
      { letters: "qu", sound: "k", before: ["u"] },
    ]);
    expect(misread.filter((pair) => pair.sound !== "k" && !isUnseenRun(pair))).toEqual([
      { letters: "sc", sound: "s", before: ["a", "o", "u"] },
      { letters: "c", sound: "s", before: ["a", "o", "u"] },
      { letters: "gg", sound: "dʒ", before: [..."abcdfghjklmnopqrstuvwxz"] },
      { letters: "g", sound: "dʒ", before: [..."abcdfghjklmnopqrstuvwxz"] },
      { letters: "g", sound: "ʒ", before: [..."abcdfghjklmnopqrstuvwxz"] },
      { letters: "x", sound: "z", before: [..."abcdfghijklmnopqrstuvwxz"] },
      { letters: "x", sound: "g", before: [], exceptBeforeSounds: ["z", "ʒ"], atEnd: true },
      { letters: "x", sound: "k ʃ", before: [], exceptBeforeSounds: ["u"], atEnd: true },
      { letters: "qu", sound: "w", before: ["u"] },
      { letters: "u", sound: "w", before: ["u"] },
      { letters: "u", sound: "j", before: ["u"] },
      { letters: "y", sound: "j", before: [], afterConsonantBefore: ["u", "ʊ", "ɚ"] },
      { letters: "u", sound: "j u", before: [], beforeLast: [..."bcdfghjklmnpqstvwxz"] },
    ]);
  });

  it("bars only letter runs that no fitted root writes (#685, #674, #517)", () => {
    const table = englishConfig.spelling.fittedSpellings.bigrams;
    const runs = fittedPairTrigramConfig(configSections(englishConfig).spelling).misread.filter(isUnseenRun);
    for (const { letters, sound, before } of runs) {
      const followers = table.follows[table.pairs.indexOf(`${letters} ${sound}`)]
        .filter((_, i) => i % 2 === 0).map((pair) => table.pairs[pair]);
      for (const start of before) {
        expect(followers.filter((pair) => pair.startsWith(start)), `${letters} /${sound}/ before ${start}`).toEqual([]);
      }
    }
    const barred = (letters: string, sound: string) =>
      runs.find((pair) => pair.letters === letters && pair.sound === sound)?.before ?? [];
    // sequoia writes oi before a. No root writes it before o, or before au.
    expect(barred("oi", "ɔɪ")).not.toContain("a");
    expect(barred("oi", "ɔɪ")).toEqual(expect.arrayContaining(["o", "au"]));
    // tutti and controller double after a long vowel. No root writes yummy for "YOO-mee" or tax for "tayks".
    expect(barred("u", "u")).toContain("mm");
    expect(barred("u", "u")).not.toContain("tt");
    expect(barred("o", "əʊ")).not.toContain("ll");
    expect(barred("a", "eɪ")).toContain("x");
    expect(barred("ll", "l")).toEqual(["l"]);
    expect(barred("l", "l")).toEqual(["ll"]);
  });

  it.each([
    { word: "HOL-ul", syllables: [syllable(["h", "ɑ"], "ˈ"), syllable(["l", "ə", "l"], undefined)], misread: /([^aeiou])\1\1/ },
    { word: "YOO-mee", syllables: [syllable(["j", "u"], "ˈ"), syllable(["m", "i:"], undefined)], misread: /(?<!o)umm/ },
    { word: "TAYKS", syllables: root("t", "eɪ", "k", "s"), misread: /ax/ },
  ])("spells $word without letters that misread (#674, #517, #671)", ({ syllables, misread }) => {
    const unruled = createFittedPairTrigramWriter({ ...fittedPairTrigramConfig(configSections(englishConfig).spelling), misread: [] });
    const misreads = (spell: Writer) => Array.from({ length: 2_000 }, (_, seed) =>
      writeRoot(spell, { syllables, rand: createSeededRng(seed) }).written.clean).filter((spelling) => misread.test(spelling));
    expect(misreads(unruled).length).toBeGreaterThan(0);
    expect(misreads(writer)).toEqual([]);
  });

  it("never spells \"uh-l\" as le after r, and still does after b, g and t", () => {
    const spellings = (...onset: string[]) => Array.from({ length: 2_000 }, (_, seed) => writeRoot(writer, {
      syllables: [syllable(["f", "əʊ"], "ˈ"), syllable([...onset, "ə", "l", "d"], undefined)], rand: createSeededRng(seed),
    }).written.clean);
    for (const onset of [["g", "r"], ["t", "r"], ["r"]]) {
      expect(spellings(...onset).filter((spelling) => spelling.includes("rle")), onset.join("")).toEqual([]);
    }
    for (const stop of ["b", "g", "t"]) {
      expect(spellings(stop).filter((spelling) => spelling.endsWith(`${stop}led`)).length, stop).toBeGreaterThan(0);
    }
    // These seeds gave darthrleding, urveinrlemest, ulatrled and tanastrled.
    for (const seed of [31909, 46435, 50464, 69165]) expect(generateWord({ seed }).written.clean).not.toMatch(/rle/);
  });

  it("matches a misread against the whole start of the next spelling, not its first letter alone", () => {
    const roots = [["b b", "ou aʊ", "e ə+$"], ["b b", "ou aʊ", "ea ə+$"], ["b b", "ow aʊ", "ea ə+$"]];
    const ruled = toyWriter(roots, {}, undefined, [{ letters: "ou", sound: "aʊ", before: ["ea"] }]);
    const forms = new Set(Array.from({ length: 60 }, (_, seed) => spelled(ruled, root("b", "aʊ", "ə"), seed)));
    expect(forms).toContain("b|ou|e");
    expect(forms).toContain("b|ow|ea");
    expect(forms).not.toContain("b|ou|ea");
  });

  it("blocks a pair marked with atEnd at the end of stressed, unstressed, and plain-keyed roots without stranding (#536)", () => {
    const rule: MisreadPair[] = [{ letters: "ch", sound: "k", before: ["e", "i", "y"], atEnd: true }];
    const roots = [
      ["b b", "a æ", "ch k+$"], ["b b", "a æ", "k k+$"],
      ["b b", "a æ", "ch k-$"], ["b b", "a æ", "k k-$"],
      ["ch k", "a æ", "r r+$"], ["k k", "a æ", "r r+$"],
    ];
    const ruled = toyWriter(roots, {}, undefined, rule);
    const stressedBack = [syllable(["b", "æ", "k"], "ˈ")];
    const unstressedBack = [syllable(["b", "æ", "k"], undefined)];
    expect(kDraw(ruled, stressedBack)).toEqual({ ch: 0, k: 1 });
    expect(kDraw(ruled, unstressedBack)).toEqual({ ch: 0, k: 1 });

    // Plain-keyed fallback end still honors atEnd when end-keyed rows are absent.
    const plainFallback = toyWriter([["b b", "a æ", "ch k", "t t+$"], ["b b", "a æ", "k k", "t t+$"]], {}, undefined, rule);
    expect(kDraw(plainFallback, stressedBack)).toEqual({ ch: 0, k: 1 });

    // Allowed before `a` inside a root.
    const kar = [syllable(["k", "æ", "r"], "ˈ")];
    expect(kDraw(ruled, kar).ch).toBeGreaterThan(0);

    // Degenerate table whose only ending is blocked falls back gracefully without NaN.
    const onlyBlocked = toyWriter([["b b", "a æ", "ch k+$"]], {}, undefined, rule);
    expect(kDraw(onlyBlocked, stressedBack)).toEqual({ ch: 1 });
    expect(spelled(onlyBlocked, stressedBack, 0)).toBe("b|a|ch");

    // Allowed ending `k` exists at the end slot, but preceding `a` blocks it; relax atEnd instead of dividing by 0.
    const unreachableAllowed = toyWriter(
      [["b b", "a æ", "ch k+$"], ["b b", "a æ", "k k+$"]],
      {},
      undefined,
      [{ letters: "a", sound: "æ", before: ["k"] }, ...rule],
    );
    expect(kDraw(unreachableAllowed, stressedBack)).toEqual({ ch: 1, k: 0 });
    expect(spelled(unreachableAllowed, stressedBack, 0)).toBe("b|a|ch");
    const unitTrace = new TraceCollector();
    writeRoot(unreachableAllowed, { syllables: stressedBack, rand: createSeededRng(0), trace: unitTrace });
    const unitSelections = unitTrace.graphemeSelections;
    expect(unitSelections).toHaveLength(3);
    expect(unitSelections.every((s) => Number.isFinite(s.roll) && s.weights.every(([, w]) => Number.isFinite(w)))).toBe(true);

    // When pairwise misread rules alone block every path, fail loudly instead of emitting NaN weights.
    const allBlocked = toyWriter(
      [["b b", "a æ", "k k+$"]],
      {},
      undefined,
      [{ letters: "a", sound: "æ", before: ["k"] }],
    );
    expect(() => writeRoot(allBlocked, { syllables: stressedBack, rand: createSeededRng(0) }))
      .toThrow(/has no valid spelling for \/b æ k\/ under its misread rules/);
  });

  it("relaxes atEnd without NaN weights through createGenerator when preceding misread rules block all allowed endings (#536)", () => {
    const kFormsNonK = fittedFormsForSound("k", "k");
    const eiForms = fittedFormsForSound("eɪ");
    const constrained = createGenerator({
      ...englishConfig,
      spelling: {
        ...englishConfig.spelling,
        writtenFormConstraints: {
          ...englishConfig.spelling.writtenFormConstraints,
          letterContexts: [
            { name: "ban-ei-before-k", phoneme: "eɪ", forms: eiForms, hardBefore: ["k"] },
            { name: "only-k-at-end", phoneme: "k", forms: kFormsNonK, hardBefore: [], atRootEnd: true },
          ],
        },
      },
    });
    const word = constrained.generateWord({ seed: 53, trace: true });
    expect(word.pronunciation).toBe("reɪkt");
    const selections = word.trace!.graphemeSelections;
    expect(selections).toHaveLength(3);
    expect(selections.every((s) => Number.isFinite(s.roll) && s.weights.every(([, w]) => Number.isFinite(w)))).toBe(true);
    const endWeights = Object.fromEntries(selections[2].weights);
    expect(endWeights.k).toBe(0);
    expect(endWeights[selections[2].selected]).toBeGreaterThan(0);
    expect(kFormsNonK).toContain(selections[2].selected);
  });

  it("throws a descriptive error when misread rules leave no valid spelling through createGenerator (#536)", () => {
    const eiForms = fittedFormsForSound("eɪ");
    const allBlocked = createGenerator({
      ...englishConfig,
      spelling: {
        ...englishConfig.spelling,
        writtenFormConstraints: {
          ...englishConfig.spelling.writtenFormConstraints,
          letterContexts: [
            { name: "ban-ei-before-all", phoneme: "eɪ", forms: eiForms, hardBefore: [..."abcdefghijklmnopqrstuvwxyz"] },
          ],
        },
      },
    });
    expect(() => allBlocked.generateWord({ seed: 53, trace: true }))
      .toThrow(/has no valid spelling for \/r eɪ k\/ under its misread rules/);
  });

  it("spells /w/ before an oo vowel without doubling the u, and keeps u elsewhere (#686)", () => {
    const config = { ...englishConfig, spelling: { ...englishConfig.spelling, writtenFormConstraints: {
      ...englishConfig.spelling.writtenFormConstraints,
      letterContexts: englishConfig.spelling.writtenFormConstraints!.letterContexts!.filter(({ phoneme }) => phoneme !== "w"),
    } } };
    const unruled = createGenerator(config);
    const doubled = searchSeeds({ property: "a doubled u for /w/ without the rule", limit: 8_000 }, (seed) => {
      const word = unruled.generateWord({ seed, trace: true });
      return misreadGroups(word).length > 0 ? { seed, word } : undefined;
    });
    const fixed = generator.generateWord({ seed: doubled.seed, trace: true });
    expect(fixed.pronunciation).toBe(doubled.word.pronunciation);
    expect(misreadGroups(fixed)).toEqual([]);
    const quick = searchSeeds({ property: "u for /w/ before another vowel letter", limit: 2_000 }, (seed) =>
      groupSites(generator.generateWord({ seed, trace: true })).find(({ letters, sound }) => letters === "u" && sound === "w"));
    expect(quick.next).not.toBe("u");
  });

  it("spells the k of /kju/ with qu only where the vowel ends the root, as in queue", () => {
    const spellings = (...sounds: string[]) => Array.from({ length: 2_000 }, (_, seed) =>
      writeRoot(writer, { syllables: root(...sounds), rand: createSeededRng(seed) }).written.clean);
    expect(spellings("k", "j", "u")).toContain("queue");
    expect(spellings("k", "j", "u", "t").filter((form) => form.includes("qu"))).toEqual([]);
    expect(spellings("k", "j", "u").filter((form) => form.includes("quu"))).toEqual([]);
    expect(spellings("l", "ɪ", "k", "ɚ").some((form) => form.includes("qu"))).toBe(true);
  });

  it("spells /j/ with y before \"oo\" and \"ur\" at the root's start and after a vowel, not after a consonant", () => {
    const syl = (onset: string[], nucleus: string, coda: string[] = []): Syllable =>
      ({ onset: onset.map(phoneme), nucleus: [phoneme(nucleus)], coda: coda.map(phoneme), stress: "ˈ" });
    /** The letters 1,000 seeds write for the root's /j/. */
    const y = (...syllables: Syllable[]) => {
      const at = syllables.flatMap(({ onset, nucleus, coda }) => [...onset, ...nucleus, ...coda]).findIndex(({ sound }) => sound === "j");
      return [...shares(writer, syllables, 1_000).keys()].map((key) => key.split("|")[at]);
    };
    for (const vowel of ["u", "ɚ"]) {
      expect(y(syl(["j"], vowel, ["θ"])), vowel).toContain("y");
      expect(y(syl(["b"], "eɪ"), syl(["j"], vowel)), vowel).toContain("y");
      expect(y(syl(["k", "j"], vowel, ["s"])), vowel).not.toContain("y");
      expect(y(syl(["b"], "æ", ["n"]), syl(["j"], vowel)), vowel).not.toContain("y");
    }
    // canyon and backyard keep theirs.
    expect(y(syl(["k"], "æ", ["n"]), syl(["j"], "ə", ["n"]))).toContain("y");
    expect(y(syl(["b"], "æ", ["k"]), syl(["j"], "ɑ", ["r", "d"]))).toContain("y");
  });

  it("writes no uu for the start of /ju/", () => {
    const spellings = [...shares(writer, root("s", "k", "j", "u", "t"), 2_000).keys()].map((key) => key.split("|").join(""));
    expect(spellings.filter((form) => form.includes("uu"))).toEqual([]);
  });

  it("adds a silent e after /ju/ and a last consonant, as in tube, but not before r", () => {
    const spellings = (...sounds: string[]) => Array.from({ length: 2_000 }, (_, seed) =>
      writeRoot(writer, { syllables: root(...sounds), rand: createSeededRng(seed) }).written.clean);
    const tube = spellings("t", "j", "u", "b");
    expect(tube).toContain("tube");
    expect(tube).not.toContain("tub");
    expect(spellings("f", "j", "u", "r")).toContain("fur");
  });

  it("spells the k of /kjɚ/ with cc, as in accurate, and never its y sound with c", () => {
    const spellings = [...shares(writer, root("æ", "k", "j", "ɚ", "ə", "t"), 2000).keys()].map((key) => key.split("|"));
    expect(spellings.some(([, k, y]) => k === "cc" && y === "u")).toBe(true);
    expect(spellings.filter(([, , y]) => y === "c")).toEqual([]);
  });

  it("spells k, g and \"ksh\" with x only where English reads it so", () => {
    const withX = (...sounds: string[]) => [...shares(writer, root(...sounds), 2_000).keys()].filter((key) => key.split("|").includes("x"));
    // exceed, anxious, exhibit and sexual
    expect(withX("ɪ", "k", "s", "i:", "d")).toContain("e|x|c|ee|d");
    expect(withX("æ", "ŋ", "k", "ʃ", "ə", "s")).toContain("a|n|x|i|ou|s");
    expect(withX("ɪ", "g", "z", "ɪ", "b", "ɪ", "t")).toContain("e|x|h|i|b|i|t");
    expect(withX("s", "ɛ", "k", "ʃ", "u", "ə", "l")).not.toEqual([]);
    // extudes, exeptance, dexon and tenxth
    expect(withX("ɛ", "k", "t", "u", "d")).toEqual([]);
    expect(withX("ɛ", "g", "ɛ", "p", "t")).toEqual([]);
    expect(withX("ɛ", "k", "ɪ", "k")).toEqual([]);
    expect(withX("t", "ɛ", "ŋ", "k", "θ")).toEqual([]);
    expect(withX("d", "ɛ", "k", "ʃ", "ə", "n").filter((key) => !key.includes("x|i"))).toEqual([]);
  });

  it("starts a root with x for /z/ only before e or y, and never after a prefix (#487)", () => {
    const starts = (sounds: string[], prefixed: boolean) => new Set(Array.from({ length: 1_000 }, (_, seed) =>
      writeRoot(writer, { syllables: root(...sounds), rand: createSeededRng(seed), affixed: prefixed, prefixed }).written.clean.slice(0, 2)));
    const starting = (forms: Set<string>) => [...forms].filter((form) => form.startsWith("x"));
    expect(starting(starts(["z", "ʌ", "m", "p"], false))).toEqual([]);
    // xenon and xerox start this way, but overxerox would read as "oh-ver-KSEER-oks".
    expect(starting(starts(["z", "ɛ", "n"], false))).toEqual(["xe"]);
    expect(starting(starts(["z", "ɛ", "n"], true))).toEqual([]);
  });

  it("keeps a word-start spelling from a root of one sound after a prefix, and throws when no other is left", () => {
    const spellings = (wordStartOnly: WrittenFormConstraints["wordStartOnly"], prefixed: boolean, ...sounds: string[]) => {
      const constraints = { ...englishConfig.spelling.writtenFormConstraints, wordStartOnly };
      const spell = createWriter(configSections({ ...englishConfig, spelling: { ...englishConfig.spelling, writtenFormConstraints: constraints } }).spelling);
      return Array.from({ length: 200 }, (_, seed) =>
        writeRoot(spell, { syllables: root(...sounds), rand: createSeededRng(seed), affixed: prefixed, prefixed }).written.clean);
    };
    const ay = [{ letters: "ay", sound: "eɪ" }];
    expect(spellings(ay, false, "eɪ")).toContain("ay");
    expect(spellings(ay, true, "eɪ")).not.toContain("ay");
    const everyZ = fittedFormsForSound("z").map((letters) => ({ letters, sound: "z" }));
    expect(() => spellings(everyZ, true, "z", "ɛ", "n")).toThrow("no valid spelling for /z ɛ n/ under its word-start rules");
  });

  it("writes no ch for /k/ before e, i, y or at the root end, while keeping it in allowed contexts (#536)", () => {
    const firstSeed = 536_000;
    const limit = 6_000;
    const words = Array.from({ length: limit }, (_, k) => generator.generateWord({ seed: firstSeed + k, trace: true }));
    expect(words.flatMap(misreadGroups)).toEqual([]);

    const witness = (property: string, found: (site: ReturnType<typeof groupSites>[number]) => boolean) =>
      searchSeeds({ property, limit, firstSeed }, (seed) => groupSites(words[seed - firstSeed]).find(found));
    witness("/k/ at root end", (site) => site.sound === "k" && site.atRootEnd && site.letters !== "ch");
    witness("/k/ before e, i or y", (site) => site.sound === "k" && /^[eiy]$/.test(site.next) && site.letters !== "ch");
    witness("hard ch for /k/ before a, o, u, r or l", (site) => site.sound === "k" && site.letters === "ch" && /^[aourl]$/.test(site.next));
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

  it("writes no g for /dʒ/ or /ʒ/ that the letter after it reads hard (#504)", () => {
    const firstSeed = 504_000;
    const limit = 6_000;
    const words = Array.from({ length: limit }, (_, k) => generator.generateWord({ seed: firstSeed + k, trace: true }));
    expect(words.flatMap(misreadGroups)).toEqual([]);

    // The same words hold each sound before a letter but e, i or y, and search from 504_000 finds
    // g for each sound before e, i or y so g is kept where it reads soft (under ST4, g for /ʒ/
    // before e, i or y occurs roughly 1 in 8,500 words).
    const findSite = (property: string, found: (site: ReturnType<typeof groupSites>[number]) => boolean, searchLimit = limit) =>
      searchSeeds({ property, limit: searchLimit, firstSeed }, (seed) => {
        const word = seed - firstSeed < words.length ? words[seed - firstSeed] : generator.generateWord({ seed, trace: true });
        return groupSites(word).find(found);
      });
    for (const sound of ["dʒ", "ʒ"]) {
      findSite(`/${sound}/ before a letter but e, i or y`, (site) => site.sound === sound && /^[^eiy]$/.test(site.next));
      findSite(`g for /${sound}/ before e, i or y`, (site) => site.sound === sound && site.letters === "g" && /^[eiy]$/.test(site.next), 40_000);
    }
  });
});
