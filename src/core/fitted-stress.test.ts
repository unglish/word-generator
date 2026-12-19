import { describe, expect, it } from "vitest";
import { createGenerator, englishConfig, validateConfig } from "../index.js";
import type { LanguageConfig, WordTrace } from "../index.js";
import "./engines/sound-first.js";
import type { FittedStressTable, StressPosition } from "./fitted-stress-data.js";
import { prepareFittedStress } from "./fitted-stress.js";
import { findExample } from "../test-support/find-example.js";
import { handSetRhythmic, handSetSecondary, ruleStress } from "../test-support/rule-stress.js";
import {
  attemptStageCount, withShiftedStage, withStageDraws, withStageRuns,
} from "../test-support/stage-stream-probe.js";

const ENGINES = ["joint-rime-onset", "legacy-weighted", "sound-first"] as const;
/** Engines whose stress stage draws the pattern from the sounds. `joint-rime-onset` plans it from the shape. */
const AFTER_SOUNDS = ["legacy-weighted", "sound-first"] as const;
const SEEDS = Array.from({ length: 150 }, (_, seed) => seed);

const withStress = (stress: LanguageConfig["pronunciation"]["stress"], rootEngine?: string): LanguageConfig => ({
  ...englishConfig,
  ...(rootEngine && { rootEngine }),
  pronunciation: { ...englishConfig.pronunciation, stress },
});

const withTable = (fitted: FittedStressTable, rootEngine?: string): LanguageConfig =>
  withStress({ fitted, nucleus: englishConfig.pronunciation.stress.nucleus }, rootEngine);

const stressed = (trace: WordTrace | undefined) => trace!.stages.find(stage => stage.name === "applyStress")!;
const marks = (trace: WordTrace | undefined) =>
  stressed(trace).after.map(({ stress }) => stress === "ˈ" ? "P" : stress === "ˌ" ? "S" : "U").join("");

type StageSyllable = ReturnType<typeof stressed>["after"][number];
const positionOf = (index: number, count: number): StressPosition =>
  index === 0 ? "initial" : index === count - 1 ? "final" : "medial";
const closureOf = ({ coda }: StageSyllable) => coda.length > 0 ? "closed" : "open";
const countsOf = (table: FittedStressTable, syllables: StageSyllable[], index: number) =>
  table.nuclei[positionOf(index, syllables.length)][syllables[index].nucleus.join(" ")]?.[closureOf(syllables[index])];

/**
 * The draw as `docs/fitted-stress.md` states it, straight from a table's
 * counts: each pattern's share of the weight for a root with these syllables.
 */
function documentedProbabilities(table: FittedStressTable, syllables: StageSyllable[]): Record<string, number> {
  const levelTotal = (position: StressPosition, level: number) => Object.values(table.nuclei[position])
    .flatMap(({ open, closed }) => [open, closed])
    .reduce((sum, counts) => sum + (counts?.[level] ?? 0), 0);
  const factor = (index: number, level: number): number => {
    const counts = countsOf(table, syllables, index);
    if (!counts) return 1;
    const position = positionOf(index, syllables.length);
    const share = levelTotal(position, level) / (levelTotal(position, 0) + levelTotal(position, 1) + levelTotal(position, 2));
    return (counts[level] + share) / (counts[0] + counts[1] + counts[2] + 1) / share;
  };
  const weights = Object.entries(table.patterns[syllables.length]).map(([pattern, roots]): [string, number] =>
    [pattern, [...pattern].reduce((weight, letter, index) => weight * factor(index, "PSU".indexOf(letter)), roots)]);
  const total = weights.reduce((sum, [, weight]) => sum + weight, 0);
  return Object.fromEntries(weights.map(([pattern, weight]) => [pattern, weight / total]));
}

/**
 * A hand-made table. Two-syllable roots are `PU` three times in four. A root's
 * first vowel is counted for /ɪ/ (primary nine times in ten) and /aɪ/ (once in
 * ten); no other nucleus the generator draws is counted anywhere.
 */
const handMade: FittedStressTable = {
  patterns: {
    2: { PU: 3, UP: 1 },
    ...Object.fromEntries([3, 4, 5, 6, 7, 8].map(count => [count, { [`P${"U".repeat(count - 1)}`]: 1 }])),
  },
  nuclei: {
    initial: { "ɪ": { open: [9, 0, 1] }, "aɪ": { open: [1, 0, 9] } },
    medial: { "none": { open: [0, 0, 1] } },
    final: { "none": { open: [1, 0, 1] } },
  },
};

/**
 * A hand-made table whose levels have unequal shares in every position, with
 * secondary stress, closed syllables and a counted medial vowel. Of its
 * initial syllables 8 are primary, 2 secondary and 10 unstressed; of its
 * medial ones 4, 2 and 14; of its final ones 4, 3 and 13.
 */
const skewed: FittedStressTable = {
  patterns: { ...handMade.patterns, 2: { PU: 5, UP: 2, PS: 1 }, 3: { PUU: 4, UPU: 3, PSU: 2 } },
  nuclei: {
    initial: { "ɪ": { open: [6, 1, 1], closed: [1, 0, 3] }, "aɪ": { open: [1, 1, 6] } },
    medial: { "ə": { open: [0, 0, 8] }, "ɪ": { open: [3, 1, 2], closed: [1, 1, 4] } },
    final: { "ɪ": { open: [1, 0, 3], closed: [2, 2, 4] }, "i:": { open: [1, 1, 6] } },
  },
};

