import { describe, expect, it } from "vitest";
import { britishEnglishConfig } from "../config/british-english.js";
import { createGenerator, englishConfig, type LanguageConfig } from "../index.js";
import { readSounds } from "../test-support/sounds.js";
import { toNarrowIpa, toNarrowPronunciation, toNarrowSound, type NarrowIpaProfile } from "./narrow-ipa.js";

describe("toNarrowIpa", () => {
  it.each<[broad: string, american: string, british: string]>([
    ["ˈrɛd", "ˈɹɛd", "ˈɹɛd"],
    ["bəʊt", "boʊt", "bəʊt"],
    ["swɜnd", "swɝnd", "swənd"],
    ["ˌənˈsɜn", "ˌənˈsɝn", "ˌənˈsən"],
    ["ˈlɒt", "ˈlɒt", "ˈlɒt"],
    ["ˈnɪə", "ˈnɪə", "ˈnɪə"],
    // Both ways to write a long vowel and a g.
    ["bi:t", "bit", "bit"], ["biːt", "bit", "bit"], ["ɡoʊ", "goʊ", "goʊ"],
    // Stress marks, dots and puffs of air stay.
    ["ˈbrəl.ʃən", "ˈbɹəl.ʃən", "ˈbɹəl.ʃən"], ["pʰrær", "pʰɹæɹ", "pʰɹæɹ"], ["ˈək.ə.rɑŋ", "ˈək.ə.ɹɑŋ", "ˈək.ə.ɹɑŋ"],
    // So do sounds it does not know, and those already narrow.
    ["χaɪ", "χaɪ", "χaɪ"], ["aʔə", "aʔə", "aʔə"], ["ˈbɹɝl.ʃən oʊ ɝ ɫ ɹ", "ˈbɹɝl.ʃən oʊ ɝ ɫ ɹ", "ˈbɹɝl.ʃən oʊ ɝ ɫ ɹ"],
    ["", "", ""], ["   ", "", ""],
  ])("writes /%s/ as %s for American and %s for British words", (broad, american, british) => {
    expect(toNarrowIpa(broad)).toBe(american);
    expect(toNarrowIpa(broad, "chimera-british-v1")).toBe(british);
  });
});

it("writes a word's own sounds, with its stress and puffs of air", () => {
  const [brul, shun] = readSounds(englishConfig, "ˈbrəl.ʃən");
  expect(toNarrowPronunciation({ syllables: [brul, shun] })).toBe("ˈbɹəl.ʃən");
  const [prare] = readSounds(englishConfig, "ˈpræl");
  const [p, r] = prare.onset;
  expect(toNarrowPronunciation({ syllables: [{ ...prare, onset: [{ ...p, aspirated: true }, r] }] })).toBe("pʰɹæl");
});

describe.each<[NarrowIpaProfile, LanguageConfig, changes: string[]]>([
  ["chimera-english-v1", englishConfig, ["i:>i", "r>ɹ", "əʊ>oʊ", "ɜ>ɝ"]],
  ["chimera-british-v1", britishEnglishConfig, ["i:>i", "r>ɹ", "ɜ>ə"]],
])("%s", (profile, config, changes) => {
  it("changes only the sounds that Chimera reads another way", () => {
    const changed = config.phonology.phonemes.map(({ sound }) => `${sound}>${toNarrowSound(sound, profile)}`).filter((change) => new Set(change.split(">")).size > 1);
    expect(changed.sort()).toEqual(changes);
  });

  it("gives the same from a word and from its written pronunciation", () => {
    for (const word of createGenerator(config).generateWords(80, { seed: 1 })) {
      expect(toNarrowPronunciation(word, profile)).toBe(toNarrowIpa(word.pronunciation, profile));
    }
  });
});
