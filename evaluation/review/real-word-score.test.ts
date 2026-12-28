import { describe, expect, it } from "vitest";
import { englishConfig } from "../../src/config/english.js";
import type { Syllable } from "../../src/types.js";
import { createSeededRng } from "../../src/utils/random.js";
import {
  foldOf, formatRate, formatReport, hasReducedVowel, isRare, rates, rootSyllables, scoreRealWords, trigramReference, trigrams,
  writerSeed, type ScoringTarget,
} from "../corpus/real-word-score.js";
import { createRootSpeller } from "../corpus/real-word-writer.js";
import { inferSyllables, onsetInventories } from "../corpus/syllabified-reference.js";
import { mapCmuTokens } from "../corpus/variety-adapter.js";

// Folds: cat 8, scat 9, bat 1, cab 0, dog 1, dot 3, log 6.
const reference = trigramReference(["cat", "scat", "bat", "cab", "dog", "dot", "log"]);
const target = (spelling: string, syllableCount: number, reducedVowel: boolean): ScoringTarget => ({ spelling, syllableCount, reducedVowel });
const targets = [target("cat", 1, false), target("dog", 1, false), target("log", 1, false), target("scat", 2, true), target("dot", 5, true)];
const outputs: Record<string, string | null> = { cat: "cat", dog: "dot", log: "lgo", scat: "dot", dot: null };
const spellOnce = ({ spelling }: ScoringTarget) => {
  const output = outputs[spelling];
  if (output === null) throw new Error("writer failure");
  return output;
};

describe("trigram reference", () => {
  it("marks word edges", () => {
    expect(trigrams("cat")).toEqual(["^ca", "cat", "at$"]);
  });

  it("assigns folds by spelling, not position", () => {
    expect([foldOf("cat"), foldOf("bat"), foldOf("dog")]).toEqual([8, 1, 1]);
    const reordered = trigramReference(["log", "dot", "dog", "cab", "bat", "scat", "cat"]);
    expect(reordered.byFold).toEqual(reference.byFold);
  });

  it("holds out the target's fold so a spelling cannot vouch for itself", () => {
    // ^sc occurs only in scat, fold 9.
    expect(isRare(reference, "scat", foldOf("scat"))).toBe(true);
    expect(isRare(reference, "scat", foldOf("cat"))).toBe(false);
    // Each trigram of cat also occurs in cab, scat or bat, outside fold 8.
    expect(isRare(reference, "cat", foldOf("cat"))).toBe(false);
    // dog and bat share fold 1; ^ba then occurs nowhere else.
    expect(isRare(reference, "bat", foldOf("dog"))).toBe(true);
  });
});