describe("fitted root stress (#640 ST1)", () => {
  it("gives the same word twice from one seed", () => {
    const generator = createGenerator(englishConfig);
    for (const seed of SEEDS) {
      expect(generator.generateWord({ seed, trace: true })).toEqual(generator.generateWord({ seed, trace: true }));
    }
  });

  it.each(ENGINES)("marks exactly one primary on every %s root and records the pattern it drew", rootEngine => {
    const generator = createGenerator({ ...englishConfig, rootEngine });
    const lengths = new Set<number>();
    for (const seed of SEEDS) {
      for (const syllableCount of [0, 4]) {
        const { trace } = generator.generateWord({ seed, syllableCount, trace: true });
        const pattern = marks(trace);
        lengths.add(pattern.length);
        expect(pattern.replaceAll(/[^P]/g, "")).toBe("P");
        expect(trace!.stressWeight).toBeUndefined();
        expect(trace!.fittedStress?.pattern).toBe(pattern.length === 1 ? undefined : pattern);
        const probability = trace!.fittedStress?.probability ?? 1;
        expect(probability).toBeGreaterThan(0);
        expect(probability).toBeLessThanOrEqual(1);
      }
    }
    expect([...lengths]).toEqual(expect.arrayContaining([1, 2, 4]));
  });

  it.each(AFTER_SOUNDS)("reports the probability the documented formula gives a %s root from English's own counts", rootEngine => {
    const generator = createGenerator({ ...englishConfig, rootEngine });
    const table = englishConfig.pronunciation.stress.fitted!;
    const seen = new Set<string>();
    for (const seed of SEEDS) {
      for (const syllableCount of [2, 3, 5]) {
        const { trace } = generator.generateWord({ seed, syllableCount, trace: true });
        const syllables = stressed(trace).after;
        const { pattern, probability } = trace!.fittedStress!;
        expect(probability, `seed ${seed}, ${syllableCount} syllables`)
          .toBeCloseTo(documentedProbabilities(table, syllables)[pattern], 12);
        syllables.forEach((syllable, index) => {
          if (countsOf(table, syllables, index)) seen.add(`${positionOf(index, syllables.length)} ${closureOf(syllable)}`);
          else seen.add("uncounted");
        });
        for (const letter of pattern) seen.add(letter);
      }
    }
    expect([...seen].sort()).toEqual([
      "P", "S", "U", "final closed", "final open", "initial closed", "initial open", "medial closed", "medial open",
      "uncounted",
    ]);
  });

  // A bare-word reading proposes the winning attempt a second time, from fresh
  // streams. Other stages draw between two proposals, so each proposal's
  // stress draws form one unbroken run.
  it.each(ENGINES)("draws nothing for a one-syllable %s root and once per proposal of a longer one", rootEngine => {
    const generator = createGenerator({ ...englishConfig, rootEngine });
    for (const syllableCount of [1, 2, 3, 5]) {
      for (const seed of SEEDS.slice(0, 20)) {
        const generate = () => generator.generateWord({ seed, syllableCount });
        const { draws } = withStageDraws(generate);
        const { runs } = withStageRuns(generate);
        expect(draws.attempts.length).toBeGreaterThan(0);
        draws.attempts.forEach((_, attempt) => {
          const proposals = runs[attempt].filter(stage => stage === "assign_stress").length;
          expect(proposals > 0, `seed ${seed}, attempt ${attempt}`).toBe(syllableCount > 1);
          expect(attemptStageCount(draws, "assign_stress", attempt), `seed ${seed}, attempt ${attempt}`).toBe(proposals);
        });
      }
    }
  });

  it.each(AFTER_SOUNDS)("leaves every stage before the stress stage drawing as it does under rule-based stress on %s", rootEngine => {
    const fitted = createGenerator({ ...englishConfig, rootEngine });
    const ruled = createGenerator(withStress(ruleStress({ type: "initial" }), rootEngine));
    for (const seed of SEEDS.slice(0, 40)) {
      const draws = [fitted, ruled].map(generator => withStageDraws(() => generator.generateWord({ seed })).draws);
      for (const stage of ["plan_shape", "select_segments", "adjust_boundary", "repair_vowel_hiatus"] as const) {
        expect(attemptStageCount(draws[0], stage, 0), `seed ${seed} ${stage}`).toBe(attemptStageCount(draws[1], stage, 0));
      }
    }
  });

  // The tests from here to the planned block check the draw from the sounds, on `sound-first`.
  it("weights each pattern by its roots when the table has not seen the root's nuclei", () => {
    const generator = createGenerator(withTable(
      { ...handMade, nuclei: { ...handMade.nuclei, initial: { none: { open: [1, 0, 1] } } } }, "sound-first"));
    const probabilities = { PU: 3 / 4, UP: 1 / 4 };
    for (const pattern of ["PU", "UP"] as const) {
      const { word } = findExample(({ trace }) => trace!.fittedStress?.pattern === pattern, {
        property: `a two-syllable root that drew ${pattern}`, limit: 200, generator,
        options: { syllableCount: 2, morphology: false },
      });
      expect(word.trace!.fittedStress!.probability).toBeCloseTo(probabilities[pattern], 12);
    }
  });

  it("scales a pattern by how often the table gives each level to the root's own nucleus and closure", () => {
    const generator = createGenerator(withTable(handMade, "sound-first"));
    const unseen = { PU: 3 / 4, UP: 1 / 4 };
    // Both levels have half the initial syllables. Open /ɪ/ has 9 of 10 primary: (9 + 0.5) / 11 / 0.5 = 19/11, against 3/11.
    const cases: Array<[nucleus: string, closed: boolean, probabilities: Record<string, number>]> = [
      ["ɪ", false, { PU: 57 / 60, UP: 3 / 60 }],
      ["aɪ", false, { PU: 9 / 28, UP: 19 / 28 }],
      // The table counts /ɪ/ only in open syllables, so a closed one leaves the choice to the pattern counts.
      ["ɪ", true, unseen],
    ];
    for (const [nucleus, closed, probabilities] of cases) {
      const { word } = findExample(({ trace }) => {
        const first = stressed(trace).after[0];
        return first.nucleus.join(" ") === nucleus && first.coda.length > 0 === closed;
      }, {
        property: `a two-syllable root whose first syllable is ${closed ? "closed" : "open"} /${nucleus}/`,
        limit: 2000, generator, options: { syllableCount: 2, morphology: false },
      });
      const { pattern, probability } = word.trace!.fittedStress!;
      expect(probability).toBeCloseTo(probabilities[pattern], 12);
    }
  });

  // Each factor is ((count + share) / (seen + 1)) / share, worked by hand from `skewed`.
  const worked: Array<{
    root: string;
    /** Each syllable's nucleus and closure; `undefined` is any syllable the table has not counted. */
    syllables: Array<[nucleus: string, closure: "open" | "closed"] | undefined>;
    weights: Record<string, number>;
  }> = [
    {
      // Open initial /ɪ/ is [6, 1, 1] against shares 0.4, 0.1, 0.5: primary 16/9, unstressed 1/3.
      // Closed final /ɪ/ is [2, 2, 4] against shares 0.2, 0.15, 0.65: primary 11/9, secondary 43/27, unstressed 31/39.
      root: "open /ɪ/ then closed /ɪ/",
      syllables: [["ɪ", "open"], ["ɪ", "closed"]],
      weights: { PU: 5 * (16 / 9) * (31 / 39), UP: 2 * (1 / 3) * (11 / 9), PS: 1 * (16 / 9) * (43 / 27) },
    },
    {
      // Open medial /ə/ is [0, 0, 8] against shares 0.2, 0.1, 0.7: primary 1/9, secondary 1/9, unstressed 29/21.
      // Closed initial /ɪ/ is [1, 0, 3] against shares 0.4, 0.1, 0.5: primary 7/10, unstressed 7/5.
      root: "closed /ɪ/, open /ə/, then a vowel the table has not counted",
      syllables: [["ɪ", "closed"], ["ə", "open"], undefined],
      weights: { PUU: 4 * (7 / 10) * (29 / 21), UPU: 3 * (7 / 5) * (1 / 9), PSU: 2 * (7 / 10) * (1 / 9) },
    },
  ];
  it.each(worked)("multiplies one factor per syllable by position, closure and level: $root", ({ root, syllables, weights }) => {
    const generator = createGenerator(withTable(skewed, "sound-first"));
    const { word } = findExample(({ trace }) => {
      const after = stressed(trace).after;
      return after.length === syllables.length && syllables.every((wanted, index) => wanted
        ? after[index].nucleus.join(" ") === wanted[0] && closureOf(after[index]) === wanted[1]
        : countsOf(skewed, after, index) === undefined);
    }, { property: `a root of ${root}`, limit: 6000, generator, options: { syllableCount: syllables.length, morphology: false } });
    const { pattern, probability } = word.trace!.fittedStress!;
    const total = Object.values(weights).reduce((sum, weight) => sum + weight, 0);
    expect(probability).toBeCloseTo(weights[pattern] / total, 12);
  });

  it("draws each pattern about as often as its weight says", () => {
    const generator = createGenerator(withTable(
      { ...handMade, nuclei: { ...handMade.nuclei, initial: { none: { open: [1, 0, 1] } } } }, "sound-first"));
    const roots = 400;
    const drew = Array.from({ length: roots }, (_, seed) =>
      marks(generator.generateWord({ seed, syllableCount: 2, morphology: false, trace: true }).trace));
    // Three roots in four are `PU`: 300 of 400, give or take four standard deviations of 8.7.
    const primaryFirst = drew.filter(pattern => pattern === "PU").length;
    expect(primaryFirst).toBeGreaterThan(265);
    expect(primaryFirst).toBeLessThan(335);
  });

  it("draws the same words from two tables that list the same counts in a different order", () => {
    const reordered = { ...skewed, patterns: { ...skewed.patterns, 2: { PS: 1, UP: 2, PU: 5 }, 3: { PSU: 2, UPU: 3, PUU: 4 } } };
    const [listed, shuffled] = [skewed, reordered].map(table => createGenerator(withTable(table)));
    for (const seed of SEEDS) {
      for (const syllableCount of [2, 3]) {
        expect(shuffled.generateWord({ seed, syllableCount })).toEqual(listed.generateWord({ seed, syllableCount }));
      }
    }
  });

  it("keeps drawing from the counts it was created with after the config's table changes", () => {
    const twoSyllables: Record<string, number> = { PU: 1, UP: 1 };
    const patterns: Record<string, Record<string, number>> = { ...handMade.patterns, 2: twoSyllables };
    const open: [number, number, number] = [9, 0, 1];
    const nuclei = { ...handMade.nuclei, initial: { ...handMade.nuclei.initial, "ɪ": { open } } };
    const generator = createGenerator(withTable({ patterns, nuclei }));
    const draw = () => SEEDS.map(seed => generator.generateWord({ seed, syllableCount: 2, morphology: false, trace: true }));
    const before = draw();
    expect(new Set(before.map(({ trace }) => marks(trace)))).toEqual(new Set(["PU", "UP"]));
    twoSyllables.UP = 1000;
    open[0] = 0;
    patterns[2] = { UP: 1 };
    expect(draw()).toEqual(before);
  });

  it("keeps the root lengths it was created with after the config's length weights change", () => {
    const phonemeToSyllableWeights = structuredClone(englishConfig.phonemeToSyllableWeights);
    const phonemeLengthWeights = structuredClone(englishConfig.phonemeLengthWeights);
    const generator = createGenerator({ ...englishConfig, phonemeToSyllableWeights, phonemeLengthWeights });
    const draw = () => SEEDS.map(seed => generator.generateWord({ seed }));
    const before = draw();
    // The table has no nine-syllable patterns, so a draw that read these weights would throw.
    for (const phonemes of Object.keys(phonemeToSyllableWeights)) phonemeToSyllableWeights[Number(phonemes)] = [[9, 1]];
    phonemeLengthWeights.splice(0, phonemeLengthWeights.length, [12, 1]);
    expect(draw()).toEqual(before);
  });

  it("leaves a config with rule-based stress to its rules", () => {
    const generator = createGenerator(withStress(ruleStress({ type: "penultimate" }, {
      secondary: { ...handSetSecondary, enabled: false },
      rhythmic: { ...handSetRhythmic, enabled: false },
    })));
    for (const seed of SEEDS) {
      const { value, draws } = withStageDraws(() => generator.generateWord({ seed, syllableCount: 3, trace: true }));
      expect(marks(value.trace)).toBe("UPU");
      expect(value.trace!.fittedStress).toBeUndefined();
      expect(value.trace!.stressWeight!.primary).toEqual({ strategy: "penultimate", selectedIndex: 1 });
      expect(draws.attempts.map(attempt => attempt.assign_stress)).toEqual(draws.attempts.map(() => undefined));
    }
  });
});

