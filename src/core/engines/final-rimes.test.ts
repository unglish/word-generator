import { describe, expect, it } from "vitest";
import { createSeededRng, englishConfig } from "../../index.js";
import { createFinalRimes, PRIOR_FINAL_RIME_SYLLABLES, smoothFinalRimes } from "./final-rimes.js";
import {
  loadFittedEngineTables, type FittedEngineTables, type FittedStressLetter, type FittedWeightedOutcome,
} from "./fitted-data.js";
import { createJointRimeOnsetEngine } from "./joint-rime-onset.js";
import { jointRimeOnsetConfigFromLanguage, rootPhonologyFromLanguage } from "./language-adapters.js";

// Without whole endings, which replace the final rime draw in most longer roots.
const tables: FittedEngineTables = { ...loadFittedEngineTables(), rootEndings: undefined };
const STRESSES = ["P", "S", "U"] as const satisfies readonly FittedStressLetter[];
const pooledTables: FittedEngineTables = { ...tables, finalRimesByLength: undefined };
const phones = (rime: string) => rime.split(" ");
const bucket = (rime: string) => Math.min(2, phones(rime).length - 1);
const total = (rows: readonly FittedWeightedOutcome[]) => rows.reduce((sum, row) => sum + row.weight, 0);

describe("root-final rimes by root length", () => {
  it.each(STRESSES)("ships length counts that add up to the pooled final:%s rows", stress => {
    const summed: Record<string, number> = {};
    for (const byStress of Object.values(tables.finalRimesByLength!)) {
      for (const [rime, count] of Object.entries(byStress[stress]!)) summed[rime] = (summed[rime] ?? 0) + count;
    }
    expect(summed).toEqual(Object.fromEntries(
      tables.rimeByPosStress[`final:${stress}`].map(({ outcome, weight }) => [outcome, weight])));
  });

  it("adds the prior at the pooled shares within each coda length", () => {
    const pooled = [
      { outcome: "eɪ t", weight: 30 }, { outcome: "ɛ t", weight: 10 },
      { outcome: "i:", weight: 5 }, { outcome: "ɛ s t", weight: 2 },
    ];
    const prior = PRIOR_FINAL_RIME_SYLLABLES;
    expect(smoothFinalRimes(pooled, { "eɪ t": 1, "ɛ t": 7 })).toEqual([
      { outcome: "eɪ t", weight: 1 + prior * 0.75 }, { outcome: "ɛ t", weight: 7 + prior * 0.25 },
      { outcome: "i:", weight: prior }, { outcome: "ɛ s t", weight: prior },
    ]);
  });

  it("has no length rows for one syllable or for a model that only pools", () => {
    expect(createFinalRimes(tables)(1)).toBeUndefined();
    expect(createFinalRimes(pooledTables)(3)).toBeUndefined();
    const rimes = createFinalRimes(tables);
    expect([2, 3, 4, 7].map(syllables => rimes(syllables)!.length)).toEqual(["2", "3", "4+", "4+"]);
    expect(rimes(7)).toBe(rimes(4));
  });

  it("turns the pooled vowel share into the length's own share", () => {
    for (const syllables of [2, 3, 4]) {
      const rimes = createFinalRimes(tables)(syllables)!;
      for (const stress of STRESSES) {
        for (const codaLength of [0, 1, 2]) {
          const share = (model: FittedEngineTables, vowel: string) => {
            const rows = model.rimeByPosStress[`final:${stress}`].filter(row => bucket(row.outcome) === codaLength);
            return total(rows.filter(row => phones(row.outcome)[0] === vowel)) / total(rows);
          };
          for (const [vowel, factor] of rimes.vowelFactors(stress, codaLength)) {
            expect(share(tables, vowel) * factor).toBeCloseTo(share(rimes.model, vowel), 12);
          }
        }
      }
    }
  });

  describe("in the engine", () => {
    // Endings every stress level has, planted so heavily that they swamp the prior.
    const planted = (rime: string) => ({ P: { [rime]: 1e7 }, S: { [rime]: 1e7 }, U: { [rime]: 1e7 } });
    const engineFor = (model: FittedEngineTables) => createJointRimeOnsetEngine(
      { ...jointRimeOnsetConfigFromLanguage(englishConfig), model }, rootPhonologyFromLanguage(englishConfig));
    const endings = (model: FittedEngineTables, syllables: number) => {
      const engine = engineFor(model);
      const plans = Array.from({ length: syllables }, () => ({ onsetLength: 1, codaLength: 1 }));
      return Array.from({ length: 300 }, (_, seed) => {
        const rand = createSeededRng(seed);
        const root = engine.buildRoot(plans, {
          targets: { phonemes: 3 * syllables, syllables, edges: { initialOnsetLength: undefined, finalCodaLength: undefined } },
          streams: () => rand,
          wordStream: () => rand,
        });
        const last = root.at(-1)!;
        return [...last.nucleus, ...last.coda].map(phone => phone.sound).join(" ");
      });
    };
    const model: FittedEngineTables = {
      ...tables, finalRimesByLength: { "2": planted("ɪ k"), "3": planted("ɪ s"), "4+": planted("ɪ t") },
    };

    it.each([[2, "ɪ k"], [3, "ɪ s"], [4, "ɪ t"], [5, "ɪ t"]] as const)(
      "ends a %i-syllable root with its own length's rime", (syllables, rime) => {
        expect(tables.rimeByPosStress["final:P"].some(row => row.outcome === rime)).toBe(true);
        const share = (from: FittedEngineTables) =>
          endings(from, syllables).filter(ending => ending === rime).length / 300;
        expect(share(pooledTables)).toBeLessThan(0.25);
        expect(share(model)).toBeGreaterThan(0.7);
      });

    it("leaves one-syllable roots alone", () => {
      expect(endings(model, 1)).toEqual(endings(pooledTables, 1));
    });
  });
});
