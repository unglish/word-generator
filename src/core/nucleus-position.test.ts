import { describe, expect, it } from "vitest";
import { createGenerator, englishConfig, generateWord } from "../index.js";
import type { LanguageConfig } from "../config/language.js";
import type { Phoneme, Syllable, Word } from "../types.js";
import { isNucleusWordPositionAllowed, nucleusWordEdges } from "./nucleus-position.js";
import { findExample } from "../test-support/find-example.js";
import { expectSameWordsAndDraws } from "../test-support/expect-same-draws.js";
import { ruleStress } from "../test-support/rule-stress.js";

const foot = englishConfig.phonemes.find(p => p.sound === "ʊ")!;
const goose = englishConfig.phonemes.find(p => p.sound === "u")!;
const schwa = englishConfig.phonemes.find(p => p.sound === "ə")!;

function fixedShape(nuclei: Phoneme[], onset: number, coda: number, syllables = 1): LanguageConfig {
  const phonemes = [...englishConfig.phonemes.filter(p => p.nucleus === undefined), ...nuclei];
  const phonemeCount = (onset + 1 + coda) * syllables;
  const weights = englishConfig.generationWeights;
  const singleton = (length: number): [number, number][] => [[length, 1]];
  return {
    ...englishConfig,
    // This inventory uses per-position weights to force the repair input.
    rootEngine: "legacy-weighted",
    phonemes,
    phonemeMaps: { ...englishConfig.phonemeMaps, nucleus: new Map(nuclei.map(p => [p.sound, [p]])) },
    gapSpellings: [],
    morphology: undefined,
    // These English spelling rules name vowels this reduced inventory lacks.
    writtenFormConstraints: { ...englishConfig.writtenFormConstraints, hardLetters: undefined, oneLetterWords: undefined },
    syllableStructure: { ...englishConfig.syllableStructure, letterLengthTargets: undefined, letterLengthRelaxedAfter: undefined },
    phonemeLengthWeights: [[phonemeCount, 1]],
    phonemeToSyllableWeights: { [phonemeCount]: [[syllables, 1]] },
    generationWeights: {
      ...weights,
      onsetLength: { monosyllabic: singleton(onset), followingNucleus: singleton(onset), default: singleton(onset), long: singleton(onset) },
      codaLength: { monosyllabic: {}, monosyllabicDefault: singleton(coda), polysyllabicNonzero: coda ? singleton(coda) : [], zeroWeightEndOfWord: coda ? 0 : 1, zeroWeightMidWord: coda ? 0 : 1 },
    },
    pronunciation: { ...englishConfig.pronunciation, vowelReduction: undefined },
  };
}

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
    // The position repair retains a closed FOOT. Later surface reduction can
    // still turn an unstressed FOOT into schwa.
    const repair = positionRepair(word);
    expect(repair.after.at(-1)).toEqual(repair.before.at(-1));
    expect(repair.after.at(-1)!.nucleus).toEqual(["ʊ"]);
  });

  it("retains legacy custom endWord restrictions when the override is absent", () => {
    const legacyFoot = { ...foot, nucleusWordPosition: undefined, nucleus: 1_000_000 };
    const generator = createGenerator(fixedShape([legacyFoot, goose], 1, 1));
    for (let seed = 0; seed < 100; seed++) {
      expect(generator.generateWord({ seed, morphology: false }).syllables[0].nucleus[0].sound).toBe("u");
    }
  });

  it("overrides both legacy filtering and weighting for closed nuclei", () => {
    const explicit = { ...foot, startWord: 0, midWord: 0, endWord: 0 };
    const config = fixedShape([explicit], 1, 1);
    // Keep every sampled coda: repairFinalCoda would otherwise drop a final /ð/ and leave
    // this FOOT-only pool with an open syllable it cannot repair.
    config.codaConstraints = { ...config.codaConstraints, allowedFinal: [...config.phonemeMaps.coda.keys()] };
    const generator = createGenerator(config);
    for (let seed = 0; seed < 50; seed++) {
      const word = generator.generateWord({ seed, morphology: false });
      expect(word.syllables[0].nucleus[0].sound).toBe("ʊ");
      expect(word.syllables[0].coda.length).toBeGreaterThan(0);
    }
  });

  it("applies both edge restrictions to an isolated vowel and rejects an impossible pool", () => {
    const generator = createGenerator(fixedShape([foot, goose], 0, 0));
    for (let seed = 0; seed < 50; seed++) {
      const word = generator.generateWord({ seed, morphology: false });
      expect(word.syllables[0].nucleus[0].sound).toBe("u");
    }
    const impossible = createGenerator(fixedShape([foot], 0, 0));
    expect(() => impossible.generateWord({ seed: 1, morphology: false })).toThrow(/No eligible nucleus/);
  });

  it("repairs a newly exposed FOOT edge after the coda is removed", () => {
    const config = fixedShape([{ ...foot, nucleus: 1_000_000 }, goose], 1, 1);
    config.codaConstraints = { ...config.codaConstraints, allowedFinal: [] };
    const word = createGenerator(config).generateWord({ seed: 12, morphology: false, trace: true });
    const generated = word.trace!.stages.find(stage => stage.name === "generateSyllables")!;
    expect(generated.after[0].nucleus).toEqual(["ʊ"]);
    expect(generated.after[0].coda.length).toBeGreaterThan(0);
    expect(word.syllables[0].coda).toEqual([]);
    expect(word.syllables[0].nucleus[0].sound).toBe("u");
    expect(word.trace!.repairs).toContainEqual(expect.objectContaining({ rule: "repairNucleusWordPositions", before: "ʊ", after: "u" }));
  });

  it("keeps a stress-driven replacement from introducing final open FOOT", () => {
    const config = fixedShape([{ ...schwa, nucleus: 1_000_000 }, { ...foot, nucleus: 1_000_000 }, goose], 1, 0, 2);
    config.pronunciation = {
      ...config.pronunciation,
      stress: ruleStress({ type: "fixed", fixedPosition: 1 }),
    };
    const word = createGenerator(config).generateWord({ seed: 17, syllableCount: 2, morphology: false, trace: true });
    expect(word.trace!.repairs).toContainEqual(expect.objectContaining({ rule: "repairStressedNuclei", before: "ə", after: "u" }));
    expect(word.syllables.at(-1)!.nucleus[0].sound).toBe("u");
  });

  it("repairs every checked vowel after a coda drop leaves an open final edge", () => {
    const checked = (["ɪ", "ɛ", "æ", "ʌ", "ʊ"] as const).map(sound => englishConfig.phonemes.find(p => p.sound === sound)!);
    for (const vowel of checked) {
      const config = fixedShape([{ ...vowel, nucleus: 1_000_000 }, goose], 1, 1);
      config.codaConstraints = { ...config.codaConstraints, allowedFinal: [] };
      const word = createGenerator(config).generateWord({ seed: 12, morphology: false, trace: true });
      expect(word.syllables[0].coda).toEqual([]);
      expect(word.syllables[0].nucleus[0].sound).toBe("u");
      expect(word.trace!.repairs).toContainEqual(expect.objectContaining({
        rule: "repairNucleusWordPositions", before: vowel.sound, after: "u",
      }));
    }
  });

  it.each(["ɪ", "ɛ", "æ", "ʌ", "ʊ"] as const)(
    "rejects an impossible open-final pool when only checked /%s/ is available",
    sound => {
      const vowel = englishConfig.phonemes.find(p => p.sound === sound)!;
      const impossible = createGenerator(fixedShape([vowel], 0, 0));
      expect(() => impossible.generateWord({ seed: 1, morphology: false })).toThrow(/No eligible nucleus/);
    },
  );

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
    expect(() => createGenerator(fixedShape([invalid, goose], 1, 1))).toThrow(/nucleusWordPosition.final/);
  });

  describe("English FOOT /ʊ/ (#500)", () => {
    // English words almost never open with FOOT, and FOOT almost never comes
    // before a coda /n/ or /m/. A stressed schwa is replaced by nucleus weight,
    // so these tests make FOOT the heaviest replacement and check that the
    // English rules still keep it out of those two places.
    const pool = [{ ...schwa, nucleus: 1_000_000 }, { ...foot, nucleus: 1_000_000 }, goose];
    const nasal = new Set(["n", "m"]);
    // Three vowels leave a repair little to choose from, so drop /ŋ/: a rule about the vowels before it
    // must not empty the pool.
    const withoutNg = (config: LanguageConfig): LanguageConfig => {
      // The config still names /ŋ/, so it stays in the inventory with no coda weight.
      const ng = config.phonemes.find(p => p.sound === "ŋ")!;
      const silent = { ...ng, coda: 0 };
      const swap = (p: Phoneme) => (p === ng ? silent : p);
      const coda = new Map([...config.phonemeMaps.coda].map(([sound, phones]) => [sound, phones.map(swap)]));
      return { ...config, phonemes: config.phonemes.map(swap), phonemeMaps: { ...config.phonemeMaps, coda } };
    };
    const stressRepair = (word: Word) => word.trace!.repairs.find(repair => repair.rule === "repairStressedNuclei");
    const closedBy = (word: Word, nasalCoda: boolean) => {
      const coda = word.syllables[0].coda;
      return coda.length > 0 && coda.some(p => nasal.has(p.sound)) === nasalCoda;
    };
    const repaired = (onset: number, nasalCoda: boolean, property: string) => findExample(
      word => stressRepair(word) !== undefined && closedBy(word, nasalCoda),
      { property, limit: 300, generator: createGenerator(withoutNg(fixedShape(pool, onset, 1))), options: { morphology: false } },
    ).word;

    it("does not open a word, even through a stress repair", () => {
      const word = repaired(0, false, "a stressed schwa repaired at the word's first sound before a non-nasal coda");
      expect(word.syllables[0].onset).toEqual([]);
      expect(stressRepair(word)).toMatchObject({ before: "ə", after: "u" });
    });

    it("does not come before a coda /n/ or /m/", () => {
      const word = repaired(1, true, "a stressed schwa repaired after an onset before a nasal coda");
      expect(stressRepair(word)).toMatchObject({ before: "ə", after: "u" });
    });

    it("still replaces a stressed schwa after an onset and before another coda", () => {
      const word = repaired(1, false, "a stressed schwa repaired after an onset before a non-nasal coda");
      expect(stressRepair(word)).toMatchObject({ before: "ə", after: "ʊ" });
    });

    it("still occurs after an onset in the first syllable of default English words", () => {
      const { word } = findExample(
        candidate => candidate.syllables[0].onset.length > 0 && candidate.syllables[0].nucleus[0].sound === "ʊ",
        { property: "a FOOT nucleus after the word's first onset", limit: 2_000 },
      );
      expect(word.syllables[0].nucleus[0].sound).toBe("ʊ");
    });
  });

  it.each([false, true])("preserves trace/no-trace outputs and stage draws with morphology=%s", morphology => {
    for (let seed = 835167; seed < 835167 + 1_000; seed++) {
      const [traced] = expectSameWordsAndDraws(
        () => generateWord({ seed, morphology, trace: true }), () => generateWord({ seed, morphology }), `seed ${seed}`);
      expect(traced.trace).toBeDefined();
    }
  });
});
