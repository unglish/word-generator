import { describe, expect, it } from "vitest";
import { createGenerator, englishConfig, validateConfig, validateJunction } from "../index.js";
import type { LanguageConfig } from "../config/language.js";

const phones = (...sounds: string[]) => sounds.map((sound) => englishConfig.phonology.phonemes.find((p) => p.sound === sound)!);
const exempting = (...exempt: string[]): LanguageConfig => ({ ...englishConfig, phonology: { ...englishConfig.phonology, sonorityConstraints: { exempt } } });
const isVoicelessStop = (sound: string | undefined) => ["p", "t", "k"].includes(sound ?? "");

describe("sounds that may break the sonority order", () => {
  it("joins syllables around the config's own exempt sounds", () => {
    // *mon.ster*: the onset "st" falls in sonority where it should rise.
    expect(validateJunction(phones("n"), phones("s", "t"), englishConfig)).toBe(true);
    expect(validateJunction(phones("n"), phones("s", "t"), exempting())).toBe(false);
    expect(validateJunction(phones("n"), phones("ʃ", "t"), englishConfig)).toBe(false);
    expect(validateJunction(phones("n"), phones("ʃ", "t"), exempting("ʃ"))).toBe(true);
  });

  it("opens syllables with an exempt sound and a voiceless stop where the config lists no onsets", () => {
    const stopSecond = (config: LanguageConfig) => new Set(createGenerator({
      ...config, phonology: { ...config.phonology, clusterLimits: { ...englishConfig.phonology.clusterLimits!, attestedOnsets: undefined } },
    }).generateWords(2_000, { seed: 1, morphology: false }).flatMap(({ syllables }) => syllables)
      .filter(({ onset }) => isVoicelessStop(onset[1]?.sound)).map(({ onset }) => onset[0].sound));
    expect(stopSecond(englishConfig)).toEqual(new Set(["s"]));
    expect(stopSecond(exempting())).toEqual(new Set());
  });

  it("rejects an exempt sound the inventory lacks", () => {
    expect(() => validateConfig(exempting("?"))).toThrow("sonorityConstraints.exempt contains unknown phoneme");
  });
});
