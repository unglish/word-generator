import { expect, it } from "vitest";
import { generateWord } from "../../../src/index.js";
import type { StageSnapshot, SyllableSnapshot } from "../../../src/core/trace.js";
import type { Draw, Manifest, Protocol } from "../model.js";
import { digest } from "../serialization.js";
import {
  changedFields, changeIn, countChanges, countSoundPairs, keepLargest, pairTraces, sharedSeeds, spreadOver, summarize, type DrawPair, type ScoredWord,
} from "./packet.js";
import { formatStageDifference } from "./report.js";
import type { RarePair } from "./scorer.js";
import { firstStageDifference, traceChanges } from "./trace-difference.js";

const protocol: Protocol = {
  schemaVersion: 1, id: "fixture", wordsPerReplicate: 4, reviewDrawsPerReplicate: 1,
  profiles: [{ id: "lexicon-default", options: { morphology: true }, seeds: { development: [42, 43], validation: [44, 45] } }],
};
const manifest = (cohort: Manifest["cohort"], schedule = protocol): Manifest => ({
  schemaVersion: 1, id: "fixture", createdAt: "", cohort, protocol: schedule, protocolDigest: digest(schedule), evaluatorDigest: "", referenceDigest: "",
  generator: { commit: "", dirty: false, sourceDigest: "", effectiveConfig: {}, patch: "" },
  environment: { node: "", platform: "", arch: "", packageLockDigest: "" }, artifacts: [],
});

/** A word with the same percentile under every model. */
function scored(rootSyllables: number, percentile: number | null, changes: Partial<ScoredWord> = {}, phones = ["AH"], rarePairs: RarePair[] = []): ScoredWord {
  const ranked = { raw: 1, percentile };
  return {
    spelling: "a", ipa: "ə", rootSyllables, selectedAttempt: 0, realSpelling: false, ...changes,
    surface: { kind: "scored", phones, rarePairs, realPronunciation: false,
      score: { length: phones.length, fold: 0, peers: percentile === null ? 0 : 1, unigram: ranked, bigram: ranked, trigram: ranked } },
  };
}
const unmapped = (rootSyllables: number): ScoredWord => ({ ...scored(rootSyllables, null, { ipa: "ʔ" }), surface: { kind: "ineligible", unmapped: ["ʔ"] } });
const pair = (seed: number, drawIndex: number, before: ScoredWord, after: ScoredWord): DrawPair =>
  ({ profile: "lexicon-default", seed, drawIndex, random: { scheme: "stage-streams/1", key: "0" }, before, after });

it("compares captures of one protocol, and the reserved seeds only when asked", () => {
  const development = manifest("development"), validation = manifest("validation");
  expect(sharedSeeds(development, development, "development")).toEqual([42, 43]);
  expect(sharedSeeds(validation, validation, "validation")).toEqual([44, 45]);
  expect(() => sharedSeeds(validation, validation, "development")).toThrow("share one development protocol");
  expect(() => sharedSeeds(development, validation, "validation")).toThrow("share one validation protocol");
  expect(() => sharedSeeds(development, manifest("development", { ...protocol, wordsPerReplicate: 2 }), "development")).toThrow("share one");
});

it("pairs draws by their trace's stream key", () => {
  const draw = (seed: number): Draw => ({ profile: "lexicon-default", seed: 42, drawIndex: 0, word: generateWord({ trace: true, seed }) });
  const before = draw(42), after = draw(42);
  expect(pairTraces(before, after).random).toEqual(before.word.trace?.random);
  expect(() => pairTraces(before, draw(43))).toThrow("stream keys disagree");
  expect(() => pairTraces(before, { ...after, word: { ...after.word, trace: undefined } })).toThrow("or are missing for lexicon-default/42/0");
});

const stage = (...after: SyllableSnapshot[]): StageSnapshot => ({ name: "generateSyllables", before: [], after });
const syllable = (sounds: Omit<SyllableSnapshot, "stress">, stress?: "ˈ"): SyllableSnapshot => ({ ...sounds, stress });

it("locates the first syllable that differs, and detects added stages", () => {
  const mud = syllable({ onset: ["m"], nucleus: ["ʌ"], coda: ["d"] }), tip = syllable({ onset: ["t"], nucleus: ["ɪ"], coda: ["p"] });
  const difference = firstStageDifference([stage(mud, tip)], [stage(mud, { ...tip, stress: "ˈ" })]);
  expect(difference).toEqual({ kind: "syllable", stage: "generateSyllables", snapshot: "after", syllable: 1, before: "t.ɪ.p", after: "ˈt.ɪ.p" });
  expect(formatStageDifference(difference)).toBe("`generateSyllables` (after), syllable 2 before `t.ɪ.p`, after `ˈt.ɪ.p`");
  expect(firstStageDifference([stage(mud)], [stage(mud, tip)])).toMatchObject({ syllable: 1, before: null, after: "t.ɪ.p" });
  expect(firstStageDifference([stage(mud)], [stage(mud)])).toBeNull();
  const added = firstStageDifference([], [stage(tip)]);
  expect(added).toEqual({ kind: "stage", stage: 0, before: null, after: "generateSyllables" });
  expect(formatStageDifference(added)).toBe("stage 1 is absent before and generateSyllables after");
});