describe("fitted stress config validation (#640 ST1)", () => {
  const rejects = (table: unknown, message: string) =>
    expect(() => validateConfig(withTable(table as FittedStressTable))).toThrow(message);

  it("accepts the English table and hand-made ones that cover every root length", () => {
    expect(() => validateConfig(englishConfig)).not.toThrow();
    expect(() => validateConfig(withTable(handMade))).not.toThrow();
    expect(() => validateConfig(withTable(skewed))).not.toThrow();
  });

  it("checks the optional final onset counts as single sounds and three whole counts", () => {
    rejects({ ...handMade, finalSingleOnsets: [] }, "finalSingleOnsets must list level counts");
    rejects({ ...handMade, finalSingleOnsets: { "t w": [2, 1, 0] } }, "keys must name one sound");
    rejects({ ...handMade, finalSingleOnsets: { w: [2, -1, 1] } }, "finalSingleOnsets[\"w\"] must be three whole counts");
  });

  it("checks each preceding sound, single onset and triple of coda length counts", () => {
    rejects({ ...handMade, finalOnsetsByContext: [] }, "must list onset counts by preceding sound");
    rejects({ ...handMade, finalOnsetsByContext: { "n t": {} } }, "keys must name one preceding sound");
    rejects({ ...handMade, finalOnsetsByContext: { t: null } }, "must list counts by onset");
    rejects({ ...handMade, finalOnsetsByContext: { t: { "s t": [1, 2, 0] } } }, "keys must name one onset sound");
    for (const s of [[1, 2], [-1, 2, 1], [0.5, 0, 1]]) {
      rejects({ ...handMade, finalOnsetsByContext: { t: { s } } }, "must be three whole counts: open, single, cluster");
    }
  });

  it("checks the optional final schwa counts by single onset and single coda", () => {
    rejects({ ...handMade, finalSchwaCodas: [] }, "must list coda counts by onset");
    rejects({ ...handMade, finalSchwaCodas: { "s t": { l: 1 } } }, "keys must name one onset sound");
    rejects({ ...handMade, finalSchwaCodas: { t: null } }, "must list counts by coda");
    rejects({ ...handMade, finalSchwaCodas: { t: { "n z": 2 } } }, "keys must name one coda sound");
    rejects({ ...handMade, finalSchwaCodas: { t: { n: -1 } } }, "must be a whole count");
  });

  it("lets a rule-based config change one rule by a spread, and reads an undefined rule or closure as absent", () => {
    const rules = ruleStress({ type: "initial" });
    const respread = withStress({ ...rules, secondary: { ...rules.secondary, candidateWindow: "all-nonprimary" } });
    expect(() => validateConfig(respread)).not.toThrow();
    const fitted = { fitted: handMade, nucleus: {}, primary: undefined, secondary: undefined };
    expect(() => validateConfig(withStress(fitted))).not.toThrow();
    const final = { none: { open: [1, 0, 1], closed: undefined } } as const;
    expect(() => validateConfig(withTable({ ...handMade, nuclei: { ...handMade.nuclei, final } }))).not.toThrow();
  });

  it("does not type-check a table beside a rule", () => {
    const rules = ruleStress({ type: "initial" });
    const fitted = withTable(handMade).pronunciation.stress;
    // @ts-expect-error a literal that names a table cannot name a rule
    const literal: LanguageConfig["pronunciation"]["stress"] = { fitted: handMade, nucleus: {}, primary: rules.primary };
    // @ts-expect-error a rule added to a spread of fitted stress is not a known property
    const spread: LanguageConfig["pronunciation"]["stress"] = { ...fitted, primary: rules.primary };
    for (const stress of [literal, spread]) {
      expect(() => validateConfig(withStress(stress))).toThrow("pronunciation.stress.primary cannot be set with it");
    }
  });

  it("asks a config that names neither a table nor a primary rule for the primary rule", () => {
    const neither = { nucleus: {} } as unknown as LanguageConfig["pronunciation"]["stress"];
    expect(() => validateConfig(withStress(neither))).toThrow("pronunciation.stress.primary is required");
  });

  it.each([7, 8])("rejects a table with no pattern for %i-syllable roots", count => {
    // A forced syllable count reaches 7; English's own length weights reach 8.
    const patterns = Object.fromEntries(Object.entries(handMade.patterns).filter(([key]) => key !== String(count)));
    rejects({ ...handMade, patterns }, `pronunciation.stress.fitted.patterns has no pattern for ${count}-syllable roots`);
  });

  it.each(["primary", "secondary", "rhythmic", "syllableWeight"] as const)(
    "rejects fitted stress combined with %s rules",
    key => {
      const mixed = { ...withTable(handMade).pronunciation.stress, [key]: ruleStress({ type: "initial" })[key] };
      const config = withStress(mixed as unknown as LanguageConfig["pronunciation"]["stress"]);
      expect(() => validateConfig(config)).toThrow(`pronunciation.stress.${key} cannot be set with it`);
      expect(() => createGenerator(config)).toThrow(`pronunciation.stress.${key} cannot be set with it`);
    },
  );

  it("rejects a pattern that puts a level where the nucleus counts never show it", () => {
    rejects(
      { ...handMade, patterns: { ...handMade.patterns, 3: { PSU: 1 } } },
      "puts S on a medial syllable, but pronunciation.stress.fitted.nuclei.medial counts no syllable at that level",
    );
  });

  it.each([
    ["no primary", "UU", "exactly one primary"],
    ["two primaries", "PP", "exactly one primary"],
    ["the wrong length", "PUU", "must be 2 letters"],
  ])("rejects a pattern with %s", (_name, pattern, message) => {
    rejects({ ...handMade, patterns: { ...handMade.patterns, 2: { [pattern]: 1 } } }, message);
  });

  it("rejects a syllable count written any other way than as a whole number of 2 or more", () => {
    rejects({ ...handMade, patterns: { ...handMade.patterns, "02": { PU: 1 } } }, "patterns.02 must be keyed by a syllable count of 2 or more");
    rejects({ ...handMade, patterns: { ...handMade.patterns, 1: { P: 1 } } }, "patterns.1 must be keyed by a syllable count of 2 or more");
  });

  it("rejects nucleus counts under a position it does not know, or that are not three whole counts", () => {
    rejects({ ...handMade, nuclei: { ...handMade.nuclei, middle: {} } }, "nuclei has unsupported position \"middle\"");
    const holed = [1, 0, 1];
    delete holed[1];
    for (const open of [[1, 0.5, 1], [1, 2 ** 53, 1], [1, -1, 1], [1, 1], holed]) {
      rejects(
        { ...handMade, nuclei: { ...handMade.nuclei, final: { "ɪ": { open } } } },
        "nuclei.final[\"ɪ\"].open must be three whole counts",
      );
    }
  });
});

