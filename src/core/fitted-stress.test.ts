import { describe, expect, it } from "vitest";
import { createGenerator, englishConfig, type LanguageConfig, type Word } from "../index.js";
import { closureOf, STRESS_LEVEL_LETTERS, type FittedStressTable, type NucleusStressCounts, type StressPosition, type SyllableClosure } from "./fitted-stress-data.js";
import { createStressPlanner } from "./fitted-stress.js";
import type { SyllableShapePlan } from "./shape-planner.js";

const { root } = englishConfig;
if (root.engine !== "joint-rime-onset") throw new Error("English is fitted.");
const english = root.fittedStress;
const withTable = (table: Partial<FittedStressTable>): LanguageConfig => ({ ...englishConfig, root: { ...root, fittedStress: { ...english, ...table } } });
const generate = (config: LanguageConfig, syllableCount: number, count = 300): Word[] =>
  createGenerator(config).generateWords(count, { seed: 1, syllableCount, morphology: false, trace: true });
const planned = ({ trace }: Word) => trace?.stress && "pattern" in trace.stress ? trace.stress : undefined;
const firstDraw = ({ trace }: Word) => trace?.stages.find(({ name }) => name === "engineDraws")?.after[0];

/** Syllables as their coda and onset lengths: "1-0 0-2" has an onset and no coda, then a coda of two. */
const shape = (lengths: string): SyllableShapePlan[] => lengths.split(" ").map((syllable) => {
  const [onsetLength, codaLength] = syllable.split("-").map(Number);
  return { onsetLength, codaLength };
});
const positionOf = (i: number, count: number): StressPosition => i === 0 ? "initial" : i === count - 1 ? "final" : "medial";

/** Each pattern's probability as `docs/fitted-stress.md` states it, straight from a table's counts. */
function documentedProbabilities({ patterns, nuclei }: FittedStressTable, plan: readonly SyllableShapePlan[]): Record<string, number> {
  const count = (position: StressPosition, level: number, ends: readonly SyllableClosure[]) =>
    Object.values(nuclei[position]).flatMap((nucleus) => ends.map((end) => nucleus[end]?.[level] ?? 0)).reduce((sum, seen) => sum + seen, 0);
  const weights = Object.entries(patterns[plan.length]).map(([pattern, roots]): [string, number] => [pattern, [...pattern].reduce((weight, letter, i) => {
    const [position, level] = [positionOf(i, plan.length), STRESS_LEVEL_LETTERS.indexOf(letter)];
    const end = closureOf(plan[i].codaLength, plan[i + 1]?.onsetLength);
    return weight * (count(position, level, [end]) + 0.5) / (count(position, level, ["open", "closed", "beforeVowel"]) + 1);
  }, roots)]);
  const total = weights.reduce((sum, [, weight]) => sum + weight, 0);
  return Object.fromEntries(weights.map(([pattern, weight]) => [pattern, weight / total]));
}

describe("the stress plan of a root", () => {
  const planEnglish = createStressPlanner(english);
  const grid = Array.from({ length: 2_000 }, (_, i) => (i + 0.5) / 2_000);

  it.each(["1-0 1-1", "0-0 0-2", "1-1 1-0", "1-0 1-0 1-1", "1-0 0-0 1-0", "1-2 1-1 0-1", "1-0 1-0 1-0 1-1"])("has each pattern as often as the counts say: %s", (lengths) => {
    const plan = shape(lengths);
    const drawn = grid.map((roll) => planEnglish(plan, () => roll));
    const expected = documentedProbabilities(english, plan);
    for (const { pattern, probability, places } of drawn) {
      expect(probability).toBeCloseTo(expected[pattern], 12);
      expect(places.map(({ level }) => level).join("")).toBe(pattern);
    }
    for (const [pattern, share] of Object.entries(expected)) {
      expect(drawn.filter((each) => each.pattern === pattern).length / grid.length).toBeCloseTo(share, 2);
    }
  });

  it("does not depend on the order of the table", () => {
    const reversed = Object.fromEntries(Object.entries(english.patterns).map(([count, patterns]) => [count, Object.fromEntries(Object.entries(patterns).reverse())]));
    const planReversed = createStressPlanner({ ...english, patterns: reversed });
    const plan = shape("1-0 1-0 1-1");
    expect(grid.map((roll) => planReversed(plan, () => roll).pattern)).toEqual(grid.map((roll) => planEnglish(plan, () => roll).pattern));
  });

  it("counts a syllable before a vowel as open where the table has none there", () => {
    const counts: Readonly<Record<string, NucleusStressCounts>> = { "ə": { open: [1, 0, 3], closed: [2, 0, 2] }, "aɪ": { open: [3, 0, 1], closed: [1, 0, 1] } };
    const beforeVowel = { ...counts, "aɪ": { ...counts["aɪ"], beforeVowel: [9, 0, 0] } } as const;
    const plan = (initial: FittedStressTable["nuclei"]["initial"], lengths: string) =>
      createStressPlanner({ ...english, patterns: { 2: { PU: 1 } }, nuclei: { initial, medial: counts, final: counts } })(shape(lengths), () => 0).places[0];
    expect(plan(counts, "1-0 0-0")).toEqual(plan(counts, "1-0 1-0"));
    expect(Object.fromEntries(plan(counts, "1-0 0-0").vowels)).toEqual({ "ə": 0.25, "aɪ": 0.75 });
    expect(Object.fromEntries(plan(beforeVowel, "1-0 0-0").vowels)).toEqual({ "ə": 0, "aɪ": 1 });
  });
});

