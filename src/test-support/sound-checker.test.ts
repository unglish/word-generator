import { describe, expect, it } from "vitest";
import { englishConfig } from "../config/english.js";
import type { LanguageConfig } from "../config/language.js";
import { soundChecker } from "./sound-checker.js";
import { readSounds } from "./suffix-joiner.js";

/** A few Spanish rules, to show that the checker takes its language from the config. */
const spanishConfig: LanguageConfig = {
  ...englishConfig,
  phonology: {
    ...englishConfig.phonology,
    clusterLimits: {
      maxOnset: 2,
      maxCoda: 2,
      attestedOnsets: [
        ["p", "l"], ["b", "l"], ["k", "l"], ["g", "l"], ["f", "l"],
        ["p", "r"], ["b", "r"], ["t", "r"], ["d", "r"], ["k", "r"], ["g", "r"], ["f", "r"],
        ["θ", "j"], ["b", "w"],
      ],
      attestedCodas: [["n", "s"]],
    },
    codaConstraints: { allowedFinal: ["d", "l", "n", "r", "s", "θ"] },
    clusterConstraint: {
      rules: [{ mode: "ban", coda: { sounds: ["n"] }, onset: { place: ["bilabial"] } }],
      repair: "drop-coda",
    },
    bannedWordFinalCodas: undefined,
    checkedVowels: undefined,
  },
  root: {
    ...englishConfig.root,
    generationWeights: {
      ...englishConfig.root.generationWeights,
      codaLength: { ...englishConfig.root.generationWeights.codaLength, rootFinal: undefined },
    },
  },
};

const checkSpanish = soundChecker(spanishConfig);
const checkEnglish = soundChecker(englishConfig);

describe("soundChecker with Spanish rules", () => {
  it.each([
    ["flor", "ˈflɔr"], ["tres", "ˈtrɛs"], ["ciudad", "θju.ˈdɑd"], ["bueno", "ˈbwɛ.nɔ"], ["luz", "ˈluθ"],
    ["libro", "ˈli:.brɔ"], ["padre", "ˈpɑ.drɛ"], ["noche", "ˈnɔ.tʃɛ"], ["estar", "ɛs.ˈtɑr"], ["esfera", "ɛs.ˈfɛ.rɑ"],
    ["campo", "ˈkɑm.pɔ"], ["transporte", "trɑns.ˈpɔr.tɛ"],
  ])("allows %s /%s/", (_word, sounds) => {
    expect(checkSpanish(readSounds(spanishConfig, sounds))).toBeUndefined();
  });

  it.each([
    ["star", "ˈstɑr", "start"], ["sfera", "ˈsfɛ.rɑ", "start"], ["tlan", "ˈtlɑn", "start"],
    ["desk", "ˈdɛsk", "end"], ["golf", "ˈgɔlf", "end"], ["pak", "ˈpɑk", "end"],
    ["canpo", "ˈkɑn.pɔ", "join"],
  ])("refuses %s /%s/", (_word, sounds, part) => {
    expect(checkSpanish(readSounds(spanishConfig, sounds))).toBe(part);
  });

  it.each([
    ["padre", "ˈpɑ.drɛ", undefined, "vowel"],
    ["bueno", "ˈbwɛ.nɔ", undefined, "start"],
    ["star", "ˈstɑr", "start", undefined],
    ["desk", "ˈdɛsk", "end", undefined],
  ])("%s /%s/ depends on the language", (_word, sounds, spanish, english) => {
    const syllables = readSounds(englishConfig, sounds);
    expect([checkSpanish(syllables), checkEnglish(syllables)]).toEqual([spanish, english]);
  });
});
