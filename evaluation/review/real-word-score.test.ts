import { describe, expect, it } from "vitest";
import { englishConfig } from "../../src/config/english.js";
import { createSeededRng } from "../../src/utils/random.js";
import { foldOf } from "../corpus/folds.js";
import {
  createRootSpeller, formatRate, formatReport, isRare, rates, scoreRealWords, trigramReference, trigrams, writerInput, writerSeed,
  type ScoringTarget,
} from "../corpus/real-word-score.js";
import { corpusRoots } from "./corpus-fixtures.js";

// Folds: cat 8, scat 9, bat 1, cab 0, dog 1, dot 3, log 6.
const reference = trigramReference(["cat", "scat", "bat", "cab", "dog", "dot", "log"]);
const [STRONG, WEAK] = corpusRoots({ strong: "M AA1", weak: "M AH0 M AH0" }).map(writerInput);
/** A target of this many syllables, all with the same vowel. */
const target = (spelling: string, syllableCount: number, [syllable]: ScoringTarget["syllables"]): ScoringTarget =>
  ({ spelling, syllables: Array.from({ length: syllableCount }, () => syllable) });
const targets = [
  target("cat", 1, STRONG), target("dog", 1, STRONG), target("log", 1, STRONG), target("scat", 2, WEAK), target("dot", 5, WEAK),
];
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

  it("judges each spelling against its root and the dictionary", () => {
    const spelled = (exact: boolean, writerRare: boolean, realWord: boolean, duplicate: boolean) =>
      [{ status: "spelled", exact, writerRare, realWord, duplicate }];
    expect(result.map(({ target: { spelling }, dictionaryRare, outcomes }) => [spelling, dictionaryRare, outcomes])).toEqual([
      ["cat", false, spelled(true, false, false, false)],
      ["dog", true, spelled(false, false, true, true)],
      ["log", true, spelled(false, true, false, false)],
      ["scat", true, spelled(false, false, true, true)],
      ["dot", true, [{ status: "failed", message: "writer failure" }]],
    ]);
  });

  it("reports rates as a median with the replicate range, over the roots the writer spelled", () => {
    expect(formatRate(rates(result, "realWord"))).toBe("50.0%");
    expect(formatRate(rates(result.slice(4), "exact"))).toBe("–");
    expect(formatRate([])).toBe("–");
    let replicate = 0;
    const varied = scoreRealWords([targets[0]], reference, () => ["cat", "kat", "cat"][replicate++], 3);
    expect(formatRate(rates(varied, "exact"))).toBe("100.0% (0.0–100.0)");
  });

  it("seeds each root from its spelling alone", () => {
    const drawsFor = (population: ScoringTarget[]) => {
      const seen: number[] = [];
      scoreRealWords(population, reference, (root, rand) => {
        if (root.spelling === "cat") seen.push(rand());
        return root.spelling;
      }, 3);
      return seen;
    };
    const expected = [0, 1, 2].map(replicate => createSeededRng(writerSeed("cat", replicate))());
    expect(drawsFor([targets[0]])).toEqual(expected);
    expect(drawsFor([targets[1], targets[0]])).toEqual(expected);
  });

  it("requires an odd replicate count", () => {
    expect(() => scoreRealWords(targets, reference, spellOnce, 2)).toThrow(/odd/);
  });

  it("reports roots by length and by reduced vowel, and states that read-back is not measured", () => {
    const report = formatReport(result, ["- preamble"]);
    const [all, without, withReduced] = report.split(/\n## .*reduced vowel.*\n/i).map(section => section.match(/^\| (\d|All).*$/gm));
    expect(all).toEqual([
      "| 1 | 3 | 33.3% | 33.3% | 66.7% | 33.3% | 33.3% |", "| 2 | 1 | 0.0% | 0.0% | 100.0% | 100.0% | 100.0% |",
      "| 3 | 0 | – | – | – | – | – |", "| 4 or more | 1 | – | – | 100.0% | – | – |", "| All | 5 | 25.0% | 25.0% | 80.0% | 50.0% | 50.0% |",
    ]);
    expect(without?.at(-1)).toBe("| All | 3 | 33.3% | 33.3% | 66.7% | 33.3% | 33.3% |");
    expect(withReduced?.at(-1)).toBe("| All | 2 | 0.0% | 0.0% | 100.0% | 100.0% | 100.0% |");
    expect(report).toContain("- preamble");
    expect(report).toContain("**Read-back.** Not measured.");
    expect(report).toContain("1 of 5 calls threw.\n- `dot`, replicate 0: writer failure\n");
  });
});

describe("writer input", () => {
  // Three roots start with /m/, so "barman" splits before it.
  const [,,, barman, the, bird, bat] = corpusRoots({
    ma: "M AA1", my: "M AY1", me: "M IY1", barman: "B AA1 R M AH0 N", the: "DH AH0", bird: "B ER1 D", bat: "B AE1 T",
  });
  const shape = (root: typeof barman) => writerInput(root).map(({ onset, nucleus, coda, stress }) =>
    [[onset, nucleus, coda].map(slot => slot.map(({ sound }) => sound).join(" ")).join("|"), stress]);

  it("keeps the corpus's syllables and stress, in the generator's phonemes", () => {
    expect(shape(barman)).toEqual([["b|ɑ|r", "ˈ"], ["m|ə|n", undefined]]);
    expect(shape(bird)).toEqual([["b|ɚ|d", "ˈ"]]);
  });

  it("gives a one-syllable root primary stress", () => {
    expect(shape(the)).toEqual([["ð|ə|", "ˈ"]]);
  });

  it("reports a sound the generator lacks", () => {
    const odd = structuredClone(bat);
    odd.syllables[0].nucleus.sound = "y";
    expect(() => writerInput(odd)).toThrow("The generator has no /y/, which bat needs.");
  });

  it("spells deterministically without changing its input", () => {
    const syllables = writerInput(bat), before = structuredClone(syllables);
    const spell = createRootSpeller(englishConfig);
    const first = spell(syllables, createSeededRng(7));
    expect(first).toMatch(/^[a-z]+$/);
    expect(spell(syllables, createSeededRng(7))).toBe(first);
    expect(syllables).toEqual(before);
  });
});
