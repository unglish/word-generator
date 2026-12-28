import { describe, expect, it } from "vitest";
import { createGenerator, englishConfig, validateConfig } from "../index.js";

describe("public language sections", () => {
  it("rejects a flat config and misplaced overrides instead of silently ignoring them", () => {
    const { phonology, root, targets, spelling, ...rest } = englishConfig;
    const flat = { ...rest, ...phonology, ...root, ...targets, ...spelling };
    // @ts-expect-error Simulate a JavaScript caller using the old format.
    expect(() => createGenerator(flat)).toThrow("phonology config is required");
    const mixed = { ...englishConfig, rootEngine: "other" };
    expect(() => createGenerator(mixed)).toThrow("LanguageConfig has unsupported field \"rootEngine\"");
    const misplaced = { ...englishConfig, root: { ...root, rootEngine: "other" } };
    expect(() => validateConfig(misplaced)).toThrow("root has unsupported field \"rootEngine\"");
    const pronunciation = { ...rest.pronunciation, stress: phonology.stress };
    expect(() => validateConfig({ ...englishConfig, pronunciation })).toThrow("pronunciation has unsupported field \"stress\"");
  });

  it("validates vowel reduction separately from root sampling", () => {
    for (const rootRepetition of [{ minimumNucleusSyllables: 2 }, { tripleReductionMultiplier: -1 }]) {
      const pronunciation = { ...englishConfig.pronunciation, rootRepetition };
      expect(() => validateConfig({ ...englishConfig, pronunciation })).toThrow("pronunciation.rootRepetition");
    }
  });

  it("checks that spelling covers the phonology even before building a generator", () => {
    const config = {
      ...englishConfig,
      spelling: { ...englishConfig.spelling, fallbackSpellings: {} },
    };
    for (const check of [validateConfig, createGenerator]) {
      expect(() => check(config)).toThrow(/fallbackSpellings spells \/ɜ\//);
    }
  });
});
