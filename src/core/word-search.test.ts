import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { loadCommonWordsFromDemoWorker } from "../../scripts/lib/common-word-coverage-core.mjs";
import type { Affix } from "../config/language.js";
import { defaultRuntime } from "../default-runtime.js";
import { createSeededRng, englishConfig, generateWord } from "../index.js";
import { readSounds } from "../test-support/sounds.js";
import type { Word, WordGenerationOptions } from "../types.js";
import { createWordSearch } from "./generate.js";
import { screenWords } from "./word-search.js";
import { createWriter } from "./writers/create-writer.js";

const writer = createWriter(englishConfig);

/** What a word has that the search could get wrong. */
function traits({ written, trace }: Word): string[] {
  const { template = "bare", parts = [], secondSuffix } = trace?.morphology ?? {};
  const has = (role: string, text: string) => parts.some((part) => part.role === role && part.text === text);
  return [
    template,
    ...(written.clean.length === 1 ? ["one letter"] : []),
    ...(trace?.graphemeSelections.some(({ emitted }) => emitted === "") ? ["one letter group for two sounds"] : []),
    ...(has("prefix", "im") ? ["a respelled prefix"] : []),
    ...(has("suffix", "es") ? ["a respelled suffix"] : []),
    ...(secondSuffix ? ["a second suffix"] : []),
  ];
}

describe("word search", () => {
  // A word the search wrongly gives up on would keep the common words race going for ever.
  it.each<[string, WordGenerationOptions, number, string[]]>([
    ["any word", {}, 6_000,
      ["bare", "prefixed", "suffixed", "both", "one letter group for two sounds", "a respelled prefix", "a respelled suffix", "a second suffix"]],
    ["short bare words", { morphology: false, syllableCount: 1 }, 4_000, ["bare", "one letter", "one letter group for two sounds"]],
  ])("finds each generated word when it wants only that one: %s", (_, options, count, expected) => {
    const words = Array.from({ length: count }, (__, seed) => generateWord({ ...options, seed, trace: true }));
    const lost = words.map(({ written }) => written.clean).filter((word, seed) => createWordSearch(defaultRuntime, [word], { ...options, seed })() !== word);
    expect(lost).toEqual([]);
    expect([...new Set(words.flatMap(traits))]).toEqual(expect.arrayContaining(expected));
  });

  it("could find every word of the common words race", () => {
    // How the generator says each word, without stress. It can only make "of" from the sounds of "wuff".
    const sounds = `
      the ðə | be bi: | to tu | of wʌf | and ænd | a ə | in ɪn | that ðæt | have hæv | i aɪ
      it ɪt | for fɔr | not nɑt | on ɑn | with wɪð | he hi: | as æz | you ju | do du | at æt
      this ðɪs | but bʌt | his hɪz | by baɪ | from frʌm | they ðeɪ | we wi: | say seɪ | her hɜr | she ʃi:
      or ɔr | an æn | will wɪl | my maɪ | one wʌn | all ɔl | would wʊd | there ðɛr | their ðɛr | what wʌt
      so səʊ | up ʌp | out aʊt | if ɪf | about ə.baʊt | who hu | get gɛt | which wɪtʃ | go gəʊ | me mi:
      when wɛn | make meɪk | can kæn | like laɪk | time taɪm | no nəʊ | just dʒʌst | him hɪm | know nəʊ | take teɪk
      people pi:.pəl | into ɪn.tu | year jɪr | your jʊr | good gʊd | some sʌm | could kʊd | them ðɛm | see si: | other ʌ.ðɚ
      than ðæn | then ðɛn | now naʊ | look lʊk | only əʊn.li: | come kʌm | its ɪts | over əʊ.vɚ | think θɪŋk | also ɔl.səʊ
      back bæk | after æf.tɚ | use juz | two tu | how haʊ | our aʊr | work wɚk | first fɚst | well wɛl | way weɪ
      even i:.vən | new nu | want wɑnt | because bɪ.kɔz | any ɛ.ni: | these ði:z | give gɪv | day deɪ | most məʊst | us ʌs
    `.trim().split(/ \| |\n\s*/).map((entry) => entry.split(" "));
    const race = loadCommonWordsFromDemoWorker(readFileSync(new URL("../../demo/commonWordsWorker.js", import.meta.url), "utf8"));
    expect(sounds.map(([word]) => word).sort()).toEqual([...race].sort());
    expect(sounds.filter(([word, spoken]) => !writer?.couldWrite(readSounds(englishConfig, spoken), [word]))).toEqual([]);
    expect(race).toHaveLength(100);
  });

  it("finds the same words at the same draws as spelling every word, while the list shrinks", () => {
    const words = ["the", "be", "to", "a", "in", "it", "not", "on", "he", "as", "at", "but", "her", "she", "all", "its", "only"];
    const race = (makeDraw: (missing: Set<string>) => () => string | undefined) => {
      const missing = new Set(words);
      let draw = makeDraw(missing);
      return Array.from({ length: 8_000 }, (_, i) => i).flatMap((i): [number, string][] => {
        const word = draw();
        if (word === undefined || !missing.delete(word)) return [];
        draw = makeDraw(missing);
        return [[i, word]];
      });
    };
    const [every, search] = [createSeededRng(17), createSeededRng(17)];
    const finds = race((missing) => createWordSearch(defaultRuntime, missing, { rand: search, syllableCount: 1 }));
    expect(finds).toEqual(race(() => () => generateWord({ rand: every, syllableCount: 1 }).written.clean));
    expect(finds.length).toBeGreaterThan(1);
  });

  it("knows the spelling a sound falls back on", () => {
    const root = readSounds(englishConfig, "ˈbɜt");
    expect(["bet", "but"].map((word) => writer?.couldWrite(root, [word]))).toEqual([true, false]);
  });
});

describe("the screen before a word is spelled", () => {
  const suffixNamed = (written: string): Affix => {
    const suffix = englishConfig.morphology?.suffixes.find((each) => each.written === written);
    if (!suffix) throw new Error(`English has no -${written}.`);
    return suffix;
  };
  const [er, ness] = [suffixNamed("er"), suffixNamed("ness")];

  it("allows for a suffix that its own spelling rules change", () => {
    const respelled = { ...ness, boundaryTransforms: [{ name: "ness-to-nis", match: /$/, replace: "", affixWritten: "nis" }] };
    const allows = (word: string) => screenWords([word], writer, { prefixes: [], suffixes: [respelled] }).allowsTemplate("suffixed");
    expect(["kindness", "tennis", "kind"].map(allows)).toEqual([true, true, false]);
  });

  it("allows for a second suffix", () => {
    const allows = (word: string, second: string) => screenWords([word], writer, { prefixes: [], suffixes: [er, ness], secondSuffixes: { er: { [second]: 0.5 } } })
      .allowsRoot(readSounds(englishConfig, "ˈkæt"), undefined, er);
    expect([allows("catter", "ness"), allows("catterness", "ness"), allows("catterness", "er")]).toEqual([true, true, false]);
  });

  it("gives up on a bare root that cannot be spelled as a wanted word, and on templates no wanted word has", () => {
    const { prefixes, suffixes } = englishConfig.morphology ?? { prefixes: [], suffixes: [] };
    const screen = screenWords(["cat"], writer, { prefixes, suffixes });
    expect(["ˈkæt", "ˈdɔg"].map((sounds) => screen.allowsRoot(readSounds(englishConfig, sounds), undefined, undefined))).toEqual([true, false]);
    expect([screen.allowsTemplate("bare"), screen.allowsTemplate("both")]).toEqual([true, false]);
  });
});
