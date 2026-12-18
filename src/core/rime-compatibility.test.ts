import { describe, expect, it, vi } from "vitest";
import { createGenerator, englishConfig, generateWord, TraceCollector } from "../index.js";
import type { LanguageConfig } from "../config/language.js";
import type { Phoneme, Syllable, Word, WordGenerationContext } from "../types.js";
import { findExample } from "../test-support/find-example.js";
import { expectSameWordsAndDraws } from "../test-support/expect-same-draws.js";
import { ruleStress } from "../test-support/rule-stress.js";
import { assertRootRimeCompatibility, buildRootRimePolicy, isNucleusCodaPairAllowed, isNucleusCompatibleWithCoda } from "./rime-compatibility.js";
import { repairRootNuclei, repairStressedNuclei } from "./nucleus-repair.js";

const phone = (sound: string): Phoneme => englishConfig.phonemes.find(p => p.sound === sound)!;
const schwa = { ...phone("ə"), nucleus: 1, startWord: 1, midWord: 1, endWord: 1 };
const rhotic = { ...phone("ɚ"), nucleus: 10, startWord: 0, midWord: 1, endWord: 0 };
const goose = { ...phone("u"), nucleus: 2, startWord: 0, midWord: 1, endWord: 0 };
const pairRules = [{ nucleus: ["ɚ"], coda: ["ŋ"] }];
const excluded = new Map([["ɚ", new Set(["ŋ"])]]);

function fixedRoot(nuclei: Phoneme[] = [schwa, rhotic, goose], syllables = 2): LanguageConfig {
  const target = 3 * syllables;
  const coda = { ...phone("ŋ"), startWord: 1, midWord: 1, endWord: 1 };
  const one: [number, number][] = [[1, 1]];
  return {
    ...englishConfig,
    // Force the specified nucleus and coda weights to exercise the downstream repair.
    rootEngine: "legacy-weighted",
    phonemes: [...englishConfig.phonemes.filter(p => p.nucleus === undefined), ...nuclei, coda],
    phonemeMaps: {
      ...englishConfig.phonemeMaps,
      onset: new Map([["k", [phone("k")]]]),
      nucleus: new Map(nuclei.map(p => [p.sound, [p]])),
      coda: new Map([["ŋ", [coda]]]),
    },
    clusterConstraint: undefined,
    clusterLimits: { maxOnset: 1, maxCoda: 1 },
    clusterWeights: undefined,
    codaConstraints: { allowedFinal: ["ŋ"], bannedNucleusCodaCombinations: pairRules },
    gapSpellings: [], morphology: undefined,
    // These English spelling rules name vowels this reduced inventory lacks.
    writtenFormConstraints: { ...englishConfig.writtenFormConstraints, hardLetters: undefined, oneLetterWords: undefined },
    syllableStructure: { maxOnsetLength: 1, maxNucleusLength: 1, maxCodaLength: 1 },
    phonemeLengthWeights: [[target, 1]],
    phonemeToSyllableWeights: { [target]: [[syllables, 1]] },
    generationWeights: {
      ...englishConfig.generationWeights,
      onsetLength: { monosyllabic: one, followingNucleus: one, default: one, long: one },
      codaLength: { monosyllabic: {}, monosyllabicDefault: one, polysyllabicNonzero: one, zeroWeightEndOfWord: 0, zeroWeightMidWord: 0 },
      probability: { ...englishConfig.generationWeights.probability, finalS: 0, nasalStopExtension: 0 },
      boundaryPolicy: { equalSonorityDrop: 0, risingCodaDrop: 0 },
    },
    pronunciation: {
      ...englishConfig.pronunciation, vowelReduction: undefined,
      aspiration: { enabled: false, targets: [{ segment: "onset" }], rules: [{ id: "off", when: {}, probability: 0 }], fallbackProbability: 0 },
      // Allow the fixture's unstressed-nucleus inventory to take secondary stress.
      stress: ruleStress({ type: "fixed", fixedPosition: 0 }, {
        nucleus: { ...englishConfig.pronunciation.stress.nucleus, secondaryStressBan: undefined },
      }),
    },
  };
}
function shape(nucleus: Phoneme[], coda: Phoneme[] = [phone("ŋ")]): Syllable {
  return { onset: [phone("k")], nucleus, coda, stress: "ˈ" };
}
// Hand-built repair inputs exercise multi-segment contracts; they are not generated words.
function repairContext(syllables: Syllable[], rand = vi.fn(() => 0)): WordGenerationContext {
  return { syllableCount: syllables.length, currSyllableIndex: 0, rand, trace: new TraceCollector(),
    word: { syllables, written: { clean: "", hyphenated: "" }, pronunciation: "" } };
}
const rimes = { nucleusCoda: excluded };
const stress = englishConfig.pronunciation.stress;
const repairPolicy = (phonemes: Phoneme[]) => ({ phonemes, stress, rimes, forbidOpenCheckedFinal: false });

