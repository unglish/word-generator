import { describe, expect, it } from "vitest";
import { createGenerator, createSeededRng, englishConfig, type WordTrace } from "../../src/index.js";
import { generateWord, inflectionMorphology as morphology } from "./rare-endings.js";
import { targetProbability } from "../../src/core/morphology/inflections.js";
import { findExample } from "../../src/test-support/find-example.js";
import { expectSameWordsAndDraws } from "../../src/test-support/expect-same-draws.js";
import fittedInflections from "../corpus/english-inflections-v1.json" with { type: "json" };

const unconditioned = createGenerator({ ...englishConfig, morphology: { ...morphology, fittedInflections: undefined } });

// The host check runs before any vowel changes at the suffix boundary.
function weakIngHost(trace: WordTrace): boolean {
  const root = trace.stages.find(stage => stage.name === "repairAffixBoundaryNucleus" ||
    stage.name === "assembleMorphology")?.before;
  if (!root || root.length < 2) return false;
  const last = root.at(-1)!;
  return !last.stress && last.nucleus.join(" ") === "ɪ" && last.coda.join(" ") === "ŋ";
}

describe("English fitted inflections (#658)", () => {
  it.each(["ing", "ed"])("always selects -s for a planned -%s after unstressed /ɪŋ/", planned => {
    const { word: control, options } = findExample(candidate =>
      candidate.trace!.morphology!.suffix === planned && weakIngHost(candidate.trace!),
    { generator: unconditioned, property: `unstressed /ɪŋ/ before -${planned}`, limit: 5000 });
    const [word] = expectSameWordsAndDraws(() => generateWord(options),
      () => generateWord({ ...options, trace: false }), "unstressed /ɪŋ/");
    expect(word.lexical!.root).toEqual(control.lexical!.root);
    const decision = word.trace!.morphology!.inflection!;
    expect(decision).toMatchObject({
      planned, selected: "s", fitted: 0, switchProbability: 1, calibration: { context: "rime U ɪ ŋ", multiplier: 0 },
    });
    expect(word.trace!.morphology!.realization!.suffix!.resolved.phonemes).toEqual(["z"]);
    expect(word.trace!.morphology!.syllableReduction, "the syllables of -s").toBe(0);
  });

  it.each(["monosyllabic", "stressed"])("leaves %s /ɪŋ/ alone", kind => {
    const { word: control, options } = findExample(candidate => {
      const root = candidate.lexical!.root, last = root.at(-1)!;
      const matches = kind === "monosyllabic" ? root.length === 1 : root.length > 1 && !!last.stress;
      return matches && last.nucleus[0].sound === "ɪ" && last.coda.length === 1 && last.coda[0].sound === "ŋ" &&
        ["ed", "ing", "s"].includes(candidate.trace!.morphology!.suffix ?? "");
    }, { generator: unconditioned, property: `a suffix after ${kind} /ɪŋ/`, limit: 40000 });
    const word = generateWord(options);
    expect(word.trace!.morphology!.inflection).toBeUndefined();
    expect(word).toEqual(control);
  });

  it("gives each default ending the dictionary's own share of -ed and -ing", () => {
    const model = morphology.fittedInflections!;
    const weight = (name: string) => morphology.suffixes.find(suffix => suffix.written === name)!.frequency;
    const targets = weight("ed") + weight("ing");
    const prior = targets / (targets + weight("s"));
    expect(Object.keys(model.counts).sort()).toEqual([...model.onlyContexts!].sort());
    const table = fittedInflections.counts as Record<string, number[]>;
    const short = model.counts["rime 2 U i:"], long = model.counts["rime 3+ U i:"];
    expect([short[0] + long[0], short[1] + long[1]]).toEqual(table["rime U i:"]);
    for (const [key, [verb, plural]] of Object.entries(model.counts)) {
      if (!key.endsWith(" i:")) expect([verb, plural], key).toEqual(table[key]);
      expect(targetProbability(model, prior, [key]), key).toBeCloseTo(verb / (verb + plural), 3);
    }
  });

  it("changes only planned -ed and -ing after the listed endings across a paired stream", () => {
    const before = createSeededRng(69212153);
    const after = createSeededRng(69212153);
    const listed = new Set(morphology.fittedInflections!.onlyContexts);
    const unexpected: number[] = [];
    const changed = new Set<string>();
    for (let i = 0; i < 7000; i++) {
      const control = unconditioned.generateWord({ rand: before, trace: true });
      const word = generateWord({ rand: after, trace: true });
      const a = control.trace!, b = word.trace!;
      const choice = b.morphology!.inflection;
      const suffix = a.morphology!.suffix;
      const ending = choice?.contexts.find(key => listed.has(key));
      if (a.random!.key !== b.random!.key || a.morphology!.prefix !== b.morphology!.prefix ||
        a.morphology!.template !== b.morphology!.template || (choice && !ending)) unexpected.push(i);
      if (ending && (suffix === "ed" || suffix === "ing") && choice!.roll < choice!.switchProbability) {
        changed.add(ending);
        if (b.morphology!.suffix !== "s") unexpected.push(i);
      } else if (word.written.clean !== control.written.clean) unexpected.push(i);
    }
    expect(unexpected).toEqual([]);
    expect(changed).toEqual(listed);
  });
});
