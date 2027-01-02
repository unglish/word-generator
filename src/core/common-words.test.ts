/** Everyday words that the generator can make, as the common words race expects. */
import { describe, expect, it } from "vitest";
import type { LanguageConfig } from "../config/language.js";
import { createGenerator, createSeededRng, englishConfig, generateWord, generateWords } from "../index.js";
import { readSounds } from "../test-support/sounds.js";
import { createWriter } from "./writers/create-writer.js";

const { spelling } = englishConfig;
if (spelling?.writer !== "fitted-pair-trigram") throw new Error("English is fitted.");

it.each([
  [45899, "a", "eɪ"], [52896, "i", "aɪ"], [26778, "ferry", "ˈfɛ.ri:"], [86088, "any", "ˈɛ.ni:"], [91270, "over", "ˈəʊ.vɚ"],
  // The prefix in- on the root to.
  [3005964, "into", "ˌɪnˈtʰu"],
])("seed %i makes %s with its dictionary reading, traced or not", (seed, clean, pronunciation) => {
  const word = generateWord({ seed });
  expect(word).toMatchObject({ written: { clean }, pronunciation });
  expect({ ...generateWord({ seed, trace: true }), trace: undefined }).toEqual(word);
});

describe("words of one letter", () => {
  it.each([[45899, "a", 1 / 2], [52896, "i", 1 / 3]])("seed %i has its chance of being %s in the trace", (seed, letter, share) => {
    const [{ weights, emitted }] = generateWord({ seed, trace: true }).trace?.graphemeSelections ?? [];
    expect([emitted, weights[0]]).toEqual([letter, [letter, share]]);
    expect(weights.reduce((sum, [, weight]) => sum + weight, 0)).toBeCloseTo(1);
  });

  const readings = (config: LanguageConfig) => new Set(createGenerator({ ...config, rootLengths: { 1: { 1: 1 } } })
    .generateWords(500, { seed: 1, morphology: false }).map(({ written, pronunciation }) => `${written.clean} ${pronunciation}`));
  const single = (all: ReadonlySet<string>) => [...all].filter((reading) => reading.indexOf(" ") === 1).sort();

  it("are only the ones the config lists, beside longer spellings of the same vowels", () => {
    const all = readings(englishConfig);
    expect(single(all)).toEqual(["a eɪ", "i aɪ"]);
    expect([...all]).toEqual(expect.arrayContaining(["ay eɪ", "eye aɪ"]));
  });

  it("give way to the longer spellings when the config lists none", () => {
    const config: LanguageConfig = { ...englishConfig, spelling: { ...spelling, oneLetterWords: undefined } };
    expect(single(readings(config))).toEqual([]);
    expect([45899, 52896].map((seed) => createGenerator(config).generateWord({ seed }).written.clean)).toEqual(["ay", "eye"]);
  });
});

describe("an ordinary e before t", () => {
  it.each([["ˈswɛt", ["swet", "sweat"]], ["ˈwɛ.tɚ", ["weter", "weater"]]])("stands beside ea in /%s/", (sounds, expected) => {
    const writer = createWriter(englishConfig);
    const rand = createSeededRng(1);
    const input = { syllables: readSounds(englishConfig, sounds), rand, trace: undefined, prefixed: false, suffixed: false, onTarget: true };
    expect(Array.from({ length: 1_000 }, () => writer?.write(input).join(""))).toEqual(expect.arrayContaining(expected));
  });

  it("is open to every such vowel, and common both inside and between syllables", () => {
    const vowels = generateWords(10_000, { seed: 42, morphology: false, trace: true }).flatMap(({ trace }) => {
      const choices = trace?.graphemeSelections ?? [];
      return choices.flatMap((choice, i) => {
        const next = choices.at(i + 1);
        // The second sound of a group such as "ye" has no choice of its own.
        return choice.phoneme === "ɛ" && choice.weights.length && next?.phoneme === "t" ? [{ ...choice, inside: next.syllableIndex === choice.syllableIndex }] : [];
      });
    });
    expect(vowels.length).toBeGreaterThan(50);
    expect(vowels.filter(({ weights }) => !weights.some(([letters]) => letters === "e"))).toEqual([]);
    const withE = vowels.filter(({ emitted }) => emitted === "e");
    expect(withE.length / vowels.length).toBeGreaterThan(0.35);
    for (const inside of [true, false]) expect(withE.filter((vowel) => vowel.inside === inside).length).toBeGreaterThan(10);
  });
});
