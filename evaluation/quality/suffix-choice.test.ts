import { describe, expect, it } from "vitest";
import { createGenerator, englishConfig } from "../../src/index.js";
import type { Affix } from "../../src/config/language.js";
import type { Syllable } from "../../src/types.js";
import { rootInflectionContexts } from "../../src/core/morphology/inflections.js";
import { resolvePlanForRoot } from "../../src/core/morphology/plan.js";
import { suffixLift, type FittedSuffixes } from "../../src/core/morphology/suffix-choice.js";
import { findExample } from "../../src/test-support/find-example.js";
import { expectSameWordsAndDraws } from "../../src/test-support/expect-same-draws.js";
import table from "../../src/config/data/american/fitted-suffixes-v1.json" with { type: "json" };
import stacked from "../../src/config/data/american/stacked-suffixes-v1.json" with { type: "json" };
import { rareEndings } from "./rare-endings.js";

const model: FittedSuffixes = { ...table, balance: stacked.balance };
const morphology = englishConfig.morphology!;
const fitted = createGenerator(englishConfig);
const plain = createGenerator({ ...englishConfig, morphology: { ...morphology, fittedSuffixes: undefined } });

/** The exact share of each finished suffix, over every planned suffix, redraw and roll. */
function resolvedShares(root: readonly Syllable[], steps = 400): Map<string, number> {
  const shares = new Map<string, number>();
  const add = (suffix: Affix, weight: number) => {
    for (let i = 0; i < steps; i++) {
      // A redraw and the roll are independent. Stride through the redraws so each roll meets many.
      const redraw = ((i * 149) % steps + 0.5) / steps;
      const { plan } = resolvePlanForRoot(morphology, { template: "suffixed", suffix, suffixRoll: (i + 0.5) / steps }, root, () => redraw);
      shares.set(plan.suffix!.written, (shares.get(plan.suffix!.written) ?? 0) + weight / steps);
    }
  };
  const total = morphology.suffixes.reduce((sum, suffix) => sum + suffix.frequency, 0);
  for (const suffix of morphology.suffixes) add(suffix, suffix.frequency / total);
  return shares;
}

describe("fitted suffixes (#658)", () => {
  it("is default English's suffix choice", () => {
    expect(morphology.fittedSuffixes).toEqual(model);
  });

  it.each([
    ["an open final vowel, where many suffixes are redrawn", (root: Syllable[]) => root.length > 1 && !root.at(-1)!.coda.length],
    ["a final consonant", (root: Syllable[]) => root.length > 1 && root.at(-1)!.coda.length === 1],
    ["one syllable", (root: Syllable[]) => root.length === 1 && root[0].coda.length === 1],
  ] as const)("gives a root with %s the fitted share of each suffix", (_, matches) => {
    const { word } = findExample(candidate => matches(candidate.lexical!.root),
      { property: "a bare root of this shape", limit: 200, generator: createGenerator({ ...englishConfig, morphology: { ...morphology, enabled: false } }) });
    const root = word.lexical!.root;
    const lift = suffixLift(model, rootInflectionContexts(root, true));
    const weight = ({ written, frequency }: Affix) => frequency * lift(written) * (model.balance![written] ?? 1);
    const shares = resolvedShares(root);
    const hosted = morphology.suffixes.filter(suffix => shares.has(suffix.written));
    const total = hosted.reduce((sum, suffix) => sum + weight(suffix), 0);
    for (const suffix of hosted) {
      expect(shares.get(suffix.written), suffix.written).toBeCloseTo(weight(suffix) / total, 2);
    }
  });

  it("changes only the suffix, and leaves the root and the random draws alone", () => {
    let changed = 0;
    for (let seed = 0; seed < 400; seed++) {
      const [word] = expectSameWordsAndDraws(() => fitted.generateWord({ seed, trace: true }), () => fitted.generateWord({ seed }), String(seed));
      const before = plain.generateWord({ seed, trace: true });
      const choice = word.trace!.morphology?.suffixChoice;
      expect(word.trace!.morphology?.template).toBe(before.trace!.morphology?.template);
      expect(word.trace!.morphology?.prefix).toBe(before.trace!.morphology?.prefix);
      expect(choice?.planned).toBe(before.trace!.morphology?.suffix);
      if (!choice || choice.selected === choice.planned) expect(word.written.clean).toBe(before.written.clean);
      else {
        changed++;
        expect(choice.roll).toBeGreaterThanOrEqual(choice.keep);
      }
    }
    expect(changed).toBeGreaterThan(10);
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
    const { word } = findExample(candidate => {
      const contexts = rootInflectionContexts(candidate.lexical!.root, true);
      return ["ed", "ing"].includes(candidate.trace!.morphology?.suffixChoice?.planned ?? "") && contexts.includes("rime U ɪ v");
    }, { property: "a planned -ed or -ing after a root like native", limit: 5_000, generator: fitted });
    const shares = resolvedShares(word.lexical!.root);
    expect([shares.get("ed") ?? 0, shares.get("ing") ?? 0]).toEqual([0, 0]);
  });

  it("never brings back a suffix the config turned off", () => {
    const onlyNess = createGenerator({ ...englishConfig, morphology: { ...morphology,
      suffixes: morphology.suffixes.map(suffix => ({ ...suffix, frequency: suffix.written === "ness" ? 1 : 0 })) } });
    const seen = new Set<string | undefined>();
    for (let seed = 0; seed < 200; seed++) seen.add(onlyNess.generateWord({ seed, trace: true }).trace!.morphology?.suffix);
    expect([...seen].filter(Boolean)).toEqual(["ness"]);
  });

  it.each([
    [{ ...model, priorPerSuffix: 0 }, "model"],
    [{ ...model, never: { "rime U i:": ["s"] } }, "never"],
    [{ ...model, totals: {} }, "totals"],
    [{ ...model, balance: { s: 0 } }, "balance"],
    [{ ...model, contexts: { "length 2": { s: -1 } } }, "length 2"],
    [{ ...model, contexts: { "length 2": { zzz: 1 } } }, "no total"],
  ])("rejects an invalid table (%#)", (fittedSuffixes, message) => {
    expect(() => createGenerator({ ...englishConfig, morphology: { ...morphology, fittedSuffixes } })).toThrow(message);
  });

  it("rejects both suffix choices at once", () => {
    expect(() => createGenerator({ ...englishConfig, morphology: { ...morphology,
      fittedInflections: rareEndings } })).toThrow("only one");
  });
});
