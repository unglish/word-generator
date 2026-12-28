import { describe, expect, it } from "vitest";
import { createGenerator, englishConfig, generateWord } from "../index.js";
import type { LanguageConfig } from "../config/language.js";
import type { Syllable, Word } from "../types.js";
import { isNucleusWordPositionAllowed, nucleusWordEdges } from "./nucleus-position.js";
import { findExample } from "../test-support/find-example.js";
import { expectSameWordsAndDraws } from "../test-support/expect-same-draws.js";

const foot = englishConfig.phonology.phonemes.find(p => p.sound === "ʊ")!;
const goose = englishConfig.phonology.phonemes.find(p => p.sound === "u")!;

describe("literal nucleus edges", () => {
  it.each([
    { syllableCount: 1, limit: 3000 },
    { syllableCount: 2, limit: 1000 },
  ])("generates a closed final FOOT rime in $syllableCount-syllable words", ({ syllableCount, limit }) => {
    const positionRepair = (word: Word) => word.trace!.stages.find(stage => stage.name === "repairNucleusWordPositions")!;
    const { word } = findExample(word => {
      const before = positionRepair(word).before.at(-1)!;
      return before.nucleus.join() === "ʊ" && before.coda.length > 0;
    }, {
      property: `a closed final FOOT before the position repair in a ${syllableCount}-syllable word`, limit, options: { syllableCount, morphology: false },
    });
    const repair = positionRepair(word);
    expect(repair.after.at(-1)).toEqual(repair.before.at(-1));
    expect(repair.after.at(-1)!.nucleus).toEqual(["ʊ"]);
  });

  it("keeps default monosyllables from ending in an open checked vowel", () => {
    const checked = new Set(["ɪ", "ɛ", "æ", "ʌ", "ʊ"]);
    for (let seed = 0; seed < 2_000; seed++) {
      const word = generateWord({ seed, syllableCount: 1, morphology: false });
      const syllable = word.syllables[0];
      if (syllable.coda.length === 0 && syllable.nucleus.length === 1) {
        expect(checked.has(syllable.nucleus[0].sound)).toBe(false);
      }
    }
  });

  it("keeps the config's own checked vowels off an open final edge", () => {
    const openFinals = (config: LanguageConfig) => new Set(createGenerator(config)
      .generateWords(3_000, { seed: 1, morphology: false }).map(({ lexical }) => lexical!.root.at(-1)!)
      .filter(({ coda }) => !coda.length).map(({ nucleus }) => nucleus.at(-1)!.sound));
    expect(openFinals(englishConfig)).toContain("ɑ");
    expect(openFinals({ ...englishConfig, phonology: { ...englishConfig.phonology, checkedVowels: [...englishConfig.phonology.checkedVowels!, "ɑ"] } })).not.toContain("ɑ");
  });

  it("checks individual edges in a multi-segment nucleus", () => {
    const syllable: Syllable = { onset: [], nucleus: [foot, goose], coda: [] };
    const first = nucleusWordEdges(syllable, 0, 1, 0);
    const last = nucleusWordEdges(syllable, 0, 1, 1);
    expect(first).toEqual({ initial: true, final: false });
    expect(last).toEqual({ initial: false, final: true });
    const finalBanned = { ...foot, nucleusWordPosition: { initial: 2, medial: 2, final: 0 } };
    expect(isNucleusWordPositionAllowed(finalBanned, first)).toBe(true);
    expect(isNucleusWordPositionAllowed(finalBanned, last)).toBe(false);
  });

  it.each([-1, NaN, Infinity])("rejects an invalid explicit positional weight %s", final => {
    const invalid = { ...foot, nucleusWordPosition: { initial: 2, medial: 2, final } };
    expect(() => createGenerator({
      ...englishConfig,
      phonology: {
        ...englishConfig.phonology,
        phonemes: englishConfig.phonology.phonemes.map(p => (p.sound === "ʊ" ? invalid : p)),
      },
    })).toThrow(/nucleusWordPosition.final/);
  });

  it("still occurs after an onset in the first syllable of default English words", () => {
    const { word } = findExample(
      candidate => candidate.syllables[0].onset.length > 0 && candidate.syllables[0].nucleus[0].sound === "ʊ",
      { property: "a FOOT nucleus after the word's first onset", limit: 2_000 },
    );
    expect(word.syllables[0].nucleus[0].sound).toBe("ʊ");
  });

  it.each([false, true])("preserves trace/no-trace outputs and stage draws with morphology=%s", morphology => {
    for (let seed = 835167; seed < 835167 + 300; seed++) {
      const [traced] = expectSameWordsAndDraws(
        () => generateWord({ seed, morphology, trace: true }), () => generateWord({ seed, morphology }), `seed ${seed}`);
      expect(traced.trace).toBeDefined();
    }
  });
});