describe("single onsets in unstressed final syllables", () => {
  const table = { ...englishConfig.pronunciation.stress.fitted!, finalOnsetsByContext: undefined };
  const original = createGenerator(withTable({ ...table, finalSingleOnsets: undefined }));
  const fitted = createGenerator(withTable(table));
  const engineDraws = (trace: WordTrace) => trace.stages.find(stage => stage.name === "engineDraws")!.after;

  it("smooths sparse counts toward the overall share without banning unseen combinations", () => {
    // Half of the 20 syllables are unstressed. Add ten observations at that share to each onset.
    const model = prepareFittedStress({ ...handMade, finalSingleOnsets: { h: [3, 7, 0], t: [0, 0, 10] } });
    expect(model.unstressedFinalOnsets.get("h")).toBeCloseTo(0.5 ** (2 / 3), 12);
    expect(model.unstressedFinalOnsets.get("t")).toBeCloseTo(1.5 ** (2 / 3), 12);
    expect(prepareFittedStress(handMade).unstressedFinalOnsets.size).toBe(0);
    expect(prepareFittedStress({ ...handMade, finalSingleOnsets: { h: [1, 1, 0] } }).unstressedFinalOnsets.size).toBe(0);
  });

  it.each(["UP", "PS"])("preserves the draw for stressed endings under %s", pattern => {
    const patterns = { ...table.patterns, 2: { [pattern]: 1 } };
    const before = createGenerator(withTable({ ...table, patterns, finalSingleOnsets: undefined }));
    const after = createGenerator(withTable({ ...englishConfig.pronunciation.stress.fitted!, patterns }));
    for (const seed of SEEDS) {
      const options = { seed, syllableCount: 2, morphology: false, trace: true } as const;
      const word = after.generateWord(options);
      expect(word.trace!.fittedStress?.pattern).toBe(pattern);
      expect(engineDraws(word.trace!)).toEqual(engineDraws(before.generateWord(options).trace!));
    }
  });

  it("changes the drawn onset before spelling while retaining the planned stress and attempt", () => {
    const options = { seed: 7_200_387, trace: true } as const;
    const before = original.generateWord(options);
    const after = fitted.generateWord(options);
    expect(after.trace!.fittedStress).toMatchObject({ pattern: "PU", planned: true });
    expect(after.trace!.fittedStress).toEqual(before.trace!.fittedStress);
    expect(after.trace!.selection!.selectedAttempt).toBe(before.trace!.selection!.selectedAttempt);
    expect(engineDraws(before.trace!)[1].onset).toEqual(["w"]);
    expect(engineDraws(after.trace!)[1].onset).toEqual(["ʃ"]);
    expect(after.trace!.repairs).toEqual([]);
    expect(after.written.clean).toBe("fercian");
    expect(after.pronunciation).toBe("ˈfɚ.ʃən");
  });

  it("uses the planned stress again when a coda drop changes the previous phone", () => {
    const options = { seed: 3_756_501_157, trace: true } as const;
    const before = original.generateWord(options).trace!;
    const after = fitted.generateWord(options).trace!;
    expect(engineDraws(after)).toEqual(engineDraws(before));
    expect(after.fittedStress?.pattern).toBe("PSU");
    const redraw = (trace: WordTrace) => trace.structural.find(event => event.event === "onsetNeighborRedraw");
    expect(redraw(before)).toMatchObject({ onsetAfter: ["h"] });
    expect(redraw(after)).toMatchObject({
      syllableIndex: 2, previousPhoneBefore: "t", previousPhoneAfter: "r", onsetBefore: ["l"], onsetAfter: ["ʃ"],
    });
  });
});

