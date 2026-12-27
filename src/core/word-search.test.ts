import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { loadCommonWordsFromDemoWorker } from "../../scripts/lib/common-word-coverage-core.mjs";
import { englishConfig, generateWord } from "../index.js";
import { readSounds } from "../test-support/suffix-joiner.js";
import type { Word, WordGenerationOptions } from "../types.js";
import { createSeededRng } from "../utils/random.js";
import { configSections } from "./config-sections.js";
import { defaultRuntime } from "../default-runtime.js";
import { createWordSearch } from "./generate.js";
import "./writers/builtin.js";
import { createWriter } from "./writers/registry.js";
import { screenWords } from "./word-search.js";

const writer = createWriter(configSections(englishConfig).spelling);
const affixes = englishConfig.morphology!;

/** What a word has that the search could get wrong. */
function traits({ written, trace }: Word): string[] {
  const parts = trace!.morphology?.realization?.emittedParts ?? [];
  const suffix = parts.find(({ role }) => role === "suffix")?.text;
  return [
    trace!.morphology?.template ?? "bare",
    ...(written.clean.length === 1 ? ["one letter"] : []),
    ...(trace!.graphemeSelections.some(({ selected }) => selected === "") ? ["one letter group for two sounds"] : []),
    ...(parts.some(({ role, text }) => role === "prefix" && text === "im") ? ["a respelled prefix"] : []),
    ...(suffix === "es" ? ["a respelled suffix"] : []),
    ...(trace!.morphology?.secondSuffix ? ["a second suffix"] : []),
  ];
}

describe("word search", () => {
  // A word the search wrongly gives up on would keep the common words race going for ever.
  it.each<[string, WordGenerationOptions, number, string[]]>([
    ["any word", {}, 6_000,
      ["bare", "prefixed", "suffixed", "both", "one letter group for two sounds", "a respelled prefix", "a respelled suffix", "a second suffix"]],
    ["short bare words", { morphology: false, syllableCount: 1 }, 4_000, ["bare", "one letter", "one letter group for two sounds"]],
  ])("finds each generated word when it wants only that one: %s", (_, options, count, expected) => {
    const lost: string[] = [];
    const seen = new Set<string>();
    for (let seed = 0; seed < count; seed++) {
      const word = generateWord({ ...options, seed, trace: true });
      for (const trait of traits(word)) seen.add(trait);
      if (createWordSearch(defaultRuntime, [word.written.clean], { ...options, seed })() !== word.written.clean) lost.push(word.written.clean);
    }
    expect(lost).toEqual([]);
    expect([...seen]).toEqual(expect.arrayContaining(expected));
  });

  it("could find every word of the common words race", () => {
    // How the generator says each word, without stress. It can only make "of" from the sounds of "wuff".
    const sounds = new Map(`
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
    `.trim().split(/ \| |\n\s*/).map((entry) => entry.split(" ") as [string, string]));
    const race = loadCommonWordsFromDemoWorker(readFileSync(new URL("../../demo/commonWordsWorker.js", import.meta.url), "utf8"));
    const lost = race.filter((word) => !writer.couldWrite!(readSounds(englishConfig, sounds.get(word)!), [word]));
    expect(lost).toEqual([]);
    expect(race).toHaveLength(100);
  });

  it("finds the same words at the same draws as spelling every word, while the list shrinks", () => {
    const words = ["the", "be", "to", "a", "in", "it", "not", "on", "he", "as", "at", "but", "her", "she", "all", "its", "only"];
    const race = (makeDraw: (missing: Set<string>) => () => string | undefined) => {
      const missing = new Set(words);
      const finds: [number, string][] = [];
      let draw = makeDraw(missing);
      for (let i = 0; i < 8_000; i++) {
        const word = draw();
        if (word === undefined || !missing.delete(word)) continue;
        finds.push([i, word]);
        draw = makeDraw(missing);
      }
      return finds;
    };
    const [every, search] = [createSeededRng(17), createSeededRng(17)];
    const finds = race((missing) => createWordSearch(defaultRuntime, missing, { rand: search, syllableCount: 1 }));
    expect(finds).toEqual(race(() => () => generateWord({ rand: every, syllableCount: 1 }).written.clean));
    expect(finds.length).toBeGreaterThan(1);
  });

  it("knows the spelling a sound falls back on", () => {
    const root = readSounds(englishConfig, "ˈbɜt");
    const { written } = writer.write({ syllables: root, rand: () => 0.5 });
    expect(written.clean).toMatch(/^be/);
    expect(writer.couldWrite!(root, [written.clean])).toBe(true);
  });

  it("asks for a spelling only when the word could be wanted", () => {
    const spelled: string[] = [];
    const { allows, writer: screened } = screenWords(["their", "into"], {
      ...writer,
      write: (input) => {
        spelled.push(writer.write(input).written.clean);
        return writer.write(input);
      },
    }, affixes);
    const write = (sounds: string, rest = {}) =>
      screened.write({ syllables: readSounds(englishConfig, sounds), rand: () => 0.5, ...rest }).written.clean;
    expect(allows).toEqual({ bare: true, prefixed: true, suffixed: false, both: false });
    expect(write("ˈkæt")).toBe("");
    expect(write("ˈkæt", { affixed: true, following: "ing" })).toBe("");
    expect(write("ˈkæt", { affixed: true, prefixed: true, following: "ing" })).toBe("");
    expect(spelled).toEqual([]);
    write("ˈðɛr");
    write("ˈtu", { affixed: true, prefixed: true });
    expect(spelled).toHaveLength(2);
  });

  it("allows for a suffix that its own spelling rules change", () => {
    const suffix = affixes.suffixes.find(({ written }) => written === "ness")!;
    const respelled = { ...suffix, boundaryTransforms: [{ name: "ness-to-nis", match: /$/, replace: "", affixWritten: "nis" }] };
    const allowsSuffixed = (word: string) => screenWords([word], writer, { prefixes: [], suffixes: [respelled] }).allows.suffixed;
    expect(["kindness", "tennis", "kind"].map(allowsSuffixed)).toEqual([true, true, false]);
  });
  it("allows for a second suffix", () => {
    const [er, ness] = ["er", "ness"].map((ending) => affixes.suffixes.find(({ written }) => written === ending)!);
    const spelled = (word: string, second: string) => screenWords([word], writer, {
      prefixes: [], suffixes: [er, ness], secondSuffixes: { er: { [second]: 0.5 } },
    }).writer.write({ syllables: readSounds(englishConfig, "ˈkæt"), rand: () => 0.5, affixed: true, following: "er" }).written.clean !== "";
    expect([spelled("catter", "ness"), spelled("catterness", "ness"), spelled("catterness", "er")]).toEqual([true, true, false]);
  });
});
