import { describe, expect, it } from "vitest";
import { createSeededRng, englishConfig } from "../../index.js";
import { rootRules } from "../root-engine.js";
import { createNucleusSampler } from "./fitted-common.js";
import { loadFittedEngineTables } from "./fitted-data.js";
import { jointRimeOnsetConfigFromLanguage, rootPhonologyFromLanguage } from "./language-adapters.js";
import { buildOnsetVowelFactors, PRIOR_ONSET_SYLLABLES } from "./onset-vowels.js";

describe("vowels after a whole onset", () => {
  it("scales each vowel by its share after the onset over the share the rows expect", () => {
    const table = { "k w": { vowels: { a: 9, i: 1 }, places: { "init:P": 6, "final:U": 4 } } };
    const factors = buildOnsetVowelFactors(table, "k w", 10, pos => pos === "init"
      ? [{ outcome: "a", weight: 1 }, { outcome: "u", weight: 1 }]
      : [{ outcome: "a", weight: 2 }, { outcome: "i", weight: 2 }])!;
    // The rows expect a half "a", a fifth "i" and 0.3 "u" across the onset's ten syllables.
    expect(factors.get("a")).toBeCloseTo((9 + 10 * 0.5) / 20 / 0.5, 12);
    expect(factors.get("i")).toBeCloseTo((1 + 10 * 0.2) / 20 / 0.2, 12);
    expect(factors.get("u")).toBeCloseTo((10 * 0.3) / 20 / 0.3, 12);
    expect(buildOnsetVowelFactors(table, "g w", 10, () => [])).toBeUndefined();
  });

  const tables = loadFittedEngineTables();
  const lastSoundOnly = { ...tables, onsetVowels: undefined };
  const rules = rootRules(jointRimeOnsetConfigFromLanguage(englishConfig), rootPhonologyFromLanguage(englishConfig));
  const phones = (sounds: string[]) => sounds.map(sound => rules.tables.phonemeBySound.get(sound)!);
  const stress = { key: "init P", level: "P" as const, byNucleus: new Map(), byNucleusProbability: new Map() };
  const draws = (model: typeof tables, pos: "mono" | "init", onset: string[], codaLength?: number) => {
    const sampler = createNucleusSampler(model, rules);
    const rand = createSeededRng(688);
    return Array.from({ length: 4000 }, () =>
      sampler(pos, phones(onset), rand, undefined, pos === "mono" ? undefined : stress, codaLength)[0].sound);
  };
  const oo = (sounds: string[]) => sounds.filter(sound => sound === "u").length;

  it("tells \"kw\" from \"w\"", () => {
    expect(draws(lastSoundOnly, "init", ["k", "w"])).toEqual(draws(lastSoundOnly, "init", ["w"]));
    expect(tables.onsetVowels!["k w"].vowels.u).toBeUndefined();
    expect(oo(draws(tables, "init", ["k", "w"]))).toBeLessThan(oo(draws(lastSoundOnly, "init", ["k", "w"])) / 2);
  });

  it("moves one-syllable roots less than longer ones", () => {
    expect(PRIOR_ONSET_SYLLABLES.mono).toBeGreaterThan(PRIOR_ONSET_SYLLABLES.longer);
    const kept = (pos: "mono" | "init", coda?: number) =>
      oo(draws(tables, pos, ["k", "w"], coda)) / oo(draws(lastSoundOnly, pos, ["k", "w"], coda));
    expect(kept("mono", 1)).toBeLessThan(1);
    expect(kept("mono", 1)).toBeGreaterThan(kept("init"));
  });

  it("leaves an onset the dictionary lacks to its last sound", () => {
    const others = Object.fromEntries(Object.entries(tables.onsetVowels!).filter(([onset]) => onset !== "k w"));
    expect(draws({ ...tables, onsetVowels: others }, "init", ["k", "w"])).toEqual(draws(lastSoundOnly, "init", ["k", "w"]));
  });
});
