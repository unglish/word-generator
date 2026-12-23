import { expect, it } from "vitest";
import { englishConfig } from "../../config/english.js";
import { readSounds } from "../../test-support/suffix-joiner.js";
import type { Syllable, WordGenerationContext } from "../../types.js";
import { buildRuntime } from "../generate.js";
import { cloneSyllables } from "../lexical.js";
import { attachRootWritten, changeRepairedVowel, prepareMorphology } from "./attach.js";

const runtime = buildRuntime(englishConfig);
const suffix = englishConfig.morphology!.suffixes.find(({ written }) => written === "ity")!;
const [{ nucleus: weak }] = readSounds(englishConfig, "ə");
const [{ nucleus: long }] = readSounds(englishConfig, "eɪ");

it("shortens a vowel that stress repair put beside the suffix", () => {
  const root: Syllable[] = [{ ...readSounds(englishConfig, "ˈvæn")[0], nucleus: [...weak] }];
  const context: WordGenerationContext = {
    word: { syllables: root, written: { clean: "van", hyphenated: "van" }, pronunciation: "" },
    syllableCount: 1, currSyllableIndex: 0, rand: () => 0.5,
  };
  const lexicalRoot = cloneSyllables(root);
  const prepared = prepareMorphology(runtime, context, { template: "suffixed", suffix });
  expect(prepared.rules).toEqual([]);
  for (const syllables of [context.word.syllables, lexicalRoot]) syllables[0].nucleus = [...long];

  changeRepairedVowel(runtime, context, prepared, lexicalRoot.length);

  expect(context.word.syllables[0].nucleus[0].sound).toBe("æ");
  expect(lexicalRoot[0].nucleus[0].sound).toBe("eɪ");
  expect(attachRootWritten(prepared, "vain", lexicalRoot)).toMatchObject({
    written: "van", fired: [{ rule: "ity-shorten-ay", soundBefore: "eɪ", soundAfter: "æ" }],
  });
});
