import { describe, expect, it } from "vitest";
import { createGenerator, englishConfig, type FittedInflections } from "../../src/index.js";
import { generateWord, inflectionGenerator, inflectionMorphology as morphology } from "./rare-endings.js";
import { chooseInflection, rootInflectionContexts, targetProbability } from "../../src/core/morphology/inflections.js";
import { findExample } from "../../src/test-support/find-example.js";
import { expectSameWordsAndDraws } from "../../src/test-support/expect-same-draws.js";

const fittedInflections: FittedInflections = {
  targets: ["ed", "ing"], alternative: "s", separateStress: true,
  counts: { "final U v": [1, 128], "final U d": [1, 32] }, oddsByFinal: {},
};
const unconditioned = createGenerator({ ...englishConfig, morphology: { ...morphology, fittedInflections: undefined } });
const prototype = createGenerator({ ...englishConfig, morphology: { ...morphology, fittedInflections } });

describe("fitted inflections (#658)", () => {
  it("redirects a compatible planned suffix before allomorph selection with the same word key", () => {
    const options = { seed: 7265, trace: true };
    const control = unconditioned.generateWord(options);
    const [word] = expectSameWordsAndDraws(() => prototype.generateWord(options),
      () => prototype.generateWord({ seed: options.seed }), "custom inflection counts");
    expect(control.written.clean).toBe("ponived");
    expect(control.trace!.morphology!.inflection).toBeUndefined();
    expect(word.written.clean).toBe("ponives");
    expect(word.trace!.random!.key).toBe(control.trace!.random!.key);
    expect(word.lexical!.root).toEqual(control.lexical!.root);
    expect(word.trace!.morphology!.inflection).toMatchObject({
      planned: "ed", selected: "s", contexts: ["final U v"],
    });
    expect(word.trace!.morphology!.realization!.suffix!.resolved.phonemes).toEqual(["z"]);
  });

  it("shrinks rare contexts, ignoring missing rows and unobserved contexts", () => {
    const model = { ...fittedInflections, counts: { broad: [32, 0], narrow: [0, 8] }, oddsByFinal: {} };
    expect(targetProbability(model, 0.5, ["broad", "absent", "narrow"])).toBeCloseTo(0.6);
    expect(targetProbability(fittedInflections, 0.4, ["unseen"])).toBe(0.4);
  });

  it("uses the rime multiplier in place of the final sound and falls back for missing rimes", () => {
    const model = {
      ...fittedInflections, counts: { "final U l": [12, 12], "rime U ə l": [20, 20] },
      oddsByFinal: { "final U l": 3 }, oddsByRime: { "rime U ə l": 0.25 },
    };
    expect(targetProbability(model, 0.5, ["final U l", "rime U ə l"])).toBeCloseTo(0.2);
    expect(targetProbability(model, 0.5, ["final U l", "rime U ɪ l"])).toBeCloseTo(0.75);
    expect(targetProbability({ ...model, oddsByRime: undefined }, 0.5, ["final U l", "rime U ə l"])).toBeCloseTo(0.75);
  });

  it("moves only excess mass and preserves relative target weights without a transfer", () => {
    const root = generateWord({ seed: 2, morphology: false, syllableCount: 1 }).lexical!.root;
    const pool = ["ed", "ing", "s"].map((name, i) => ({
      ...morphology.suffixes.find(suffix => suffix.written === name)!, frequency: [1, 3, 4][i],
    }));
    const model = { targets: ["ed", "ing"], alternative: "s", counts: { "length 1": [32, 0] }, oddsByFinal: {} };
    const select = (roll: number) => chooseInflection(model, pool, pool[2], root, roll)!;
    expect(select(0).trace).toMatchObject({ prior: 0.5, fitted: 0.75, switchProbability: 0.5 });
    expect([0.01, 0.13, 0.49, 0.5].map(roll => select(roll).affix.written)).toEqual(["ed", "ing", "ing", "s"]);
    expect(chooseInflection(model, pool, pool[0], root, 0)!.affix).toBe(pool[0]);
    pool[0].hostCondition = [{ stress: ["unstressed"] }];
    expect(chooseInflection(model, pool, pool[2], root, 0)).toBeUndefined();
  });

  it("uses the same target proportions on both sides of the group switch", () => {
    const root = generateWord({ seed: 4758 }).lexical!.root;
    const pool = ["ed", "ing", "s"].map((name, i) => ({
      ...morphology.suffixes.find(suffix => suffix.written === name)!, frequency: [1, 1, 2][i],
    }));
    const move = { from: "ed", to: "ing", probability: 0.25 };
    const model = {
      targets: ["ed", "ing"], alternative: "s", separateStress: true,
      counts: { "final P n": [16, 16] }, transferByFinal: { "final P n": move },
    };
    const pick = (odds: number, i: number, roll: number) => chooseInflection(
      { ...model, oddsByFinal: { "final P n": odds } }, pool, pool[i], root, roll,
    )!;
    // At 3:1 odds, half the -s plans enter the target group. Of those,
    // 3/8 become -ed, just as for the plans that were already targets.
    expect([0.18, 0.19, 0.5].map(roll => pick(3, 2, roll).affix.written)).toEqual(["ed", "ing", "s"]);
    expect(pick(3, 0, 0.2).affix.written).toBe("ing");
    expect(pick(3, 0, 0.25).affix.written).toBe("ed");
    // At 1:3, the first half of the roll goes to -s before any transfer.
    expect([0.49, 0.5, 0.625].map(roll => pick(1 / 3, 0, roll).affix.written)).toEqual(["s", "ing", "ed"]);
    expect(pick(1 / 3, 0, 0.5).trace).toMatchObject({
      fitted: 0.25, switchProbability: 0.625, transfer: { ...move, context: "final P n", groupSwitch: 0.5 },
    });
    expect(pick(1 / 3, 1, 0.5).affix.written).toBe("ing");
  });

  it("still looks up primary stress under S in a table without separateStress", () => {
    const root = generateWord({ seed: 4758 }).lexical!.root;
    expect(root.at(-1)!.stress).toBe("ˈ");
    const old = { targets: ["ed", "ing"], alternative: "s", counts: { "rime S əʊ n": [7, 6] }, oddsByFinal: {} };
    const planned = morphology.suffixes.find(suffix => suffix.written === "s")!;
    expect(chooseInflection(old, morphology.suffixes, planned, root, 0.5)!.trace.contexts).toEqual(["rime S əʊ n"]);
  });

  it("keeps bare output and stage draws unchanged", () => {
    const options = { seed: 2, morphology: false, trace: true };
    expectSameWordsAndDraws(() => prototype.generateWord(options), () => generateWord(options), "bare");
  });

  it("skips the English fit if a derived suffix pool omits or disables a competitor", () => {
    const { word } = findExample(candidate => candidate.trace!.morphology!.inflection?.planned === "ing",
      { generator: inflectionGenerator, property: "a planned -ing participating in the English fit", limit: 5000 });
    const root = word.lexical!.root;
    const model = morphology.fittedInflections!;
    const planned = morphology.suffixes.find(suffix => suffix.written === "ing")!;
    expect(chooseInflection(model, morphology.suffixes, planned, root, 0)!.affix.written).toBe("s");
    for (const name of ["ed", "s"]) {
      for (const suffixes of [
        morphology.suffixes.filter(suffix => suffix.written !== name),
        morphology.suffixes.map(suffix => suffix.written === name ? { ...suffix, frequency: 0 } : suffix),
      ]) {
        const config = { ...morphology, suffixes };
        expect(() => createGenerator({ ...englishConfig, morphology: config })).not.toThrow();
        expect(chooseInflection(model, suffixes, planned, root, 0)).toBeUndefined();
        expect(() => createGenerator({ ...englishConfig, morphology: { ...config, fittedInflections } })).toThrow(/inflection/);
      }
    }
  });

  it("limits a table to a whole final syllable, which can carry a zero multiplier", () => {
    const counts = { "rime U ə n": [40, 40], "syllable U ʃ ə n": [4, 40] };
    const model = { ...fittedInflections, counts, onlyContexts: ["syllable U ʃ ə n"] };
    const station = ["rime U ə n", "syllable U ʃ ə n"];
    expect(targetProbability(model, 0.4, ["rime U ə n", "syllable U t ə n"])).toBe(0.4);
    expect(targetProbability(model, 0.4, station)).toBeLessThan(0.4);
    const oddsBySyllable = { "syllable U ʃ ə n": 0 };
    expect(targetProbability({ ...model, oddsBySyllable }, 0.4, station)).toBe(0);
    expect(() => createGenerator({ ...englishConfig,
      morphology: { ...morphology, fittedInflections: { ...model, oddsBySyllable } } })).not.toThrow();
  });

  it("offers rime and syllable keys for two-syllable roots and for longer roots", () => {
    const byLength = (syllableCount: number, unit: string) => rootInflectionContexts(
      generateWord({ seed: 2, morphology: false, syllableCount }).lexical!.root, false,
    ).filter(key => key.startsWith(`${unit} `));
    for (const unit of ["rime", "syllable"]) {
      expect(byLength(1, unit)).toHaveLength(1);
      for (const [length, mark] of [[2, "2"], [3, "3+"], [4, "3+"]] as const) {
        const [pooled, split] = byLength(length, unit);
        expect(split).toBe(pooled.replace(`${unit} `, `${unit} ${mark} `));
      }
    }
  });

  it("uses broad rows for smoothing only within the configured rimes", () => {
    const counts = { "length 2": [32, 0], "rime U ɪ ŋ": [0, 32] };
    const model = { ...fittedInflections, counts, onlyContexts: ["rime U ɪ ŋ"] };
    expect(targetProbability(model, 0.5, ["length 2", "rime U ə n"])).toBe(0.5);
    expect(targetProbability(model, 0.5, ["length 2", "rime U ɪ ŋ"])).toBe(0.375);
  });

  it("keeps the target probability at zero across the entire roll interval", () => {
    const { word } = findExample(candidate => {
      const choice = candidate.trace!.morphology!.inflection;
      return choice?.planned === "ing" && choice.contexts.includes("rime U ɪ ŋ");
    }, { generator: inflectionGenerator, property: "a planned -ing after unstressed /ɪŋ/", limit: 5000 });
    const root = word.lexical!.root;
    const model = morphology.fittedInflections!;
    for (const name of ["ing", "ed", "s"]) {
      const planned = morphology.suffixes.find(suffix => suffix.written === name)!;
      for (const roll of [0, 1 - Number.EPSILON / 2]) {
        const choice = chooseInflection(model, morphology.suffixes, planned, root, roll)!;
        expect(choice.affix.written).toBe("s");
        expect(choice.trace).toMatchObject({ fitted: 0, switchProbability: name === "s" ? 0 : 1 });
      }
    }
  });

  it("rejects ambiguous groups, forbidden targets and malformed counts", () => {
    const build = (patch: Partial<FittedInflections>) => createGenerator({ ...englishConfig,
      morphology: { ...morphology, fittedInflections: { ...fittedInflections, ...patch } } });
    expect(() => build({ alternative: "ed" })).toThrow(/disjoint/);
    expect(() => build({ targets: ["missing"] })).toThrow(/inflection/);
    expect(() => build({ targets: ["ity"] })).toThrow(/stress-neutral/);
    expect(() => build({ counts: { bad: [-1, 3] } })).toThrow(/counts/);
    expect(() => build({ onlyContexts: [] })).toThrow(/onlyContexts/);
    expect(() => build({ onlyContexts: ["final U v"] })).toThrow(/onlyContexts/);
    expect(() => build({ onlyContexts: ["rime U ɪ ŋ"] })).toThrow(/onlyContexts/);
    expect(() => build({ oddsByRime: { "final U l": 2 } })).toThrow(/fittedInflections/);
    expect(() => build({ oddsByRime: { "rime U ə l": Infinity } })).toThrow(/fittedInflections/);
    const counts = { "rime U ə l": [0, 8] };
    expect(() => build({ counts, oddsByRime: { "rime U ə l": 0 } })).toThrow(/fittedInflections/);
    expect(() => build({ counts, onlyContexts: ["rime U ə l"], oddsByRime: { "rime U ə l": -1 } })).toThrow(/fittedInflections/);
    expect(() => build({ oddsBySyllable: { "rime U ə n": 2 } })).toThrow(/fittedInflections/);
    expect(() => build({ oddsBySyllable: { "syllable U ʃ ə n": 0 } })).toThrow(/fittedInflections/);
    expect(() => build({ oddsByFinal: { "final U s": 0 } })).toThrow(/fittedInflections/);
    const move = { from: "ing", to: "ed", probability: 0.1 };
    expect(() => build({ transferByFinal: { "final U d": { ...move, to: "s" } } })).toThrow(/transfer/);
    expect(() => build({ transferByFinal: { "final U d": { ...move, to: "ing" } } })).toThrow(/transfer/);
    expect(() => build({ transferByFinal: { "final U d": { ...move, probability: 1 } } })).toThrow(/transfer/);
    expect(() => build({ transferByFinal: { "rime U ə n": move } })).toThrow(/transfer/);
  });
});
