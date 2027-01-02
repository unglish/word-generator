/** How long a root is, and how many consonants the plan gives each of its syllables. */
import { describe, expect, it } from "vitest";
import type { FittedRootConfig, LanguageConfig } from "../config/language.js";
import { createGenerator, englishConfig } from "../index.js";
import { createRootLengths } from "./root-lengths.js";

const { root, phonology } = englishConfig;
if (root.engine !== "joint-rime-onset") throw new Error("English is fitted.");

describe("root lengths", () => {
  const limits = { maxOnset: 3, maxCoda: 3 };
  const draw = (lengths: LanguageConfig["rootLengths"], roll: number, syllables?: number, cluster = limits) =>
    Object.values(createRootLengths(lengths, cluster)(() => roll, syllables)).sort().join(" in ");
  const lengths = { 4: { 2: 1 }, 6: { 2: 3, 3: 1 } };

  it("draw the sounds first, then the syllables", () => {
    const drawn = [0.1, 0.19, 0.21, 0.74, 0.76].map((roll) => createRootLengths(lengths, limits)(() => roll));
    expect(drawn).toEqual([[4, 2], [4, 2], [6, 2], [6, 2], [6, 3]].map(([phonemes, syllables]) => ({ phonemes, syllables })));
  });

  it.each([
    ["the sounds that such roots have", 2, 0.9, "2 in 6"], ["the same, if only some roots have it", 3, 0, "3 in 6"],
    ["the sounds of any root that it could hold", 5, 0, "5 in 6"], ["at least one sound for each syllable", 7, 0, "7 in 7"],
  ])("give a chosen number of syllables %s", (_, syllables, roll, expected) => {
    expect(draw(lengths, roll, syllables)).toBe(expected);
  });

  it("keep to what the clusters can hold", () => {
    const open = { maxOnset: 1, maxCoda: 0 };
    expect(createRootLengths(lengths, open)(() => 0.5)).toEqual({ phonemes: 6, syllables: 3 });
    expect(createRootLengths({ 9: { 2: 1 } }, open)(() => 0, 2)).toEqual({ phonemes: 5, syllables: 2 });
  });
});

describe("root edges", () => {
  /** English roots of one length. Nothing but the plan keeps two vowels apart or together. */
  function plansOf(phonemes: number, syllables: number, edges: Partial<FittedRootConfig>, guard = 100, clusters: Partial<LanguageConfig["phonology"]["clusterLimits"]> = {}) {
    const { hiatusPolicy } = root;
    const config = {
      ...englishConfig, rootLengths: { [phonemes]: { [syllables]: 1 } }, phonology: { ...phonology, clusterLimits: { ...phonology.clusterLimits, ...clusters } },
      root: { ...root, ...edges, hiatusPolicy: hiatusPolicy && { ...hiatusPolicy, planGuardProbability: guard } },
    };
    return createGenerator(config).generateWords(400, { seed: 1, morphology: false, trace: true }).map(({ trace, lexical }) => {
      const plan = trace?.syllablePlans ?? [];
      const bridged = trace?.structural.flatMap((entry) => entry.event === "vowelHiatusFallback" ? [entry.rightSyllableIndex] : []) ?? [];
      const open = plan.flatMap(({ onsetLength }, i) => i > 0 && !onsetLength && !plan[i - 1].codaLength ? [i] : []);
      const touching = lexical?.root.flatMap(({ onset }, i, all) => i > 0 && !onset.length && !all[i - 1].coda.length ? [i] : []);
      return { plan, open: open.join(), bridged, touching, sounds: plan.reduce((sum, { onsetLength, codaLength }) => sum + 1 + onsetLength + codaLength, 0) };
    });
  }

  it("have the lengths that roots of that size have, and leave the rest to the middle", () => {
    const plans = plansOf(7, 2, {
      finalCodaCounts: { "n,t": 1 }, finalCodaLengths: { 2: { 7: [[0, 1], [2, 1]] } },
      initialOnsetLengths: { 2: { 7: { 0: [[0, 1]], 2: [[1, 1], [3, 1], [4, 1_000]] } } }, vowelPairs: { 2: { 0: { "1": 1 } } },
    });
    expect(new Set(plans.map(({ sounds }) => sounds))).toEqual(new Set([7]));
    // An onset of four is longer than the language allows.
    expect(new Set(plans.map(({ plan }) => `${plan[0].onsetLength}:${plan[1].codaLength}`))).toEqual(new Set(["0:0", "1:2", "3:2"]));
  });

  const edges = (vowelPairs: FittedRootConfig["vowelPairs"], phonemes: number) => ({
    initialOnsetLengths: { 3: { [phonemes]: { 1: [[1, 1]] } } } as const, finalCodaLengths: { 3: { [phonemes]: [[1, 1]] } } as const, finalCodaCounts: { n: 1 }, vowelPairs,
  });

  it("put two vowels together as often as roots with as many consonants between", () => {
    // Seven sounds less three vowels and two at the edges leave two in the middle.
    const plans = plansOf(7, 3, edges({ 3: { 2: { "": 3, "1": 1 }, 1: { "2": 5 } } }, 7));
    expect(new Set(plans.map(({ open }) => open))).toEqual(new Set(["", "1"]));
    expect(plans.filter(({ open }) => open === "1").length / plans.length).toBeCloseTo(0.25, 1);
  });

  it("keep a planned pair open, and bridge every other gap", () => {
    const plans = plansOf(7, 3, edges({ 3: { 2: { "1": 1 } } }, 7), 0);
    expect(plans.filter(({ open, touching, bridged }) => !open.startsWith("1") || !touching?.includes(1) || bridged.includes(1))).toEqual([]);
    expect(plansOf(7, 3, edges({ 3: { 2: { "": 1 } } }, 7), 0).some(({ bridged }) => bridged.length > 0)).toBe(true);
  });

  it("leave out a pair that would put more consonants elsewhere than fit", () => {
    const pairs = edges({ 3: { 3: { "1": 1 } } }, 8);
    expect(new Set(plansOf(8, 3, pairs).map(({ open }) => open))).toEqual(new Set(["1"]));
    expect(new Set(plansOf(8, 3, pairs, 100, { maxOnset: 1, maxCoda: 1 }).map(({ open }) => open))).toEqual(new Set([""]));
  });

  it("favor the second vowels that roots have after the first", () => {
    const vowelPairs = { "i:": { "ə": 1_000_000 }, u: { "ɪ": 1_000_000 } };
    const pairsWith = (tables: typeof root.fittedRoots) => createGenerator({ ...englishConfig, root: { ...root, fittedRoots: { ...tables, rootEndings: {} } } })
      .generateWords(3_000, { seed: 1, syllableCount: 3, morphology: false, trace: true }).flatMap(({ trace }) => {
        const drawn = trace?.stages.find(({ name }) => name === "engineDraws")?.after ?? [];
        return drawn.flatMap(({ onset, nucleus }, i) => i > 0 && !onset.length && !drawn[i - 1].coda.length ? [`${drawn[i - 1].nucleus[0]} ${nucleus[0]}`] : []);
      });
    expect(pairsWith(root.fittedRoots)).toContain("i: ɪ");
    const pairs = pairsWith({ ...root.fittedRoots, vowelPairs });
    expect(pairs).toEqual(expect.arrayContaining(["i: ə", "u ɪ"]));
    expect(pairs).not.toContain("i: ɪ");
  });
});
