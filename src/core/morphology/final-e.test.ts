import { expect, it } from "vitest";
import { englishConfig } from "../../config/english.js";
import { readSounds } from "../../test-support/suffix-joiner.js";
import { readFinalE } from "./final-e.js";

it.each([
  ["make", "meɪk", "silent"],
  ["foce", "fəʊk", "silent"],
  ["cure", "kjɚ", "silent"],
  ["awe", "ɔ", "silent"],
  ["notice", "nəʊ.tɪs", "softening"],
  ["change", "tʃeɪndʒ", "softening"],
  ["agree", "ə.gri:", "vowel"],
  ["dye", "daɪ", "vowel"],
  ["subte", "sʌb.teɪ", "vowel"],
  ["lare", "lɑ.reɪ", "vowel"],
  ["acre", "eɪ.kɚ", "vowel"],
  ["centre", "sɛn.tɚ", "rhotic"],
  ["stop", "stɑp", undefined],
])("reads the final e of %s /%s/ as %s", (root, sounds, role) => {
  expect(readFinalE(root, readSounds(englishConfig, sounds).at(-1))).toBe(role);
});

it("reads no final e when the root's sounds are unknown", () => {
  expect(readFinalE("make", undefined)).toBeUndefined();
});
