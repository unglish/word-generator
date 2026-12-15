import { describe, expect, it } from "vitest";
import { BaseSpelling, type SpellingPhone } from "./base-spelling.js";
import { createGenerator } from "../index.js";
import { countOwnedDoublings } from "./medial-closure-quota.js";
import { findExample } from "../test-support/find-example.js";
import { legacyEnglishConfig } from "../test-support/legacy-english.js";
import type { Word } from "../types.js";

function spelled(...choices: [string, string][]): BaseSpelling {
  const phones = choices.map(([sound], id): SpellingPhone => ({
    id, soundAtSpelling: sound, part: "root", syllableIndex: 0, segment: "coda", segmentIndex: id,
  }));
  const base = new BaseSpelling(phones, false);
  choices.forEach(([, form], id) => base.appendChoice(id, form, form));
  return base;
}

const isDirect = (sound: string, form: string) => sound === "k" && form === "ck";
function quota(base: BaseSpelling, edit?: Parameters<typeof countOwnedDoublings>[2], attached?: string) {
  return countOwnedDoublings(base, isDirect, edit, attached);
}

describe("sound-owned medial closure quota", () => {
  it("reserves quota for direct doubles and written consonant pairs, including after a medial edit", () => {
    const base = spelled(["k", "ck"], ["tʃ", "tch"], ["dʒ", "dg"], ["dʒ", "dge"], ["n", "nn"]);
    expect(quota(base)).toBe(2);
    expect(quota(spelled(["s", "ck"], ["d", "dg"], ["æ", "aa"]))).toBe(0);
    expect(quota(spelled(["s", "c"], ["k", "k"], ["t", "t"], ["tʃ", "ch"], ["d", "d"],
      ["g", "g"], ["s", "s"], ["s", "s"]))).toBe(0);
  });

  it("leaves the medial slot available after a directly selected final dge", () => {
    const doubling = legacyEnglishConfig.doubling!;
    const medialOnset = doubling.medialOnset!;
    const profile = createGenerator({ ...legacyEnglishConfig, doubling: { ...doubling, maxPerWord: 1, medialOnset: {
      ...medialOnset, closureSpellings: { nucleusSpellings: medialOnset.closureSpellings!.nucleusSpellings, forms: [
        { phoneme: "k", from: ["c", "k"], probability: { two: 0, three: 0, longer: 0 }, probabilityByVowelLetters: { a: 100 } },
        { phoneme: "tʃ", from: ["ch"], probability: { two: 100, three: 100, longer: 100 } },
      ] },
    } } });
    const medialK = (word: Word) => word.trace!.graphemeSelections.find(choice => choice.phoneme === "k");
    const { word: result } = findExample(word => {
      const final = word.trace!.graphemeSelections.at(-1)!;
      return final.phoneme === "dʒ" && final.selected === "dge" && final.emitted === "dge" && medialK(word)?.letterRespelled?.rule === "medialClosureSpelling";
    }, { generator: profile, options: { morphology: false, syllableCount: 2 },
      property: "a medial ck closure in a word with a directly selected final dge", limit: 30_000 });
    expect(medialK(result)?.letterRespelled).toEqual({ form: "ck", rule: "medialClosureSpelling" });
    expect(result.written.clean).toMatch(/ck.*dge$/);
  });

  it.each([0, 100])("keeps ordinary quota behavior with an unrelated closure at %i%%", chance => {
    const doubling = legacyEnglishConfig.doubling!;
    const policy = doubling.medialOnset!;
    const ordinary = { ...policy, probability: { two: 100, three: 100, longer: 100 }, closureSpellings: undefined };
    const forms = [...doubling.realizations!, { phoneme: "ʃ", from: "s", to: "st", reading: { kind: "single-phone" as const } }];
    const build = (realizations: typeof doubling.realizations, medialOnset: typeof policy) =>
      createGenerator({ ...legacyEnglishConfig, doubling: { ...doubling, realizations, medialOnset } });
    const generators = [ordinary, { ...ordinary, closureSpellings: { nucleusSpellings: policy.nucleusSpellings,
      forms: [{ phoneme: "m", from: ["m"], to: "mn", probability: { two: chance, three: chance, longer: chance },
        beforeVowelLetters: ["e"] }],
    } }].map(medialOnset => build(forms, medialOnset));
    const { options } = findExample(
      word => word.trace!.repairs.some(repair => repair.rule === "medialOnsetDoubling" && repair.before.includes("st")),
      { generator: build(doubling.realizations, ordinary), property: "a medial onset doubling in a word with st",
        limit: 1_000, options: { morphology: false, syllableCount: 2 } },
    );
    const [control, withClosure] = generators.map(generator => generator.generateWord(options));
    expect(control.trace!.repairs.map(repair => repair.rule)).not.toContain("medialOnsetDoubling");
    expect(withClosure).toEqual(control);
  });

  it("counts hard-letter expansions from their sole source phone", () => {
    const base = spelled(["k", "c"], ["s", "c"]);
    base.edit("word", 1, 1, "ck", "hardLetter:test");
    base.edit("word", 0, 1, "ck", "hardLetter:hard-c");
    expect(quota(base)).toBe(1);
  });

  it("projects a replacement without mutating the live ledger", () => {
    const base = spelled(["tʃ", "ch"]);
    const unit = base.current().units[0];
    expect(quota(base, { start: 0, unit, to: "tthh" })).toBe(2);
    expect(quota(base)).toBe(0);
  });

  it("charges a previously applied closure and its projection toward the same quota", () => {
    const base = spelled(["tʃ", "ch"], ["æ", "a"], ["dʒ", "j"], ["ɚ", "er"]);
    base.respellSelection(0, base.current().units[0], "tch", "medialClosureSpelling");
    expect(quota(base)).toBe(1);
    const edit = { unit: base.current().units[2], start: 4, to: "dg" };
    expect(quota(base, edit)).toBe(2);
    base.respellSelection(4, edit.unit, edit.to, "medialClosureSpelling");
    expect(quota(base)).toBe(2);
  });

  it.each([
    { sound: "n", from: "n", after: "nn" },
    { sound: "k", from: "c", after: "ck" },
    { sound: "z", from: "s", after: "zz" },
  ])("charges a suffix's root-final $from → $after in addition to the medial closure", ({ sound, from, after }) => {
    const base = spelled(["k", "k"], ["æ", "a"], [sound, from]);
    const edit = { start: 0, unit: base.current().units[0], to: "ck" };
    expect(quota(base, edit)).toBe(1);
    expect(quota(base, edit, "cka" + after)).toBe(2);
  });

  it("retains distinct owners through a suffix's silent-e deletion", () => {
    const base = spelled(["s", "c"], ["k", "k"], ["i", "e"]);
    expect(quota(base, undefined, "ck")).toBe(0);
  });

  it("declines a projection whose changed letters have several possible owners", () => {
    expect(quota(spelled(["æ", "a"], ["d", "d"], ["g", "g"]), undefined, "azz")).toBe(Infinity);
  });

  it("leaves an insertion between an unresolved letter and a known phone uncertified", () => {
    const base = spelled(["k", "k"], ["s", "s"], ["d", "d"]);
    base.edit("word", 0, 2, "c", "shared-letter");
    expect(base.letterSource(0)).toBeUndefined();
    expect(quota(base, undefined, "ckd")).toBe(Infinity);
  });
});
