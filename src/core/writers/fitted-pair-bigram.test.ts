/**
 * The pair bigram writer (#604 W4): it runs through the public generator under
 * its own config, keeps the seam's contract, and draws whole spellings at the
 * model's probabilities. English's default writer stays `legacy`;
 * `golden-output.test.ts` keeps its output byte-identical.
 */
import { describe, expect, it } from "vitest";
import { createGenerator, englishConfig } from "../../index.js";
import type { LanguageConfig } from "../../config/language.js";
import type { Phoneme, Syllable } from "../../types.js";
import { createSeededRng } from "../../utils/random.js";
import "./builtin.js";
import { createFittedPairBigramWriter, FITTED_PAIR_BIGRAM_WRITER_ID } from "./fitted-pair-bigram.js";
import {
  FITTED_PAIR_BIGRAM_TABLE_VERSION, loadFittedPairBigramTable, ROOT_EDGE, type FittedPairBigramTable,
} from "./fitted-pair-bigram-data.js";
import { fittedPairBigramConfigFromLanguage } from "./language-adapters.js";
import { createWriterFromLanguage, DEFAULT_WRITER_ID, writeRoot, type Writer } from "./registry.js";

/** The writer's config: English with this writer, and no pipeline stage that respells what it wrote. */
const doubling = { ...englishConfig.doubling! };
delete doubling.medialOnset;
const bigramConfig: LanguageConfig = {
  ...englishConfig, writer: FITTED_PAIR_BIGRAM_WRITER_ID, gapSpellings: [], doubling,
};
const generator = createGenerator(bigramConfig);
const writer = createWriterFromLanguage(bigramConfig);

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

/** Expect `observed` within five standard errors of `expected` over `draws`. */
function expectShare(observed: number | undefined, expected: number, draws: number, label: string) {
  const tolerance = 5 * Math.sqrt(expected * (1 - expected) / draws);
  expect(Math.abs((observed ?? 0) - expected), `${label}: ${observed} against ${expected}`).toBeLessThanOrEqual(tolerance);
}