describe("single final onsets by preceding sound and planned coda length", () => {
  const table = englishConfig.pronunciation.stress.fitted!;
  const control = createGenerator(withTable({ ...table, finalOnsetsByContext: undefined }));
  const engineDraws = (trace: WordTrace) => trace.stages.find(stage => stage.name === "engineDraws")!.after;

  function favor(previous: string, onset: string, codaLength: number) {
    const counts: [number, number, number] = [0, 0, 0];
    counts[codaLength] = 1_000_000;
    return createGenerator(withTable({ ...table, finalOnsetsByContext: { [previous]: { [onset]: counts } } }));
  }

  it.each([0, 1, 2])("uses the counts after /eɪ/ with planned coda length %i", codaLength => {
    const { word, options } = findExample(({ trace }) => {
      const [first, last] = engineDraws(trace!);
      const plan = trace!.syllablePlans![1];
      return trace!.fittedStress?.pattern === "PU" && plan.onsetLength === 1 && plan.codaLength === codaLength
        && first.coda.length === 0 && first.nucleus.at(-1) === "eɪ" && last.onset[0] !== "n";
    }, {
      generator: control, options: { syllableCount: 2, morphology: false },
      property: `an unstressed final syllable after /eɪ/ with ${codaLength} coda phones`, limit: 4_000,
    });
    const before = word.trace!;
    const after = favor("eɪ", "n", codaLength).generateWord(options).trace!;
    expect(after.syllablePlans).toEqual(before.syllablePlans);
    expect(after.fittedStress).toEqual(before.fittedStress);
    expect(after.selection!.selectedAttempt).toBe(before.selection!.selectedAttempt);
    expect(engineDraws(after)[0]).toEqual(engineDraws(before)[0]);
    expect(engineDraws(after)[1].onset).toEqual(["n"]);
  });

  it("looks up the surviving phone when a coda drop triggers a redraw", () => {
    const { word, options } = findExample(({ trace }) => {
      const plan = trace!.syllablePlans![2];
      return trace!.fittedStress?.pattern.endsWith("U") === true && plan.onsetLength === 1 && plan.codaLength === 1
        && trace!.structural.some(event => event.event === "onsetNeighborRedraw" && event.syllableIndex === 2
          && event.previousPhoneAfter === "n" && event.onsetAfter[0] !== "s");
    }, {
      generator: control, options: { syllableCount: 3, morphology: false },
      property: "an unstressed final onset redrawn after /n/ with a single coda", limit: 5_000,
    });
    const before = word.trace!;
    const after = favor("n", "s", 1).generateWord(options).trace!;
    expect(engineDraws(after)).toEqual(engineDraws(before));
    expect(after.structural).toContainEqual(expect.objectContaining({
      event: "onsetNeighborRedraw", syllableIndex: 2, previousPhoneAfter: "n", onsetAfter: ["s"],
    }));
  });
});

