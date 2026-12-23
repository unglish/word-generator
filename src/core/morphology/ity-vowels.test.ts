import { describe, expect, it } from "vitest";
import { englishConfig } from "../../config/english.js";
import { phonemes } from "../../elements/phonemes.js";
import type { Syllable, WordGenerationContext } from "../../types.js";
import { buildRuntime } from "../generate.js";
import { cloneSyllables } from "../lexical.js";
import { applyMorphology, attachRootWritten, changeRepairedVowel, prepareMorphology } from "./attach.js";

const phoneme = (sound: string) => phonemes.find((candidate) => candidate.sound === sound)!;
const root = (nucleus: string, coda: string[]): Syllable[] =>
  [{ onset: [phoneme("v")], nucleus: [phoneme(nucleus)], coda: coda.map(phoneme), stress: "ˈ" }];
const plan = (written: string) =>
  ({ template: "suffixed" as const, suffix: englishConfig.morphology!.suffixes.find((s) => s.written === written)! });
const contextFor = (written: string, syllables: Syllable[]): WordGenerationContext => ({
  word: { syllables, written: { clean: written, hyphenated: written }, pronunciation: "" },
  syllableCount: syllables.length, currSyllableIndex: 0, rand: () => 0.5,
});
const runtime = buildRuntime(englishConfig);

function attach(written: string, nucleus: string, coda: string[], suffix = "ity") {
  const context = contextFor(written, root(nucleus, coda));
  applyMorphology(runtime, context, plan(suffix));
  return [context.word.written.clean, context.word.syllables[0].nucleus[0].sound];
}

describe("English vowels before -ity", () => {
  it.each([
    ["vine", "aɪ", ["n"], "vinity", "ɪ"], ["vight", "aɪ", ["t"], "vitity", "ɪ"], ["vign", "aɪ", ["n"], "vinity", "ɪ"],
    ["vain", "eɪ", ["n"], "vanity", "æ"], ["vane", "eɪ", ["n"], "vanity", "æ"], ["veight", "eɪ", ["t"], "vatity", "æ"],
    ["vaque", "eɪ", ["k"], "vacity", "æ"], ["vales", "eɪ", ["l", "z"], "valesity", "æ"],
    ["vene", "i:", ["n"], "venity", "ɛ"], ["veen", "i:", ["n"], "venity", "ɛ"], ["vine", "i:", ["n"], "venity", "ɛ"],
    ["voan", "əʊ", ["n"], "vonity", "ɑ"], ["vone", "əʊ", ["n"], "vonity", "ɑ"], ["voast", "əʊ", ["s", "t"], "vostity", "ɑ"],
  ])("shortens %s (/%s/)", (written, vowel, coda, joined, short) => {
    expect(attach(written, vowel, coda)).toEqual([joined, short]);
  });

  it("keeps oo, and keeps every vowel before other suffixes", () => {
    expect(attach("vune", "u", ["n"])).toEqual(["vunity", "u"]);
    expect(attach("vain", "eɪ", ["n"], "ize")).toEqual(["vainize", "eɪ"]);
    expect(attach("vain", "eɪ", ["n"], "ive")).toEqual(["vainive", "eɪ"]);
  });

  it("shortens a vowel that stress repair put beside the suffix", () => {
    const context = contextFor("van", root("ə", ["n"]));
    const lexicalRoot = cloneSyllables(context.word.syllables);
    const prepared = prepareMorphology(runtime, context, plan("ity"));
    expect(prepared.rules).toEqual([]);
    for (const syllables of [context.word.syllables, lexicalRoot]) syllables[0].nucleus = [phoneme("eɪ")];

    changeRepairedVowel(runtime, context, prepared, lexicalRoot.length);

    expect(context.word.syllables[0].nucleus[0].sound).toBe("æ");
    expect(lexicalRoot[0].nucleus[0].sound).toBe("eɪ");
    expect(attachRootWritten(prepared, "vain", lexicalRoot)).toMatchObject({
      written: "van", fired: [{ rule: "ity-shorten-ay", soundBefore: "eɪ", soundAfter: "æ" }],
    });
  });
});
