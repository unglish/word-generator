import { describe, expect, it } from "vitest";
import { englishConfig } from "../../config/english.js";
import { phonemes } from "../../elements/phonemes.js";
import type { Syllable } from "../../types.js";
import { applyBoundaryTransformsDetailed } from "./attach.js";

const phoneme = (sound: string) => phonemes.find((candidate) => candidate.sound === sound)!;
const spellingRules = (written: string) =>
  englishConfig.morphology!.suffixes.find((suffix) => suffix.written === written)!.boundaryTransforms!;

describe("English -al and -ous", () => {
  const weakL: Syllable = { onset: [phoneme("b")], nucleus: [phoneme("ə")], coda: [phoneme("l")] };

  it.each(["al", "ous"])("writes a root's -le as -ul before -%s", (suffix) => {
    expect(applyBoundaryTransformsDetailed("fable", spellingRules(suffix), weakL, suffix).written).toBe("fabul");
    expect(applyBoundaryTransformsDetailed("carnivel", spellingRules(suffix), weakL, suffix).written).toBe("carnivel");
  });

  it("keeps the ordinary silent e rule for other sounds and suffixes", () => {
    const fullVowel: Syllable = { ...weakL, nucleus: [phoneme("aɪ")] };
    expect(applyBoundaryTransformsDetailed("exile", spellingRules("al"), fullVowel, "al").written).toBe("exil");
    expect(applyBoundaryTransformsDetailed("stable", spellingRules("ize"), weakL, "ize").written).toBe("stabl");
  });
});
