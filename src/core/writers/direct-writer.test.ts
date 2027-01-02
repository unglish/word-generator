/** A language that spells each sound one way, and one that is never written. */
import { describe, expect, it } from "vitest";
import type { Affix, LanguageConfig } from "../../config/language.js";
import { createGenerator, englishConfig } from "../../index.js";
import { cvLanguage } from "../../test-support/cv-language.js";
import { phonesOf } from "./writer.js";

const options = { seed: 42, syllableCount: 3, trace: true };
const ku: Affix = {
  written: "ignored", sounds: [{ onset: ["k"], nucleus: ["u"], coda: [] }], frequency: 1, stressEffect: { kind: "attract-preceding" },
};
const suffixed: LanguageConfig = {
  ...cvLanguage(), morphology: { prefixes: [], suffixes: [ku], templateWeights: { bare: 0, suffixed: 1, prefixed: 0, both: 0 } },
};

describe("spelling without a dictionary", () => {
  it("writes the sounds as they were before aspiration", () => {
    const aspirated = { afterS: 100, wordInitial: 100, stressed: 100, postStressed: 100, otherwise: 100 };
    const generator = createGenerator({ ...cvLanguage(), pronunciation: { aspiration: aspirated } });
    const word = generator.generateWord(options);
    expect(word.pronunciation).toBe("ˈkʰa.mu.ma");
    expect(word.written).toEqual({ clean: "kamuma", hyphenated: "ka&shy;mu&shy;ma" });
    expect(word.trace?.graphemeSelections.map(({ emitted }) => emitted)).toEqual([..."kamuma"]);
    expect(generator.generateWord({ ...options, trace: false }).written).toEqual(word.written);
  });

  it("writes affixes by their sounds too, with as many letters for each as the mapping gives", () => {
    const spelling = { writer: "direct", mapping: { k: "kh", m: "μ", a: "a", u: "oo" } } as const;
    expect(createGenerator({ ...suffixed, spelling }).generateWord(options).written.clean).toBe("khaμooμakhoo");
  });

  it("stops at a sound the mapping leaves out", () => {
    const { generateWord } = createGenerator({ ...cvLanguage(), spelling: { writer: "direct", mapping: { a: "a", k: "k", u: "u" } } });
    expect(() => generateWord(options)).toThrow("spelling.mapping has no letters for /m/");
  });

  it("leaves a language without spelling unwritten, and says its words the same", () => {
    const written = createGenerator(suffixed).generateWord(options);
    const spoken = createGenerator({ ...suffixed, spelling: undefined }).generateWord(options);
    expect(spoken.written).toEqual({ clean: "", hyphenated: "" });
    expect(spoken.trace).toMatchObject({ writer: undefined, graphemeSelections: [], morphology: { suffix: "ignored" } });
    expect(spoken.pronunciation).toBe(written.pronunciation);
    expect(spoken.lexical).toEqual(written.lexical);
  });

  it("maps every sound of English words, second suffixes included", () => {
    const mapping = Object.fromEntries(englishConfig.phonology.phonemes.map(({ sound }) => [sound, `[${sound}]`]));
    const words = createGenerator({ ...englishConfig, spelling: { writer: "direct", mapping } }).generateWords(200, { seed: 42, trace: true });
    const spoken = createGenerator({ ...englishConfig, spelling: undefined }).generateWords(200, { seed: 42 });
    expect(words.some(({ trace }) => trace?.morphology?.secondSuffix)).toBe(true);
    expect(words.map(({ written }) => written.clean))
      .toEqual(words.map(({ lexical }) => phonesOf(lexical?.syllables ?? []).map(({ sound }) => mapping[sound]).join("")));
    expect(words.map(({ pronunciation }) => pronunciation)).toEqual(spoken.map(({ pronunciation }) => pronunciation));
  });
});