describe("single codas after unstressed final schwa", () => {
  const table = englishConfig.pronunciation.stress.fitted!;
  const control = createGenerator(withTable({ ...table, finalSchwaCodas: undefined }));
  const fitted = createGenerator(englishConfig);
  const finalDraw = (trace: WordTrace) => trace.stages.find(stage => stage.name === "engineDraws")!.after.at(-1);

  it.each([
    { seed: 2_604_077, onset: "n", from: "m", to: "t", spelling: "cheenating" },
    { seed: 2_608_207, onset: "b", from: "n", to: "l", spelling: "frimble" },
    { seed: 2_605_334, onset: "z", from: "s", to: "m", spelling: "forkaism" },
  ])("draws the ending of $spelling before spelling or repairs", ({ seed, onset, from, to, spelling }) => {
    const before = control.generateWord({ seed, trace: true }).trace!;
    const after = fitted.generateWord({ seed, trace: true });
    expect(after.trace!.fittedStress).toEqual(before.fittedStress);
    expect(after.trace!.selection!.selectedAttempt).toBe(before.selection!.selectedAttempt);
    expect(finalDraw(before)).toMatchObject({ onset: [onset], nucleus: ["ə"], coda: [from] });
    expect(finalDraw(after.trace!)).toEqual({ ...finalDraw(before), coda: [to] });
    expect(after.trace!.repairs).toEqual([]);
    expect(after.written.clean).toBe(spelling);
  });
});

