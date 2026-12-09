/**
 * The read-back writers (#604 W4): a pair chain writer whose draws are read
 * back with the stress-keyed reader, redrawn while flagged. English's default
 * writer stays `legacy`; `golden-output.test.ts` keeps its output
 * byte-identical, and the digests below keep every other writer's.
 */
import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { createGenerator, englishConfig } from "../../index.js";
import type { LanguageConfig } from "../../config/language.js";
import type { Phoneme, Syllable } from "../../types.js";
import { createSeededRng } from "../../utils/random.js";
import { TraceCollector } from "../trace.js";
import "./builtin.js";
import { createFittedPairChainWriter } from "./fitted-pair-chain.js";
import { FITTED_PAIR_BIGRAM_TABLE_VERSION, loadFittedPairBigramTable } from "./fitted-pair-bigram-data.js";
import {
  createFittedReadBackWriter, FITTED_PAIR_BIGRAM_READ_BACK_WRITER_ID, FITTED_PAIR_TRIGRAM_READ_BACK_WRITER_ID,
  READ_BACK_DRAWS,
} from "./fitted-read-back.js";
import { FITTED_READ_BACK_TABLE_VERSION, type FittedReadBackTable } from "./fitted-read-back-data.js";
import { fittedPairTrigramReadBackConfigFromLanguage } from "./language-adapters.js";
import { createReadBackReader, stressKeyedSounds } from "./read-back.js";
import { createWriterFromLanguage, DEFAULT_WRITER_ID, writeRoot } from "./registry.js";

const doubling = { ...englishConfig.doubling! };
delete doubling.medialOnset;
const configFor = (writer: string): LanguageConfig => ({ ...englishConfig, writer, gapSpellings: [], doubling });
const READ_BACK_IDS = [FITTED_PAIR_BIGRAM_READ_BACK_WRITER_ID, FITTED_PAIR_TRIGRAM_READ_BACK_WRITER_ID];
const base = createGenerator(englishConfig);
const rootOf = (seed: number) => base.generateWord({ seed, morphology: false }).lexical!.root;

const phonemes = new Map(englishConfig.phonemes.map((phoneme) => [phoneme.sound, phoneme]));
const phoneme = (sound: string): Phoneme => {
  const found = phonemes.get(sound);
  if (!found) throw new Error(`No English phoneme /${sound}/`);
  return found;
};
/** One syllable holding `sounds`. The writer does not check slots. */
const root = (...sounds: string[]): Syllable[] => [{ onset: sounds.map(phoneme), nucleus: [], coda: [], stress: "ˈ" }];

const source = loadFittedPairBigramTable().source;
const NO_HISTORIES = { histories: [], follows: [] };

describe("read-back reader (#604 W4)", () => {
  // Three roots: b a /b æ/ twice, b a /b eɪ/ once, all stressed.
  const pairs = { pairs: ["", "b b", "a æ~p", "a eɪ~p"], follows: [[1, 3], [2, 2, 3, 1], [0, 2], [0, 1]] };
  const reader = createReadBackReader(pairs, NO_HISTORIES, {});
  // Unigram, as followers: b 3, æ 2, eɪ 1, edge 3, of 9. P(w | b) = (c(b, w) + T(b)·P(w)) / (c(b) + T(b)):
  //   æ after b (2 + 2·2/9) / 5 = 22/45, eɪ after b (1 + 2·1/9) / 5 = 11/45
  //   edge after æ (2 + 1·3/9) / 3 = 7/9, edge after eɪ (1 + 1·3/9) / 2 = 2/3
  // Both readings of `ba` open with b, so P(/b æ/ | ba) = (22/45 · 7/9) / (22/45 · 7/9 + 11/45 · 2/3) = 0.7.
  it("scores the intended sounds against every reading of the letters", () => {
    const ae = reader.read("ba", { sounds: ["b", "æ~p"], tags: ["p"] });
    expect(ae.score).toBeCloseTo(0.7, 12);
    expect(ae.weakest).toEqual({ letters: "a", sounds: ["æ~p"], share: expect.closeTo(0.7, 12) });
    expect(reader.read("ba", { sounds: ["b", "eɪ~p"], tags: ["p"] }).score).toBeCloseTo(0.3, 12);
  });

  it("reads only the readings whose vowels carry the intended stresses", () => {
    expect(reader.read("ba", { sounds: ["b", "æ~u"], tags: ["u"] })).toEqual({ score: 0 });
  });

  it("keys each nucleus sound by its syllable's stress", () => {
    const syllables: Syllable[] = [
      { onset: [phoneme("k")], nucleus: [phoneme("ɚ")], coda: [], stress: "ˈ" },
      { onset: [phoneme("t")], nucleus: [phoneme("i:")], coda: [phoneme("n")], stress: undefined },
      { onset: [], nucleus: [phoneme("eɪ")], coda: [], stress: "ˌ" },
    ];
    expect(stressKeyedSounds(syllables)).toEqual({ sounds: ["k", "ɚ~p", "t", "i:~u", "n", "eɪ~s"], tags: ["p", "u", "s"] });
  });
});