describe("lexical-root nucleus/coda compatibility", () => {
  it("rechecks the root rime after a configured boundary repair drops its coda", () => {
    const vowels = [
      { ...rhotic, nucleus: 100, startWord: 1, midWord: 0 },
      { ...goose, nucleus: 1, startWord: 1, endWord: 1 },
    ];
    const config = fixedRoot(vowels);
    const k = { ...phone("k"), startWord: 1, midWord: 0, endWord: 0 };
    const r = { ...phone("r"), startWord: 0, midWord: 1, endWord: 1, onset: 1_000_000, coda: 0 };
    const l = { ...phone("l"), startWord: 1, midWord: 1, endWord: 1 };
    config.phonemes = [...config.phonemes.filter(p => !["k", "r", "l"].includes(p.sound)), k, r, l];
    config.phonemeMaps.onset = new Map([["k", [k]], ["r", [r]]]);
    config.phonemeMaps.coda = new Map([["l", [l]], ["r", [r]]]);
    config.clusterConstraint = { banned: [["l", "r"]], repair: "drop-coda" };
    config.codaConstraints = { allowedFinal: ["l"] };
    const before = createGenerator(config);
    const fixed = createGenerator({ ...config, codaConstraints: {
      ...config.codaConstraints,
      bannedNucleusCodaCombinations: [{ nucleus: ["ɚ"], coda: ["r"], followingOnset: true }],
    } });
    const example = findExample(word => {
      const trace = word.trace!;
      return trace.repairs.some(({ rule, before, after }) => rule === "repairClusters" && before === "l|r" && after === "|r")
        && word.syllables[0].nucleus[0].sound === "ɚ";
    }, {
      property: "an open /ɚ/ before /r/ exposed by a cluster repair", limit: 8, generator: before,
      options: { syllableCount: 2, morphology: false },
    });
    const word = fixed.generateWord(example.options);
    const repairs = word.trace!.repairs;
    expect(repairs).toContainEqual(expect.objectContaining({ rule: "repairClusters", before: "l|r", after: "|r" }));
    expect(repairs).toContainEqual(expect.objectContaining({ rule: "repairNucleusRime", before: "ɚ", after: "u" }));
    expect(word.syllables[0].coda).toEqual([]);
    expect(word.syllables[0].nucleus[0].sound).toBe("u");
    expect(word.syllables[1].onset[0].sound).toBe("r");
  });

  it("filters copied-back final root repairs before spelling with a prefix offset", () => {
    const config = fixedRoot();
    const templates = { bare: 0, prefixed: 0, suffixed: 0, both: 1 };
    config.morphology = { ...englishConfig.morphology!,
      prefixes: englishConfig.morphology!.prefixes.filter(affix => affix.written === "un"),
      suffixes: englishConfig.morphology!.suffixes.filter(affix => affix.written === "tion"),
      templateWeights: templates,
    };
    let repaired = 0;
    const generator = createGenerator(config);
    for (let seed = 0; seed < 40; seed++) {
      const word = generator.generateWord({ seed, syllableCount: 2, morphology: true, trace: true });
      expect(word.lexical!.rootSyllableStart).toBe(1);
      const root = word.trace!.stages.find(stage => stage.name === "generateWrittenForm")!.before;
      for (const syllable of root) {
        expect(syllable.coda).toEqual(["ŋ"]);
        expect(syllable.nucleus).not.toContain("ɚ");
      }
      const events = word.trace!.repairs.filter(event => event.rule === "repairFinalStressedNuclei" && event.nucleusReplacement);
      for (const event of events) {
        repaired++;
        expect(event.after).toBe("u");
        expect(event.nucleusReplacement).toMatchObject({ syllableIndex: 1, coda: ["ŋ"], positivePairExclusions: 1 });
      }
    }
    expect(repaired).toBeGreaterThan(0);
  });

  it("uses the retained root coda for copied-back repairs without constraining affix repairs", () => {
    const context = repairContext([shape([schwa]), shape([schwa], [])]);
    const retained = shape([schwa]);
    repairStressedNuclei(context, repairPolicy([rhotic, goose]), { syllables: [retained], start: 1 });
    expect(context.word.syllables.map(syllable => syllable.nucleus[0].sound)).toEqual(["ɚ", "u"]);
    expect(context.trace!.repairs[0].nucleusReplacement).toBeUndefined();
    expect(context.trace!.repairs[1].nucleusReplacement).toMatchObject({ syllableIndex: 0, coda: ["ŋ"] });
    expect(context.rand).toHaveBeenCalledTimes(2);
  });

  it.each([0, -1, Infinity, NaN, Number.MAX_VALUE])("rejects invalid edge pools before RNG (%s)", weight => {
    const source = { ...schwa, nucleusWordPosition: { initial: 1, medial: 0, final: 1 } };
    const options = [goose, phone("ɑ")].map(phoneme => ({ ...phoneme, nucleus: weight,
      nucleusWordPosition: { initial: 1, medial: 2, final: 1 } }));
    const context = repairContext([shape([source])]);
    expect(() => repairRootNuclei(context, repairPolicy(options))).toThrow(/finite positive weight/);
    expect(context.rand).not.toHaveBeenCalled();
  });

  it("keeps edge replacement's relative position weights", () => {
    const source = { ...schwa, nucleusWordPosition: { initial: 1, medial: 0, final: 1 } };
    const options = [
      { ...goose, nucleus: 1, nucleusWordPosition: { initial: 1, medial: 2, final: 1 } },
      { ...phone("ɑ"), nucleus: 2, nucleusWordPosition: { initial: 1, medial: 3, final: 1 } },
    ];
    for (const [roll, expected] of [[0.249, "u"], [0.25, "ɑ"]] as const) {
      const context = repairContext([shape([source])], vi.fn(() => roll));
      repairRootNuclei(context, repairPolicy(options));
      expect(context.word.syllables[0].nucleus[0].sound).toBe(expected);
      expect(context.rand).toHaveBeenCalledTimes(1);
    }
  });

  it("checks any nucleus and any coda segment, including nonfirst segments", () => {
    expect(isNucleusCodaPairAllowed("ɚ", "ŋ", excluded)).toBe(false);
    expect(isNucleusCompatibleWithCoda("ɚ", [phone("k"), phone("ŋ")], excluded)).toBe(false);
    const syllables = [shape([goose, rhotic], [phone("k"), phone("ŋ")])];
    expect(() => assertRootRimeCompatibility(syllables, rimes)).toThrow(/nucleus 1, coda 1/);
    expect(() => assertRootRimeCompatibility(syllables, {})).not.toThrow();
    expect(() => assertRootRimeCompatibility([shape([rhotic], [])], rimes)).not.toThrow();
  });

  it("preserves a retained coda during public stress repair and records excluded candidates", () => {
    const { word } = findExample(word => word.trace!.repairs.some(repair => repair.rule === "repairStressedNuclei"), {
      property: "a public stressed-nucleus repair", limit: 10, generator: createGenerator(fixedRoot()),
      options: { syllableCount: 2, morphology: false },
    });
    const stage = word.trace!.stages.find(item => item.name === "repairStressedNuclei")!;
    expect(stage.before[0]).toEqual({ onset: ["k"], nucleus: ["ə"], coda: ["ŋ"], stress: "ˈ" });
    expect(stage.before[1]).toMatchObject({ onset: ["k"], nucleus: ["ə"], coda: ["ŋ"] });
    expect(stage.after[0]).toEqual({ onset: ["k"], nucleus: ["u"], coda: ["ŋ"], stress: "ˈ" });
    expect(stage.after[1]).toEqual(stage.before[1]);
    expect(word.trace!.repairs.find(repair => repair.rule === "repairStressedNuclei")!.nucleusReplacement).toEqual({
      domain: "lexical-root", syllableIndex: 0, nucleusIndex: 0, coda: ["ŋ"],
      edges: { initial: false, final: false }, weighting: "nucleus-only",
      eligibleCandidateEntries: 1, positivePairExclusions: 1, totalWeight: 2,
    });
  });

  it("honors custom exclusions without silently imposing default English pair bans", () => {
    const config = fixedRoot();
    config.codaConstraints!.bannedNucleusCodaCombinations = [{ nucleus: ["u"], coda: ["ŋ"] }];
    const word = createGenerator(config).generateWord({ seed: 17, syllableCount: 2, morphology: false, trace: true });
    expect(word.syllables[0].nucleus[0].sound).toBe("ɚ");
    expect(word.syllables[0].coda.map(p => p.sound)).toEqual(["ŋ"]);
  });

  it("keeps the assertion scoped before custom surface reduction", () => {
    const config = fixedRoot();
    config.pronunciation.vowelReduction = { enabled: true, reduceSecondaryStress: true, rules: [{ source: "ə", target: "ɚ", probability: 100 }] };
    const prepare = (word: Word) => word.trace!.stages.find(stage => stage.name === "generateWrittenForm")!.before;
    // reduceSecondaryStress reaches the ə only when the second syllable takes secondary stress.
    const { word } = findExample(word => prepare(word)[1].stress === "ˌ", {
      property: "a secondary-stressed second root syllable", limit: 30, generator: createGenerator(config),
      options: { syllableCount: 2, morphology: false },
    });
    const prepared = prepare(word);
    expect(prepared[1]).toEqual({ onset: ["k"], nucleus: ["ə"], coda: ["ŋ"], stress: "ˌ" });
    expect(word.syllables[1].nucleus[0].sound).toBe("ɚ");
    expect(word.syllables[1].coda.map(p => p.sound)).toEqual(["ŋ"]);
  });

  it("filters a hand-built exposed edge while preserving its retained coda", () => {
    const source = { ...schwa, nucleusWordPosition: { initial: 0, medial: 1, final: 0 } };
    const alternatives = [rhotic, goose].map(p => ({ ...p, nucleusWordPosition: { initial: 3, medial: 0, final: 0 } }));
    const context = repairContext([{ onset: [], nucleus: [source], coda: [phone("ŋ")] }]);
    repairRootNuclei(context, repairPolicy([source, ...alternatives]));
    expect(context.word.syllables[0].nucleus[0].sound).toBe("u");
    expect(context.word.syllables[0].coda.map(p => p.sound)).toEqual(["ŋ"]);
    expect(context.trace!.repairs[0].nucleusReplacement).toEqual({
      domain: "lexical-root", syllableIndex: 0, nucleusIndex: 0, coda: ["ŋ"],
      edges: { initial: true, final: false }, weighting: "nucleus-times-word-position",
      eligibleCandidateEntries: 1, positivePairExclusions: 1, totalWeight: 6,
    });
    expect(context.rand).toHaveBeenCalledTimes(1);
  });

  it.each([[], [rhotic], [{ ...goose, nucleus: 0 }], [{ ...goose, nucleus: -1 }], [{ ...goose, nucleus: Infinity }], [{ ...goose, nucleus: NaN }]].map(alternatives => ({ alternatives })))(
    "throws only when the first-nucleus stress repair is invoked with no finite positive eligible pool: $alternatives", ({ alternatives }) => {
      const config = fixedRoot([schwa, ...alternatives]);
      expect(() => createGenerator(config).generateWord({ seed: 17, syllableCount: 2, morphology: false })).toThrow(/No eligible stressed nucleus/);
      expect(() => createGenerator(fixedRoot([schwa, ...alternatives], 1)).generateWord({ seed: 17, syllableCount: 1, morphology: false })).toThrow(/No eligible stressed nucleus/);
      const context = repairContext([shape([schwa])]);
      expect(() => repairStressedNuclei(context, repairPolicy([schwa, ...alternatives]))).toThrow(/No eligible stressed nucleus/);
      expect(context.rand).not.toHaveBeenCalled();
    });

  it("keeps stress repair's nucleus-only relative weights and one selection draw", () => {
    for (const [roll, expected] of [[0.24, "u"], [0.25, "ɑ"]] as const) {
      const context = repairContext([shape([schwa])], vi.fn(() => roll));
      const pool = [rhotic, { ...goose, nucleus: 1 }, { ...phone("ɑ"), nucleus: 3, startWord: 500 }];
      repairStressedNuclei(context, repairPolicy(pool));
      expect(context.word.syllables[0].nucleus[0].sound).toBe(expected);
      expect(context.rand).toHaveBeenCalledTimes(1);
      expect(context.trace!.repairs[0].nucleusReplacement).toMatchObject({ eligibleCandidateEntries: 2, totalWeight: 4, positivePairExclusions: 1 });
    }
  });

  it("rejects overflowing total weight before a stress selection draw", () => {
    const context = repairContext([shape([schwa])]);
    const pool = [{ ...goose, nucleus: Number.MAX_VALUE }, { ...phone("ɑ"), nucleus: Number.MAX_VALUE }];
    expect(() => repairStressedNuclei(context, repairPolicy(pool))).toThrow(/finite positive weight/);
    expect(context.rand).not.toHaveBeenCalled();
  });

  it("does not count zero-weight pair exclusions as positive candidates", () => {
    const context = repairContext([shape([schwa])]);
    repairStressedNuclei(context, repairPolicy([{ ...rhotic, nucleus: 0 }, goose]));
    expect(context.trace!.repairs[0].nucleusReplacement).toMatchObject({ positivePairExclusions: 0, totalWeight: 2 });
  });

  it("does not broaden first-nucleus stress repair to a later banned stress nucleus", () => {
    const context = repairContext([shape([goose, schwa])]);
    repairStressedNuclei(context, repairPolicy([goose]));
    expect(context.word.syllables[0].nucleus).toEqual([goose, schwa]);
    expect(context.rand).not.toHaveBeenCalled();
  });

  it("validates each edge replacement against the coda without another nucleus blocking the pool", () => {
    const invalid = { ...rhotic, nucleusWordPosition: { initial: 1, medial: 0, final: 1 } };
    const allowed = { ...goose, nucleusWordPosition: { initial: 1, medial: 1, final: 1 } };
    const context = repairContext([shape([invalid, invalid])]);
    repairRootNuclei(context, repairPolicy([invalid, allowed]));
    expect(context.word.syllables[0].nucleus.map(p => p.sound)).toEqual(["u", "u"]);
    expect(context.rand).toHaveBeenCalledTimes(2);
    expect(context.trace!.repairs.map(repair => repair.nucleusReplacement!.nucleusIndex)).toEqual([0, 1]);
    expect(() => assertRootRimeCompatibility(context.word.syllables, rimes)).not.toThrow();
  });

  it("throws before an edge selection draw if all positive candidates conflict with the coda", () => {
    const source = { ...schwa, nucleusWordPosition: { initial: 1, medial: 0, final: 1 } };
    const alternative = { ...rhotic, nucleusWordPosition: { initial: 1, medial: 1, final: 1 } };
    const context = repairContext([shape([source])]);
    expect(() => repairRootNuclei(context, repairPolicy([source, alternative]))).toThrow(/No eligible nucleus/);
    expect(context.rand).not.toHaveBeenCalled();
  });

  it("detaches replacement snapshots from caller-owned arrays and objects", () => {
    const trace = new TraceCollector();
    const detail = { domain: "lexical-root" as const, syllableIndex: 0, nucleusIndex: 0, coda: ["ŋ"],
      edges: { initial: false, final: false }, weighting: "nucleus-only" as const,
      eligibleCandidateEntries: 1, positivePairExclusions: 1, totalWeight: 2 };
    trace.recordRepair("repairStressedNuclei", "ə", "u", undefined, detail);
    detail.coda[0] = "s"; detail.edges.initial = true;
    expect(trace.repairs[0].nucleusReplacement!.coda).toEqual(["ŋ"]);
    expect(trace.repairs[0].nucleusReplacement!.edges.initial).toBe(false);
  });

  it("preserves public outputs and stage draws when an added configured pair is inapplicable", () => {
    const plainConfig = fixedRoot([schwa, goose]);
    plainConfig.codaConstraints!.bannedNucleusCodaCombinations = [];
    const constrainedConfig = fixedRoot([schwa, goose]);
    const plain = createGenerator(plainConfig), constrained = createGenerator(constrainedConfig);
    for (let seed = 712; seed < 712 + 100; seed++) {
      const options = { seed, syllableCount: 2, morphology: false };
      expectSameWordsAndDraws(() => constrained.generateWord(options), () => plain.generateWord(options), `seed ${seed}`);
    }
  });

  it.each([false, true])("preserves trace/no-trace output and stage draws with morphology=%s", morphology => {
    for (let seed = 1777; seed < 1777 + 1000; seed++) {
      const [on] = expectSameWordsAndDraws(
        () => generateWord({ seed, morphology, trace: true }), () => generateWord({ seed, morphology }), `seed ${seed}`);
      expect(on.trace).toBeDefined();
    }
  });
});