describe("scoreRealWords", () => {
  const result = scoreRealWords(targets, reference, spellOnce, 1);

  it("counts each measure over the roots the writer spelled", () => {
    expect(result.cells.all.all).toEqual({
      targets: 5, spelled: [4],
      counts: { exact: [1], writerRare: [1], dictionaryRare: [4], realWord: [2], duplicate: [2] },
    });
    expect(result.cells.all["1"]).toEqual({
      targets: 3, spelled: [3],
      counts: { exact: [1], writerRare: [1], dictionaryRare: [2], realWord: [1], duplicate: [1] },
    });
    expect(result.cells.all["3"].targets).toBe(0);
    expect(result.cells.all["4+"]).toMatchObject({ targets: 1, spelled: [0] });
    expect(result.errors).toEqual([{ spelling: "dot", replicate: 0, message: "writer failure" }]);
  });

  it("splits roots by reduced vowel", () => {
    expect(result.cells.withoutReduced.all).toEqual(result.cells.all["1"]);
    expect(result.cells.withReduced.all).toEqual({
      targets: 2, spelled: [1],
      counts: { exact: [0], writerRare: [0], dictionaryRare: [2], realWord: [1], duplicate: [1] },
    });
  });

  it("reports rates as a median with the replicate range", () => {
    expect(formatRate(rates(result.cells.all.all, "realWord"))).toBe("50.0%");
    expect(formatRate(rates(result.cells.all.all, "dictionaryRare"))).toBe("80.0%");
    expect(formatRate(rates(result.cells.all["4+"], "exact"))).toBe("–");
    const byReplicate = ["cat", "kat", "cat"];
    const replicateOf = (seed: number) => [0, 1, 2].find(replicate => writerSeed("cat", replicate) === seed)!;
    const varied = scoreRealWords([target("cat", 1, false)], reference, (_, seed) => byReplicate[replicateOf(seed)], 3);
    expect(formatRate(rates(varied.cells.all.all, "exact"))).toBe("100.0% (0.0–100.0)");
  });

  it("seeds each root from its spelling alone", () => {
    const seedsFor = (population: ScoringTarget[]) => {
      const seen: number[] = [];
      scoreRealWords(population, reference, (root, seed) => {
        if (root.spelling === "cat") seen.push(seed);
        return root.spelling;
      }, 3);
      return seen;
    };
    const expected = [0, 1, 2].map(replicate => writerSeed("cat", replicate));
    expect(seedsFor([target("cat", 1, false)])).toEqual(expected);
    expect(seedsFor([target("dog", 1, false), target("cat", 1, false)])).toEqual(expected);
  });

  it("requires an odd replicate count", () => {
    expect(() => scoreRealWords(targets, reference, spellOnce, 2)).toThrow(/odd/);
  });

  it("formats the same report twice and states that read-back is not measured", () => {
    const report = formatReport(result, ["- preamble"]);
    expect(formatReport(scoreRealWords(targets, reference, spellOnce, 1), ["- preamble"])).toBe(report);
    expect(report).toContain("**Read-back.** Not measured.");
    expect(report).toContain("| All | 5 | 25.0% | 25.0% | 80.0% | 50.0% | 50.0% |");
    expect(report).toContain("1 of 5 calls threw.");
  });
});

describe("writer input", () => {
  const inventories = onsetInventories([], [["M", "AA1"], ["M", "IH1"], ["M", "IY1"]].map(mapCmuTokens), () => false);
  const phonemes = new Map(englishConfig.phonology.phonemes.map(phoneme => [phoneme.sound, phoneme]));
  const input = (tokens: string[], phonemeOf = (sound: string) => phonemes.get(sound)) => {
    const phones = mapCmuTokens(tokens);
    return rootSyllables(phones, inferSyllables(phones, "audited-min3", inventories), phonemeOf);
  };
  const shape = (syllables: Syllable[]) => syllables.map(({ onset, nucleus, coda, stress }) =>
    ({ sounds: [onset, nucleus, coda].map(slot => slot.map(phoneme => phoneme.sound).join(" ")), stress }));

  it("uses the audited-min3 split, CMU stress and the E2 sound identities", () => {
    const barman = input(["B", "AA1", "R", "M", "AH0", "N"]);
    expect(barman.status).toBe("mapped");
    const syllables = barman.status === "mapped" ? barman.syllables : [];
    expect(shape(syllables)).toEqual([{ sounds: ["b", "ɑ", "r"], stress: "ˈ" }, { sounds: ["m", "ə", "n"], stress: undefined }]);
    expect(hasReducedVowel(syllables)).toBe(true);
  });

  it("gives a one-syllable root primary stress and maps ER to /ɚ/", () => {
    const the = input(["DH", "AH0"]);
    const bird = input(["B", "ER1", "D"]);
    expect(the.status === "mapped" && shape(the.syllables)).toEqual([{ sounds: ["ð", "ə", ""], stress: "ˈ" }]);
    expect(bird.status === "mapped" && shape(bird.syllables)).toEqual([{ sounds: ["b", "ɚ", "d"], stress: "ˈ" }]);
  });

  it("reports sounds the writer's inventory lacks", () => {
    expect(input(["B", "AH0", "T"], sound => sound === "ə" ? undefined : phonemes.get(sound)))
      .toEqual({ status: "unmapped", sounds: ["AH0"] });
  });

  it("spells through the adapter deterministically without changing its input", () => {
    const bat = input(["B", "AE1", "T"]);
    const syllables = bat.status === "mapped" ? bat.syllables : [];
    const before = structuredClone(syllables);
    const spell = createRootSpeller(englishConfig);
    const first = spell(syllables, createSeededRng(7));
    expect(first).toMatch(/^[a-z]+$/);
    expect(spell(syllables, createSeededRng(7))).toBe(first);
    expect(syllables).toEqual(before);
  });
});