describe("read-back writer (#604 W4)", () => {
  // The chain spells /k/ as c or k, one root each. The reader has seen c read as /s/ three times and as /k/ once.
  const chain = {
    version: FITTED_PAIR_BIGRAM_TABLE_VERSION, source,
    pairs: ["", "c k", "k k"], follows: [[1, 1, 2, 1], [0, 1], [0, 1]],
  };
  const readBack = (threshold: number): FittedReadBackTable => ({
    version: FITTED_READ_BACK_TABLE_VERSION, source,
    pairs: { pairs: ["", "c k", "c s", "k k"], follows: [[1, 1, 2, 3, 3, 2], [0, 1], [0, 3], [0, 2]] },
    histories: NO_HISTORIES,
    thresholds: { "1": threshold, "2": threshold, "3": threshold, "4+": threshold },
  });
  // Followers: c k 1, c s 3, k k 2, edge 6, of 12. P(c k | edge) = 1.25/9, P(c s | edge) = 3.75/9,
  // P(edge | c k) = 0.75, P(edge | c s) = 0.875, so `c` for /k/ reads back at 0.9375 / 4.21875 = 2/9; `k` at 1.
  const plain = createFittedPairChainWriter("chain", { table: chain, fallback: {} });
  const writer = createFittedReadBackWriter("read-back", { table: chain, fallback: {}, readBack: readBack(0.5), readBackFallback: {} });

  it("redraws a flagged first draw and keeps the first draw that reads back", () => {
    let rejected = 0;
    for (let seed = 0; seed < 200; seed++) {
      const first = writeRoot(plain, { syllables: root("k"), rand: createSeededRng(seed) }).written.clean;
      const trace = new TraceCollector();
      const { written } = writeRoot(writer, { syllables: root("k"), rand: createSeededRng(seed), trace });
      const { candidates, kept } = trace.readBack!;
      expect(candidates[0].written, `seed ${seed}`).toBe(first);
      const passing = candidates.findIndex((candidate) => !candidate.flagged);
      // Each draw is c half the time, so a seed may draw c eight times and keep the first.
      expect(kept, `seed ${seed}`).toBe(passing < 0 ? 0 : passing);
      expect(written.clean, `seed ${seed}`).toBe(passing < 0 ? "c" : "k");
      if (first === "c") rejected++;
    }
    expect(rejected).toBeGreaterThan(50);
  });

  it("records every draw, its score and weakest unit, and the one it kept", () => {
    const seed = [...Array(200).keys()].find((s) =>
      writeRoot(plain, { syllables: root("k"), rand: createSeededRng(s) }).written.clean === "c")!;
    const trace = new TraceCollector();
    const { written } = writeRoot(writer, { syllables: root("k"), rand: createSeededRng(seed), trace });
    const { candidates, kept, threshold, maxDraws } = trace.readBack!;
    expect({ threshold, maxDraws }).toEqual({ threshold: 0.5, maxDraws: READ_BACK_DRAWS });
    expect(candidates[0]).toEqual({
      written: "c", score: expect.closeTo(2 / 9, 12), flagged: true,
      weakest: { letters: "c", sounds: ["k"], share: expect.closeTo(2 / 9, 12) },
    });
    expect(candidates.slice(0, -1).every((candidate) => candidate.flagged)).toBe(true);
    expect(candidates[kept]).toEqual({ written: "k", score: 1, flagged: false, weakest: { letters: "k", sounds: ["k"], share: 1 } });
    expect(kept).toBe(candidates.length - 1);
    expect(written.clean).toBe("k");
    // Only the kept draw's choices are traced.
    expect(trace.graphemeSelections.map((selection) => selection.selected)).toEqual(["k"]);
  });

  it("keeps the draw that read back best when every draw is flagged", () => {
    const strict = createFittedReadBackWriter("strict", { table: chain, fallback: {}, readBack: readBack(2), readBackFallback: {} });
    for (let seed = 0; seed < 50; seed++) {
      const trace = new TraceCollector();
      const { written } = writeRoot(strict, { syllables: root("k"), rand: createSeededRng(seed), trace });
      const { candidates, kept } = trace.readBack!;
      expect(candidates).toHaveLength(READ_BACK_DRAWS);
      const best = Math.max(...candidates.map((candidate) => candidate.score));
      expect(kept).toBe(candidates.findIndex((candidate) => candidate.score === best));
      expect(written.clean).toBe(candidates[kept].written);
    }
  });
});