describe("planned root stress (#640 ST3)", () => {
  const generator = createGenerator(englishConfig);
  const table = englishConfig.pronunciation.stress.fitted!;
  const closures = (trace: WordTrace | undefined) => trace!.syllablePlans!.map(plan => plan.codaLength > 0);

  /**
   * The planning draw as `docs/fitted-stress.md` states it, straight from a
   * table's counts: each pattern's share of the weight for a root whose shape
   * plan closes these syllables.
   */
  function documentedPlanProbabilities(counts: FittedStressTable, closed: boolean[]): Record<string, number> {
    const levelCount = (position: StressPosition, level: number, kinds: ReadonlyArray<"open" | "closed">) =>
      Object.values(counts.nuclei[position])
        .flatMap(nucleus => kinds.map(kind => nucleus[kind]?.[level] ?? 0))
        .reduce((sum, count) => sum + count, 0);
    const factor = (index: number, level: number): number => {
      const position = positionOf(index, closed.length);
      const kind = closed[index] ? "closed" : "open";
      return (levelCount(position, level, [kind]) + 0.5) / (levelCount(position, level, ["open", "closed"]) + 1);
    };
    const weights = Object.entries(counts.patterns[closed.length]).map(([pattern, roots]): [string, number] =>
      [pattern, [...pattern].reduce((weight, letter, index) => weight * factor(index, "PSU".indexOf(letter)), roots)]);
    const total = weights.reduce((sum, [, weight]) => sum + weight, 0);
    return Object.fromEntries(weights.map(([pattern, weight]) => [pattern, weight / total]));
  }

  it("applies the pattern planned from the shape to every root of two or more syllables", () => {
    for (const seed of SEEDS) {
      for (const syllableCount of [0, 2, 4]) {
        const { trace } = generator.generateWord({ seed, syllableCount, trace: true });
        const pattern = marks(trace);
        if (pattern.length === 1) {
          expect(trace!.fittedStress, `seed ${seed}`).toBeUndefined();
          continue;
        }
        expect(trace!.fittedStress, `seed ${seed}`).toMatchObject({ pattern, planned: true });
      }
    }
  });

  it("reports the probability the documented planning formula gives the shape plan, from English's own counts", () => {
    const seen = new Set<string>();
    for (const seed of SEEDS) {
      for (const syllableCount of [2, 3, 5]) {
        const { trace } = generator.generateWord({ seed, syllableCount, trace: true });
        const closed = closures(trace);
        const { pattern, probability } = trace!.fittedStress!;
        expect(probability, `seed ${seed}, ${syllableCount} syllables`)
          .toBeCloseTo(documentedPlanProbabilities(table, closed)[pattern], 12);
        closed.forEach((isClosed, index) =>
          seen.add(`${positionOf(index, closed.length)} ${isClosed ? "closed" : "open"}`));
        for (const letter of pattern) seen.add(letter);
      }
    }
    expect([...seen].sort()).toEqual([
      "P", "S", "U", "final closed", "final open", "initial closed", "initial open", "medial closed", "medial open",
    ]);
  });

  it("draws the plan from assign_stress before any sound, so the sounds cannot change it", () => {
    let changedSounds = 0;
    for (const seed of SEEDS.slice(0, 60)) {
      const options = { seed, syllableCount: 3, morphology: false, trace: true } as const;
      const { runs } = withStageRuns(() => generator.generateWord(options));
      for (const stages of runs) {
        expect(stages.indexOf("assign_stress"), `seed ${seed}`).toBeGreaterThan(-1);
        expect(stages.indexOf("assign_stress"), `seed ${seed}`).toBeLessThan(stages.indexOf("select_segments"));
      }
      const word = generator.generateWord(options);
      const shifted = withShiftedStage("select_segments", () => generator.generateWord(options));
      if (shifted.trace!.selection!.selectedAttempt !== word.trace!.selection!.selectedAttempt) continue;
      expect(shifted.trace!.fittedStress, `seed ${seed}`).toEqual(word.trace!.fittedStress);
      if (shifted.pronunciation !== word.pronunciation) changedSounds++;
    }
    expect(changedSounds).toBeGreaterThan(10);
  });

  it("draws a nucleus for its planned level: a level the table gives one vowel draws that vowel", () => {
    // In open initial syllables only /ɪ/ is primary and every other counted vowel is unstressed,
    // so a planned primary multiplies /ɪ/ by 1 / its share and every other vowel by 1e-4.
    const others = Object.keys(table.nuclei.initial).filter(nucleus => nucleus !== "ɪ");
    const onlyIPrimary: FittedStressTable = {
      ...handMade,
      nuclei: {
        ...handMade.nuclei,
        initial: { "ɪ": { open: [1, 0, 0] }, ...Object.fromEntries(others.map(nucleus => [nucleus, { open: [0, 0, 1] }])) },
      },
    };
    const planned = createGenerator(withTable(onlyIPrimary));
    const drawn = { P: 0, U: 0 };
    for (const seed of SEEDS) {
      const { trace } = planned.generateWord({ seed, syllableCount: 2, morphology: false, trace: true });
      if (trace!.syllablePlans![0].codaLength > 0) continue;
      const level = trace!.fittedStress!.pattern[0] as "P" | "U";
      const first = trace!.stages.find(stage => stage.name === "engineDraws")!.after[0].nucleus.join(" ");
      expect(first === "ɪ", `seed ${seed}, planned ${level}`).toBe(level === "P");
      drawn[level]++;
    }
    expect(drawn.P).toBeGreaterThan(10);
    expect(drawn.U).toBeGreaterThan(10);
  });

  it("honors a custom table that zeroes a vowel in one closure without double-counting stress", () => {
    const others = Object.keys(table.nuclei.initial).filter(nucleus => nucleus !== "ɪ");
    const closedOnlyI: FittedStressTable = {
      ...handMade,
      nuclei: {
        ...handMade.nuclei,
        initial: {
          "ɪ": { open: [0, 0, 1], closed: [others.length, 0, 0] },
          ...Object.fromEntries(others.map(nucleus => [nucleus, { open: [1, 0, 0], closed: [0, 0, 1] }])),
        },
      },
    };
    const planned = createGenerator(withTable(closedOnlyI));
    const counts = { openP: 0, openPI: 0, closedP: 0, closedPI: 0 };
    for (const seed of SEEDS) {
      const { trace } = planned.generateWord({ seed, syllableCount: 2, morphology: false, trace: true });
      if (trace!.fittedStress!.pattern[0] !== "P") continue;
      const closed = trace!.syllablePlans![0].codaLength > 0;
      const first = trace!.stages.find(stage => stage.name === "engineDraws")!.after[0].nucleus.join(" ");
      if (closed) {
        counts.closedP++;
        if (first === "ɪ") counts.closedPI++;
      } else {
        counts.openP++;
        if (first === "ɪ") counts.openPI++;
      }
    }
    expect(counts.openP).toBeGreaterThan(15);
    expect(counts.openPI).toBe(0);
    expect(counts.closedP).toBeGreaterThan(15);
    expect(counts.closedPI).toBe(counts.closedP);
  });

  it("lets a custom table promote an initial unstressed vowel absent from the stress-keyed bucket", () => {
    const others = Object.keys(table.nuclei.initial).filter(nucleus => nucleus !== "ɔɪ");
    const onlyOiUnstressed: FittedStressTable = {
      ...handMade,
      nuclei: {
        ...handMade.nuclei,
        initial: {
          "ɔɪ": { open: [0, 0, 1], closed: [0, 0, 1] },
          ...Object.fromEntries(others.map(nucleus => [nucleus, { open: [1, 0, 0], closed: [1, 0, 0] }])),
        },
      },
    };
    const planned = createGenerator(withTable(onlyOiUnstressed));
    let unstressedCount = 0;
    for (const seed of SEEDS) {
      const { trace } = planned.generateWord({ seed, syllableCount: 2, morphology: false, trace: true });
      const level = trace!.fittedStress!.pattern[0] as "P" | "U";
      const first = trace!.stages.find(stage => stage.name === "engineDraws")!.after[0].nucleus.join(" ");
      expect(first === "ɔɪ", `seed ${seed}, planned ${level}`).toBe(level === "U");
      unstressedCount += level === "U" ? 1 : 0;
    }
    expect(unstressedCount).toBeGreaterThan(15);
  });
});
