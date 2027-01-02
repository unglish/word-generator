import { describe, expect, it } from "vitest";
import table from "../../src/config/data/american/fitted-suffixes-v1.json" with { type: "json" };
import type { Affix } from "../../src/config/language.js";
import { createAffixFitter } from "../../src/core/morphology/plan.js";
import { suffixContexts, suffixLift, type FittedSuffixes } from "../../src/core/morphology/suffix-choice.js";
import { createGenerator, englishConfig, generateWord } from "../../src/index.js";
import { readSounds } from "../../src/test-support/sounds.js";
import type { Phoneme, Syllable } from "../../src/types.js";

const { morphology } = englishConfig;
const model = morphology?.fittedSuffixes;
if (!morphology || !model) throw new Error("English chooses its suffixes from a dictionary's counts.");
const { suffixes } = morphology;
const withMorphology = (change: Partial<typeof morphology>) => createGenerator({ ...englishConfig, morphology: { ...morphology, ...change } });
const fitter = createAffixFitter(morphology);

/** The exact share of each finished suffix, over every planned suffix, redraw and roll. */
function finishedShares(root: readonly Syllable[], steps = 400): Map<string, number> {
  const shares = new Map<string, number>();
  const total = suffixes.reduce((sum, { frequency }) => sum + frequency, 0);
  for (const suffix of suffixes) {
    for (let i = 0; i < steps; i++) {
      // A redraw and the roll are independent. Stride through the redraws so each roll meets many.
      const redraw = ((i * 149) % steps + 0.5) / steps;
      const plan = { template: "suffixed", suffix, suffixRoll: (i + 0.5) / steps, secondRoll: 1 } as const;
      const written = fitter.fit(plan, root, () => redraw, undefined).suffix?.written ?? "none";
      shares.set(written, (shares.get(written) ?? 0) + suffix.frequency / total / steps);
    }
  }
  return shares;
}

function contextsOf(root: readonly Syllable[]): string[] {
  const { onset, nucleus, coda, stress } = root[root.length - 1];
  const [first, vowel, last] = [onset, nucleus, coda].map((sounds: readonly Phoneme[]) => sounds.map(({ sound }) => sound));
  return suffixContexts(root.length, { onset: first, nucleus: vowel, coda: last, stress });
}

describe("fitted suffixes (#658)", () => {
  it.each([
    ["an open final vowel, where many suffixes are redrawn", "ˈkæ.ti:"],
    ["a final consonant", "ˈsɛ.kənd"],
    ["one syllable", "ˈbʊk"],
  ])("gives a root with %s the fitted share of each suffix", (_, sounds) => {
    const root = readSounds(englishConfig, sounds);
    const lift = suffixLift(model, contextsOf(root));
    const weight = ({ written, frequency }: Affix) => frequency * lift(written) * (model.balance?.[written] ?? 1);
    const shares = finishedShares(root);
    const hosted = suffixes.filter(({ written }) => shares.has(written));
    expect(hosted.length).toBeGreaterThan(10);
    const total = hosted.reduce((sum, suffix) => sum + weight(suffix), 0);
    for (const suffix of hosted) expect(shares.get(suffix.written), suffix.written).toBeCloseTo(weight(suffix) / total, 2);
  });

  it("changes only the suffix of a word, and only where the root calls for it", () => {
    const plain = withMorphology({ fittedSuffixes: undefined });
    const pairs = Array.from({ length: 400 }, (_, seed) => [generateWord, plain.generateWord].map(make => make({ seed, trace: true })));
    for (const [word, before] of pairs) {
      const [after, planned] = [word, before].map(({ trace }) => trace?.morphology);
      expect([after?.template, after?.prefix, after?.suffixChoice?.planned]).toEqual([planned?.template, planned?.prefix, planned?.suffix]);
      expect(word.lexical?.root.length).toBe(before.lexical?.root.length);
    }
    const isChanged = ([{ trace }]: typeof pairs[number]) => trace?.morphology?.suffix !== trace?.morphology?.suffixChoice?.planned;
    expect(pairs.filter(isChanged).length).toBeGreaterThan(10);
    const same = pairs.filter(pair => !isChanged(pair));
    expect(same.map(([word]) => word.written.clean)).toEqual(same.map(([, before]) => before.written.clean));
  });

  it("smooths each row toward the broader one before it", () => {
    const small: FittedSuffixes = { priorPerSuffix: 5, totals: { s: 80, ly: 20 }, contexts: { "length 2": { s: 5, ly: 5 }, "rime U i:": { ly: 20 } } };
    // Two suffixes borrow 10 observations: (5 + 10 × 0.2) / 20. One borrows 5: (20 + 5 × 0.35) / 25.
    expect(suffixLift(small, [])("ly")).toBe(1);
    expect(suffixLift(small, ["length 2"])("ly")).toBeCloseTo(0.35 / 0.2);
    expect(suffixLift(small, ["length 2", "rime U i:"])("ly")).toBeCloseTo(0.87 / 0.2);
    expect(suffixLift(small, ["length 2"])("ness")).toBe(1);
  });

  it("never puts -ed or -ing on an ending that rules them out", () => {
    expect(Object.keys(table.never)).toEqual(expect.arrayContaining(["rime U ɪ ŋ", "rime U ɪ v", "rime U ɪ s t", "rime U ɪ d", "rime U ə d"]));
    const shares = finishedShares(readSounds(englishConfig, "ˈneɪ.tɪv"));
    expect(shares.get("ly")).toBeGreaterThan(0);
    expect([shares.get("ed"), shares.get("ing")]).toEqual([undefined, undefined]);
  });

  it("never brings back a suffix the config turned off", () => {
    const onlyNess = withMorphology({ suffixes: suffixes.map(suffix => ({ ...suffix, frequency: suffix.written === "ness" ? 1 : 0 })) });
    const seen = Array.from({ length: 200 }, (_, seed) => onlyNess.generateWord({ seed, trace: true }).trace?.morphology?.suffix);
    expect([...new Set(seen.filter(Boolean))]).toEqual(["ness"]);
  });
});