describe("pair bigram writer (#604 W4)", () => {
  it("is registered but never the default", () => {
    expect(englishConfig.writer).toBe(DEFAULT_WRITER_ID);
    expect(DEFAULT_WRITER_ID).not.toBe(FITTED_PAIR_BIGRAM_WRITER_ID);
    expect(generator.generateWord({ seed: 604_401, trace: true }).trace?.writer).toBe(FITTED_PAIR_BIGRAM_WRITER_ID);
  });

  it("gives the same words for the same seed", () => {
    const again = createGenerator(bigramConfig);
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

  it("draws whole spellings at the model's probabilities", () => {
    // Five roots: cs, cs, ks, x, cs for /k s/, one stressed syllable. Pair 0 is the root edge. The last sound
    // carries its end key, `s+$`.
    const table: FittedPairBigramTable = {
      version: FITTED_PAIR_BIGRAM_TABLE_VERSION,
      source: loadFittedPairBigramTable().source,
      pairs: ["", "c k", "k k", "x k s+$", "s s+$"],
      follows: [[1, 2, 2, 1, 3, 1], [4, 2], [4, 1], [0, 1], [0, 3]],
    };
    // Unigram, as followers: c 2, k 1, x 1, s 3, edge 4, of 11.
    // Witten-Bell P(w | h) = (c(h, w) + T(h)·P(w)) / (c(h) + T(h)):
    //   after the edge (c 4, T 3): x 2/11, c 4/11, k 2/11
    //   after x (c 1, T 1): edge 15/22; after c (c 2, T 1): s 25/33; after k (c 1, T 1): s 7/11
    //   after s (c 3, T 1): edge 37/44
    const x = (2 / 11) * (15 / 22);
    const cs = (4 / 11) * (25 / 33) * (37 / 44);
    const ks = (2 / 11) * (7 / 11) * (37 / 44);
    const total = x + cs + ks;
    // A left-to-right draw would give x 2/11 ÷ 8/11 = 0.25; the whole-root draw gives 0.274.
    const draws = 20_000;
    const observed = shares(createFittedPairBigramWriter({ table, fallback: {} }), root("k", "s"), draws);
    expect([...observed.keys()].sort()).toEqual(["c|s", "k|s", "x|"]);
    expectShare(observed.get("x|"), x / total, draws, "x");
    expectShare(observed.get("c|s"), cs / total, draws, "cs");
    expectShare(observed.get("k|s"), ks / total, draws, "ks");
  });

  it("keys the last sound of each fitted root, and only that sound, with its end key (#604 W5)", () => {
    const { pairs, follows } = loadFittedPairBigramTable();
    const endsRoot = (pair: number) => follows[pair].some((next, k) => k % 2 === 0 && next === ROOT_EDGE);
    const isEndKeyed = (pair: number) => /[+-]\$$/.test(pairs[pair]);
    const keyed = pairs.map((_, pair) => pair).filter((pair) => pair !== ROOT_EDGE);
    // Only the edge follows an end-keyed pair, and every pair the edge follows is end-keyed.
    for (const pair of keyed.filter(isEndKeyed)) expect(follows[pair].filter((_, k) => k % 2 === 0), pairs[pair]).toEqual([ROOT_EDGE]);
    for (const pair of keyed.filter(endsRoot)) expect(isEndKeyed(pair), pairs[pair]).toBe(true);
    // Only a pair's last sound carries the key.
    for (const pair of keyed) {
      const sounds = pairs[pair].split(" ").slice(1);
      for (const sound of sounds.slice(0, -1)) expect(sound, pairs[pair]).not.toMatch(/\$$/);
    }
    expect(pairs).toContain("ck k+$");
    expect(pairs).toContain("c k-$");
    expect(pairs).toContain("x k s+$");
  });

  it("spells a sound no one-sound pair spells with the inventory's most frequent spelling", () => {
    const { table, fallback } = fittedPairBigramConfigFromLanguage(englishConfig);
    expect(fallback).toEqual({ "ɜ": "e" });
    // Not even as a root's last sound.
    expect(table.pairs.some((pair) => pair.split(" ").slice(1).some((sound) => /^ɜ([+-]\$)?$/.test(sound)))).toBe(false);
    for (const { sound } of englishConfig.phonemes) {
      const { written } = writeRoot(writer, { syllables: root(sound), rand: createSeededRng(1) });
      expect(written.clean, `/${sound}/`).not.toBe("");
    }
    // The table has seen nothing before or after the fallback, so both transitions back off to the unigram.
    for (let seed = 0; seed < 20; seed++) {
      const { units } = writeRoot(writer, { syllables: root("k", "ɜ", "t"), rand: createSeededRng(seed) }).spelling.current();
      expect(units[1].selected, `seed ${seed}`).toBe("e");
    }
  });

  it("spells these roots as the v2 tables do", () => {
    // Spellings from the pair bigram writer on the v2 tables, seeds 0 to 5. The pins were taken at 4150930f, before
    // the pair chain (#604 W4), and kept through the join with the trigram. They moved when the tables were refitted
    // without letter-name roots, and again when the root's last sound took its end key (#604 W5), as /s n ɪ k/ went
    // from mostly `snic` to mostly `snick`. Leaving out the roots the aligner gives a vowel sound to no vowel letter
    // moved three: seed 1 of /p æ ŋ ə dʒ/ (`pangaudge` to `pangtedge`), seed 2 of /j θ/ (`eth` to `yth`) and seed 4
    // of /k ɜ t/ (`chet` to `ccet`), whose /ɜ/ the tables lack, so the pairs around it back off to P(w). Each root
    // here is one stressed syllable, so its last sound takes the stressed end key: /t ɚ b ə l/ draws /ə l/ as a
    // stressed root ends it (`terball`), not as `-ble`.
    const before: Record<string, string[]> = {
      "s n ɪ k": ["snick", "snic", "snick", "snick", "snick", "snick"],
      "p æ l i: g ɑ n": ["palegon", "palyguan", "paleaguan", "palegon", "palegon", "paleagon"],
      "ɪ v ɔɪ t ə": ["ivoita", "evoitte", "evoite", "evoite", "evoita", "evoita"],
      "p æ ŋ ə dʒ": ["panage", "pangtedge", "pangudge", "pangadge", "panage", "panege"],
      "f aɪ d ə s": ["fidoce", "fidyz", "fides", "fidass", "phydase", "fidese"],
      "θ ɪ ŋ": ["thing", "thing", "thing", "thing", "thing", "thing"],
      "k r æ b": ["crab", "crab", "crab", "crab", "crab", "crab"],
      "r ɪ t ɚ v": ["riterve", "riturve", "riterve", "riterve", "riterve", "reterve"],
      "t ɚ b ə l": ["terball", "terbyle", "terbile", "terball", "terbal", "turbel"],
      "k ɜ t": ["cet", "ket", "ket", "ket", "ccet", "ket"],
      "ʃ ə n": ["shan", "chan", "chan", "chan", "schan", "chen"],
      "ɛ k s t ə": ["ecsta", "ecstee", "exte", "exta", "exta", "exte"],
      "eɪ ʒ ə": ["asia", "asie", "asia", "asia", "asia", "azia"],
      "tʃ ɑ k": ["chock", "chock", "chock", "chock", "chock", "chalk"],
      "j θ": ["yth", "yth", "yth", "yth", "uth", "yth"],
      "w ɛ ð ɚ": ["wethur", "wethure", "weather", "wethur", "weathur", "weather"],
    };
    for (const [sounds, spellings] of Object.entries(before)) {
      const syllables = root(...sounds.split(" "));
      const now = spellings.map((_, seed) => writeRoot(writer, { syllables, rand: createSeededRng(seed) }).written.clean);
      expect(now, `/${sounds}/`).toEqual(spellings);
    }
  });
});