describe("English rime ban rules", () => {
  it("name only sounds in the phoneme inventory", () => {
    // A sound outside the inventory can never match, so its entry is silently dead.
    const inventory = new Set(englishConfig.phonemes.map(p => p.sound));
    const constraints = englishConfig.codaConstraints!;
    const named = [
      ...constraints.bannedNucleusCodaCombinations!.flatMap(rule => [...rule.nucleus, ...rule.coda]),
      ...constraints.bannedOnsetRimeCombinations!.flatMap(rule => [...rule.onsetFinal, ...(rule.nucleus ?? []), ...(rule.coda ?? [])]),
    ];
    expect(named.filter(sound => !inventory.has(sound))).toEqual([]);
  });

  // Inside English roots /ŋ/ follows only short vowels (sing, bang, sung,
  // song). CMU's ordinary words have one tense vowel before /ŋ/ (faring) (#463).
  const tenseBeforeVelarNasal = ["i:", "u", "eɪ", "aɪ", "aʊ", "əʊ", "ɔɪ", "ɜ", "ʊ"];

  it("bans every tense vowel and diphthong before /ŋ/ and keeps the short vowels", () => {
    const { nucleusCoda } = buildRootRimePolicy(englishConfig.codaConstraints);
    expect(tenseBeforeVelarNasal.filter(vowel => isNucleusCodaPairAllowed(vowel, "ŋ", nucleusCoda))).toEqual([]);
    expect(["ɪ", "ɛ", "æ", "ʌ", "ɑ", "ɔ", "ə"].filter(vowel => !isNucleusCodaPairAllowed(vowel, "ŋ", nucleusCoda))).toEqual([]);
  });

  it("generates no root syllable with a tense vowel or diphthong before /ŋ/", () => {
    // Seeds 1878 to 10718 reach these rimes on main before #463, through stress
    // repair and through generation.
    const tense = new Set(tenseBeforeVelarNasal);
    const found: string[] = [];
    let shortBeforeVelarNasal = 0;
    for (let seed = 0; seed < 11_000; seed++) {
      const word = generateWord({ seed });
      for (const { nucleus, coda } of word.lexical!.root) {
        if (!coda.some(p => p.sound === "ŋ")) continue;
        if (nucleus.some(p => tense.has(p.sound))) found.push(`${seed} ${word.written.clean} /${word.pronunciation}/`);
        else shortBeforeVelarNasal++;
      }
    }
    expect(found).toEqual([]);
    // The sample still writes /ŋ/ after short vowels (sing, bang).
    expect(shortBeforeVelarNasal).toBeGreaterThan(0);
  });
});