describe.each(READ_BACK_IDS)("%s through the generator", (id) => {
  const config = configFor(id);
  const generator = createGenerator(config);
  const writer = createWriterFromLanguage(config);

  it("is registered but never the default", () => {
    expect(englishConfig.writer).toBe(DEFAULT_WRITER_ID);
    expect(generator.generateWord({ seed: 604_401, trace: true }).trace?.writer).toBe(id);
  });

  it("gives the same words for the same seed, traced or not", () => {
    const again = createGenerator(config);
    for (let seed = 0; seed < 50; seed++) {
      const traced = generator.generateWord({ seed, trace: true });
      expect(again.generateWord({ seed, trace: true }), `seed ${seed}`).toEqual(traced);
      expect(generator.generateWord({ seed }).written, `seed ${seed}`).toEqual(traced.written);
    }
  });

  it("keeps the seam's contract and never throws on a generated root", () => {
    for (let seed = 0; seed < 300; seed++) {
      const syllables = rootOf(seed);
      const before = structuredClone(syllables);
      const { written, spelling } = writeRoot(writer, { syllables, rand: createSeededRng(seed) });
      expect(syllables).toEqual(before);
      const { phones, units } = spelling.current();
      const sounds = syllables.flatMap((s) => [...s.onset, ...s.nucleus, ...s.coda].map((p) => p.sound));
      expect(phones.map((phone) => phone.soundAtSpelling)).toEqual(sounds);
      expect(units.map((unit) => unit.choiceId)).toEqual(phones.map((phone) => phone.id));
      expect(units.map((unit) => unit.selected).join("")).toBe(written.clean);
      expect(written.hyphenated.replaceAll("&shy;", "")).toBe(written.clean);
      const bare = generator.generateWord({ seed, trace: true, morphology: false });
      expect(bare.trace?.baseSpelling?.surface, `bare seed ${seed}`).toBe(bare.written.clean);
    }
  });

  it("draws the chain's own spelling first, keeps it when it reads back, and traces what it kept", () => {
    const chainId = id.replace("-read-back", "");
    const chain = createWriterFromLanguage(configFor(chainId));
    let firstKept = 0;
    for (let seed = 0; seed < 300; seed++) {
      const trace = new TraceCollector();
      const { written } = writeRoot(writer, { syllables: rootOf(seed), rand: createSeededRng(seed), trace });
      const { candidates, kept } = trace.readBack!;
      expect(written.clean).toBe(candidates[kept].written);
      const first = writeRoot(chain, { syllables: rootOf(seed), rand: createSeededRng(seed) }).written.clean;
      expect(candidates[0].written).toBe(first);
      if (candidates[0].flagged) continue;
      firstKept++;
      expect(kept).toBe(0);
    }
    // Most chain spellings read back; the shipped thresholds flag about one in twenty dictionary spellings.
    expect(firstKept).toBeGreaterThan(225);
  });
});

describe("the read-back table", () => {
  it("was fitted with the pair tables and keeps a threshold per vowel count", () => {
    const { readBack } = fittedPairTrigramReadBackConfigFromLanguage(englishConfig);
    expect(readBack.source).toEqual(source);
    for (const threshold of Object.values(readBack.thresholds)) expect(threshold).toBeGreaterThan(0);
  });
});

describe("existing writers (#604 W4)", () => {
  // SHA-256 of 1,000 default roots (seeds 0..999, morphology off) through writeRoot and 100 whole traced words per
  // writer, measured at the commit before the read-back writers.
  const DIGESTS: Record<string, string> = {
    legacy: "b3d47a04248a43fdaffb7835a0541f4dde7fbae6561cdffd8760b94deed90abb",
    "fitted-context-free": "72e927ea97d40a2f596560b351475731f947478c9ca0153b0be1a4fb5afee9a7",
    "fitted-pair-bigram": "103c6a8032e84ae80760e95c170105e6b562884a78b9fa7676b7efb51cda8b5e",
    "fitted-pair-trigram": "e427858bd924894ca0ca96f227074ade283bc643113f1768cbea79568f54fba6",
  };
  it.each(Object.keys(DIGESTS))("%s is unchanged", (writerId) => {
    const config = writerId === "legacy" ? englishConfig : configFor(writerId);
    const writer = createWriterFromLanguage(config);
    const generator = createGenerator(config);
    const hash = createHash("sha256");
    for (let seed = 0; seed < 1000; seed++) {
      const { written, spelling } = writeRoot(writer, { syllables: rootOf(seed), rand: createSeededRng(seed) });
      hash.update(`${written.clean}|${spelling.current().units.map((unit) => unit.selected).join(" ")}\n`);
    }
    for (let seed = 0; seed < 100; seed++) hash.update(`${JSON.stringify(generator.generateWord({ seed, trace: true }))}\n`);
    expect(hash.digest("hex")).toBe(DIGESTS[writerId]);
  });
});