it("writes aspiration and reduction in a syllable, and treats both ways to record aspiration alike", () => {
  const marked = stage(syllable({ onset: ["p"], nucleus: ["ɪ"], coda: [], aspirated: [{ segment: "onset", index: 0 }], reducedNuclei: [0] }));
  expect(firstStageDifference([marked], [stage(syllable({ onset: ["pʰ"], nucleus: ["ɪ"], coda: [] }))])).toMatchObject({ before: "pʰ.ɪ(reduced).", after: "pʰ.ɪ." });
  expect(firstStageDifference([marked], [stage(syllable({ onset: ["pʰ"], nucleus: ["ɪ"], coda: [], reducedNuclei: [0] }))])).toBeNull();
});

it("names the trace sections and events that differ", () => {
  const { trace } = generateWord({ seed: 42, trace: true });
  if (!trace) throw new Error("The word needs a trace.");
  expect(trace.graphemeSelections.length + trace.structural.length).toBeGreaterThan(0);
  expect(traceChanges(trace, trace)).toEqual({ firstStageDifference: null, events: [], sections: [] });
  const changed = traceChanges(trace, { ...trace, syllableCount: trace.syllableCount + 1, structural: [] });
  expect(changed.events).toEqual([...new Set(trace.structural.map(({ event }) => event))].sort());
  expect(changed.sections).toEqual(trace.structural.length ? ["structural", "syllableCount"] : ["syllableCount"]);
});

it("stratifies each arm by its own realized root, excludes missing percentiles and keeps tail denominators", () => {
  const { pooled, bySeed } = summarize([
    pair(42, 0, scored(5, 9), scored(6, 10)), pair(42, 1, scored(1, null), scored(5, 44)),
    pair(43, 0, scored(1, 20), scored(2, 5)), pair(43, 1, scored(1, 80), unmapped(7)),
  ], [42, 43]);
  expect(pooled.byRoot.map(({ bucket, before, after }) => [bucket, before.draws, after.draws])).toEqual([
    ["1", 3, 0], ["2", 0, 1], ["3", 0, 0], ["4", 0, 0], ["5+", 1, 3],
  ]);
  expect(pooled.byRoot[0].before.noPeers).toBe(1);
  expect(pooled.byRoot[4]).toMatchObject({
    before: { bigram: { below10: { numerator: 1, denominator: 1 } } }, after: { ineligible: 1, bigram: { below10: { numerator: 0, denominator: 2 } } },
  });
  expect(pooled.paired.bigram).toEqual({ pairs: 2, medianChange: -7 });
  expect(bySeed.map(({ overall }) => changeIn("bigramMedian", overall))).toEqual([18, -45]);
});

it("counts duplicates within one seed only, and spreads each measure over the seeds", () => {
  const rare = [{ symbols: ["Q", "Q"], referenceRows: 0 }];
  const { pooled, bySeed } = summarize([
    pair(1, 0, scored(1, 5, { spelling: "ba" }, ["AH"], rare), scored(1, 40, { spelling: "ba", realSpelling: true })),
    pair(1, 1, scored(1, 30, { spelling: "ba" }), scored(1, 60, { spelling: "do" })),
    pair(2, 0, scored(1, 70, { spelling: "ba" }), scored(1, 20, { spelling: "ba" }, ["AH"], rare)),
  ], [1, 2]);
  expect(bySeed.map(({ duplicates }) => duplicates.before.duplicateSpelling)).toEqual([
    { numerator: 1, denominator: 2, rate: 0.5 }, { numerator: 0, denominator: 1, rate: 0 },
  ]);
  expect(spreadOver(bySeed, ({ duplicates }, arm) => duplicates[arm].duplicateSpelling.rate)).toEqual({
    before: { min: 0, max: 0.5, mean: 0.25, seeds: 2 }, after: { min: 0, max: 0, mean: 0, seeds: 2 }, change: { min: -0.5, max: 0, mean: -0.25, seeds: 2 },
  });
  expect(pooled.overall.before).toMatchObject({
    trigram: { median: 30, below10: { numerator: 1, denominator: 3 } }, rarePair: { numerator: 1, denominator: 3 }, realSpelling: { numerator: 0, denominator: 3 },
  });
  expect(changeIn("rarePair", pooled.overall)).toBe(0);
  expect(changeIn("trigramMedian", bySeed[0].overall)).toBe(32.5);
});

it("counts repeated generated pairs and IPA changes even when percentile comparisons are unavailable", () => {
  const word = (phones: string, ipa: string) => scored(1, null, { ipa }, phones.split(" "));
  const before = word("A A A", "aː");
  const pairs = [pair(42, 0, before, word("A A B", "aːb")), pair(42, 1, before, unmapped(1)), pair(43, 0, before, word("A A A", "ˈaː"))];
  expect(pairs.map(changedFields)).toEqual([["ipa", "projectedPhones"], ["ipa", "projectionEligibility"], ["ipa"]]);
  expect(countChanges(pairs)).toMatchObject({ draws: 3, any: 3, ipa: 3, comparableProjections: 2, projectedPhones: 1, projectionEligibility: 1 });
  expect(countSoundPairs(pairs)).toEqual({ comparableDraws: 2, excludedDraws: 1, tokens: { before: 4, after: 4 }, pairs: [
    { symbols: "A A", before: 4, after: 3, delta: -1, beforeShare: 1, afterShare: 0.75 },
    { symbols: "A B", before: 0, after: 1, delta: 1, beforeShare: 0, afterShare: 0.25 },
  ] });
});

it("keeps the five largest changes, and the earlier draw on an exact tie", () => {
  const largest: { change: number; draw: number }[] = [];
  for (const [draw, change] of [2, 2, 2.000000001, 1, 2, -2, 9].entries()) keepLargest(largest, { change, draw });
  expect(largest.map(({ draw }) => draw)).toEqual([6, 2, 0, 1, 4]);
});