describe("fitted stress in English roots", () => {
  it("is the planned pattern, with one main stress", () => {
    for (const count of [1, 2, 3, 5]) {
      for (const word of generate(englishConfig, count, 150)) {
        const marks = word.trace?.stages.find(({ name }) => name === "applyStress")?.after.map(({ stress }) => stress === "ˈ" ? "P" : stress === "ˌ" ? "S" : "U").join("") ?? "";
        expect(marks.replaceAll(/[^P]/g, "")).toBe("P");
        // The only syllable of a root has the main stress without a draw.
        expect(planned(word)?.pattern).toBe(count === 1 ? undefined : marks);
      }
    }
  });

  it("is drawn before any sound, so the sounds cannot change it", () => {
    const { onsetByPos } = root.fittedRoots;
    const withoutS = (onsets: typeof onsetByPos.init) => onsets.filter(({ outcome }) => !outcome.startsWith("s"));
    const other = { ...englishConfig, root: { ...root, fittedRoots: { ...root.fittedRoots, onsetByPos: { ...onsetByPos, init: withoutS(onsetByPos.init) } } } };
    const changed = generate(other, 3);
    const pairs = generate(englishConfig, 3).map((word, i) => [word, changed[i]]).filter(([a, b]) => a.trace?.selection?.selectedAttempt === b.trace?.selection?.selectedAttempt);
    expect(pairs.filter(([a, b]) => a.pronunciation !== b.pronunciation).length).toBeGreaterThan(10);
    for (const [a, b] of pairs) expect(planned(b)).toEqual(planned(a));
  });

  const others = (vowel: string, counts: NucleusStressCounts) =>
    Object.fromEntries(Object.keys(english.nuclei.initial).filter((each) => each !== vowel).map((each) => [each, counts]));
  const twoSyllables = { patterns: { ...english.patterns, 2: { PU: 1, UP: 1 } } };
  it.each<[string, Readonly<Record<string, NucleusStressCounts>>, (level: string, closed: boolean) => boolean]>([
    ["stress", { "ɪ": { open: [1, 0, 0], closed: [1, 0, 0] }, ...others("ɪ", { open: [0, 0, 1], closed: [0, 0, 1] }) }, (level) => level === "P"],
    ["lack of stress", { "ɔɪ": { open: [0, 0, 1], closed: [0, 0, 1] }, ...others("ɔɪ", { open: [1, 0, 0], closed: [1, 0, 0] }) }, (level) => level === "U"],
    ["stress and ending", { "ɪ": { open: [0, 0, 1], closed: [20, 0, 0] }, ...others("ɪ", { open: [1, 0, 0], closed: [0, 0, 1] }) }, (level, closed) => (level === "P") === closed],
  ])("gives a syllable the vowel that the table has for its %s", (_, initial, hasOwn) => {
    const [own] = Object.keys(initial);
    const { phonology } = englishConfig;
    // The y of cute would allow only its own vowels.
    const free = { ...phonology, codaConstraints: { ...phonology.codaConstraints, wholeOnsetRimes: [] } };
    const words = generate({ ...withTable({ ...twoSyllables, nuclei: { ...english.nuclei, initial } }), phonology: free }, 2);
    const seen = words.map((word) => {
      const expected = hasOwn(planned(word)?.pattern[0] ?? "", (word.trace?.syllablePlans[0].codaLength ?? 0) > 0);
      expect(firstDraw(word)?.nucleus[0] === own, word.pronunciation).toBe(expected);
      return expected;
    });
    expect(new Set(seen)).toEqual(new Set([true, false]));
  });
});
