import { describe, expect, it } from "vitest";
import { englishConfig } from "../../config/english.js";
import { phonemes } from "../../elements/phonemes.js";
import type { Syllable, WordGenerationContext } from "../../types.js";
import { buildRuntime } from "../generate.js";
import { applyMorphology } from "./attach.js";

const runtime = buildRuntime(englishConfig);

const phoneme = (sound: string) => phonemes.find((candidate) => candidate.sound === sound)!;
const syllable = (onset: string, nucleus: string, coda: string[], stress?: Syllable["stress"]): Syllable =>
  ({ onset: [phoneme(onset)], nucleus: [phoneme(nucleus)], coda: coda.map(phoneme), stress });

function attach(written: string, syllables: Syllable[], suffixWritten: string) {
  const suffix = englishConfig.morphology!.suffixes.find((candidate) => candidate.written === suffixWritten)!;
  const context: WordGenerationContext = {
    word: { syllables, written: { clean: written, hyphenated: written }, pronunciation: "" },
    syllableCount: syllables.length, currSyllableIndex: 0, rand: () => 0.5,
  };
  applyMorphology(runtime, context, { template: "suffixed", suffix });
  return { written: context.word.written.clean, final: context.word.syllables[syllables.length - 1].coda.at(-1)!.sound };
}

const critic = () => [syllable("r", "ɪ", [], "ˈ"), syllable("t", "ɪ", ["k"])];

describe("English root-final k before a suffix in i", () => {
  it.each(["ity", "ize", "ism", "ist"])("softens a weak -ic and keeps its c before -%s", (suffix) => {
    expect(attach("critic", critic(), suffix)).toEqual({ written: `critic${suffix}`, final: "s" });
  });

  it("keeps the k hard before a native suffix", () => {
    expect(attach("critic", critic(), "ing")).toEqual({ written: "criticking", final: "k" });
  });

  it.each(["ize", "ism", "ist"])("keeps other k endings hard before -%s", (suffix) => {
    const monarch = [syllable("m", "ɑ", [], "ˈ"), syllable("n", "ɑ", ["r", "k"], "ˌ")];
    expect(attach("monark", monarch, suffix)).toEqual({ written: `monark${suffix}`, final: "k" });
    expect(attach("brick", [syllable("r", "ɪ", ["k"], "ˈ")], suffix)).toEqual({ written: `brick${suffix}`, final: "k" });
  });

  it.each([
    ["opaque", "opac"], ["rake", "rac"], ["rack", "rac"], ["rak", "rac"], ["rac", "rac"], ["rach", "rac"], ["rakh", "rac"],
  ])("writes %s as %s before -ity", (root, joined) => {
    expect(attach(root, [syllable("r", "eɪ", ["k"], "ˈ")], "ity")).toEqual({ written: `${joined}ity`, final: "s" });
  });
});
