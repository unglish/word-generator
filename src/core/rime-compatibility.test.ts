import { describe, expect, it, vi } from "vitest";
import { createGenerator, englishConfig, generateWord, TraceCollector } from "../index.js";
import type { Phoneme, Syllable, WordGenerationContext } from "../types.js";
import { findExample } from "../test-support/find-example.js";
import { expectSameWordsAndDraws } from "../test-support/expect-same-draws.js";
import {
  assertRootRimeCompatibility, buildRootRimePolicy, excludedCodaAfterOnset, isNucleusCodaPairAllowed,
  isNucleusCompatibleWithCoda, isNucleusCompatibleWithOnset, isOnsetAllowedAfter, permitsRootNucleus,
} from "./rime-compatibility.js";
import { allowedRootVowel, repairRootNuclei, repairStressedNuclei, rimeKey } from "./nucleus-repair.js";
import { createNucleusSampler } from "./engines/fitted-common.js";
import { attestedRimes } from "./engines/fitted-data.js";
import { rootPhonologyFor } from "../test-support/root-engine-inputs.js";
import { soundChecker } from "../test-support/sound-checker.js";
import { readSounds } from "../test-support/suffix-joiner.js";

const phone = (sound: string): Phoneme => englishConfig.phonology.phonemes.find(p => p.sound === sound)!;
const schwa = { ...phone("ə"), nucleus: 1, startWord: 1, midWord: 1, endWord: 1 };
const rhotic = { ...phone("ɚ"), nucleus: 10, startWord: 0, midWord: 1, endWord: 0 };
const goose = { ...phone("u"), nucleus: 2, startWord: 0, midWord: 1, endWord: 0 };
const excluded = new Map([["ɚ", new Set(["ŋ"])]]);
function shape(nucleus: Phoneme[], coda: Phoneme[] = [phone("ŋ")]): Syllable {
  return { onset: [phone("k")], nucleus, coda, stress: "ˈ" };
}
// Hand-built repair inputs exercise multi-segment contracts; they are not generated words.
function repairContext(syllables: Syllable[], rand = vi.fn(() => 0)): WordGenerationContext {
  return { syllableCount: syllables.length, currSyllableIndex: 0, rand, trace: new TraceCollector(),
    word: { syllables, written: { clean: "", hyphenated: "" }, pronunciation: "" } };
}
const rimes = { nucleusCoda: excluded };
const stress = englishConfig.phonology.stress;
const repairPolicy = (phonemes: Phoneme[]) => ({ phonemes, stress, rimes });

describe("lexical-root nucleus/coda compatibility", () => {
  it.each([
    ["with followingOnset, only as the next sound", true, { tent: undefined, penny: undefined, petty: "vowel", pest: "vowel" }],
    ["without it, anywhere in the coda", false, { tent: "vowel", penny: undefined, petty: undefined, pest: "vowel" }],
  ])("bans every sound but n after the vowel of pen: %s", (_, followingOnset, expected) => {
    const check = soundChecker({ ...englishConfig, phonology: { ...englishConfig.phonology, codaConstraints: {
      ...englishConfig.phonology.codaConstraints,
      bannedNucleusCodaCombinations: [
        { nucleus: ["ɛ"], coda: englishConfig.phonology.codaConstraints!.allowedFinal!.filter(sound => sound !== "n"), followingOnset },
      ],
    } } });
    const words = { tent: "ˈtɛnt", penny: "ˈpɛ.ni:", petty: "ˈpɛ.ti:", pest: "ˈpɛst" };
    expect(Object.fromEntries(Object.entries(words).map(([word, sounds]) => [word, check(readSounds(englishConfig, sounds))])))
      .toEqual(expected);
  });

  it("rechecks the root rime after a configured boundary repair drops its coda", () => {
    const base = createGenerator(englishConfig);
    const findDrop = (candidate: ReturnType<typeof base.generateWord>) => {
      const stage = candidate.trace!.stages.find(s => s.name === "repairClusters");
      if (!stage || !candidate.trace!.repairs.some(r => r.rule === "repairClusters" && r.after.startsWith("|"))) return -1;
      return stage.before.findIndex((sy, i) =>
        sy.coda.length > 0 && stage.after[i]?.coda.length === 0
        && candidate.syllables[i]?.coda.length === 0 && candidate.syllables[i + 1]?.onset.length > 0);
    };
    const example = findExample(candidate => findDrop(candidate) >= 0, {
      property: "a boundary coda drop leaving an open syllable before an onset",
      limit: 2_000, generator: base, options: { morphology: false },
    });
    const si = findDrop(example.word);
    const vowel = example.word.lexical!.root[si].nucleus[0].sound;
    const nextOnset = example.word.lexical!.root[si + 1].onset[0].sound;
    const fixed = createGenerator({
      ...englishConfig,
      phonology: {
        ...englishConfig.phonology,
        codaConstraints: {
          ...englishConfig.phonology.codaConstraints,
          bannedNucleusCodaCombinations: [
            ...(englishConfig.phonology.codaConstraints?.bannedNucleusCodaCombinations ?? []),
            { nucleus: [vowel], coda: [nextOnset], followingOnset: true },
          ],
        },
      },
    });
    const repaired = fixed.generateWord(example.options);
    const repairs = repaired.trace!.repairs;
    expect(repairs).toContainEqual(expect.objectContaining({ rule: "repairClusters", after: expect.stringMatching(/^\|/) }));
    expect(repairs).toContainEqual(expect.objectContaining({ rule: "repairNucleusRime", before: vowel }));
    expect(repaired.lexical!.root[si].coda).toEqual([]);
    expect(repaired.lexical!.root[si].nucleus[0].sound).not.toBe(vowel);
  });

  it("preserves a retained coda during public stress repair and records excluded candidates", () => {
    const config = {
      ...englishConfig,
      phonology: {
        ...englishConfig.phonology,
        stress: {
          ...englishConfig.phonology.stress,
          nucleus: {
            ...englishConfig.phonology.stress.nucleus,
            stressedNucleusBan: [...(englishConfig.phonology.stress.nucleus.stressedNucleusBan ?? []), "ɪ"],
          },
        },
      },
    };
    const { word } = findExample(candidate =>
      candidate.trace!.repairs.some(r => r.rule === "repairStressedNuclei" && r.nucleusReplacement?.coda.includes("ŋ")), {
      property: "a public stressed-nucleus repair before /ŋ/", limit: 2_000,
      generator: createGenerator(config), options: { morphology: false },
    });
    const repair = word.trace!.repairs.find(r => r.rule === "repairStressedNuclei" && r.nucleusReplacement?.coda.includes("ŋ"))!;
    const si = repair.nucleusReplacement!.syllableIndex;
    const stage = word.trace!.stages.find(s => s.name === "repairStressedNuclei")!;
    expect(stage.before[si].nucleus).toContain("ɪ");
    expect(stage.after[si].coda).toEqual(stage.before[si].coda);
    expect(stage.after[si].nucleus).not.toContain("ɪ");
    expect(repair.nucleusReplacement).toMatchObject({ domain: "lexical-root", weighting: "nucleus-only" });
    expect(repair.nucleusReplacement!.positivePairExclusions).toBeGreaterThan(0);
    expect(() => assertRootRimeCompatibility(word.lexical!.root, buildRootRimePolicy(config.phonology.codaConstraints))).not.toThrow();
  });

  it("repairs a vowel to one the dictionary has before the whole coda (#539)", () => {
    const { stress: pronunciationStress } = englishConfig.phonology;
    // Banning a common stressed vowel makes the repair frequent enough to check.
    const generator = createGenerator({
      ...englishConfig,
      phonology: { ...englishConfig.phonology, stress: { ...pronunciationStress, nucleus: {
        ...pronunciationStress.nucleus,
        stressedNucleusBan: [...(pronunciationStress.nucleus.stressedNucleusBan ?? []), "ɪ"],
      } } },
    });
    const known = attestedRimes(englishConfig.root.fittedRoots);
    const repaired = Array.from({ length: 2_000 }, (_, seed) => generator.generateWord({ seed, morphology: false, trace: true }))
      .flatMap(word => word.trace!.repairs.filter(r => r.rule === "repairStressedNuclei"))
      .map(r => [r.after, ...r.nucleusReplacement!.coda].join(" "));
    expect(repaired.length).toBeGreaterThan(100);
    expect(repaired.filter(rime => !known.has(rime))).toEqual([]);
  });

  it("falls back to every legal vowel when none is attested before the coda (#539)", () => {
    const vowels = [goose, phone("ɑ"), rhotic];
    const kt = [phone("k"), phone("t")];
    const repaired = (attested: string[]) => {
      const context = repairContext([shape([schwa], kt)]);
      repairStressedNuclei(context, { ...repairPolicy(vowels), attestedRimes: new Set(attested) });
      return { vowel: context.word.syllables[0].nucleus[0].sound, record: context.trace!.repairs[0].nucleusReplacement };
    };
    const matched = repaired([rimeKey("ɑ", kt)]);
    expect(matched.vowel).toBe("ɑ");
    expect(matched.record).toMatchObject({ eligibleCandidateEntries: 1, unattestedRimeExclusions: 2 });
    const unmatched = repaired([rimeKey("ɑ", [phone("k")])]);
    expect(unmatched.record).toMatchObject({ eligibleCandidateEntries: 3 });
    expect(unmatched.record).not.toHaveProperty("unattestedRimeExclusions");
  });

  it("replays copied-back final root stress repair with a prefix offset", () => {
    const config = {
      ...englishConfig,
      morphology: {
        ...englishConfig.morphology!,
        prefixes: englishConfig.morphology!.prefixes.filter(a => a.written === "un"),
        suffixes: englishConfig.morphology!.suffixes.filter(a => a.written === "tion"),
        templateWeights: { bare: 0, prefixed: 0, suffixed: 0, both: 1 },
      },
    };
    const { word } = findExample(candidate =>
      candidate.trace!.repairs.some(r => r.rule === "repairFinalStressedNuclei" && r.nucleusReplacement !== undefined), {
      property: "a prefixed+suffixed final stressed nucleus repair", limit: 1_000,
      generator: createGenerator(config), options: { morphology: true },
    });
    const repair = word.trace!.repairs.find(r => r.rule === "repairFinalStressedNuclei" && r.nucleusReplacement !== undefined)!;
    expect(word.lexical!.rootSyllableStart).toBe(1);
    expect(repair.nucleusReplacement!.domain).toBe("lexical-root");
    expect(repair.nucleusReplacement!.syllableIndex).toBeGreaterThanOrEqual(0);
    expect(repair.nucleusReplacement!.syllableIndex).toBeLessThan(word.lexical!.root.length);
    expect(() => assertRootRimeCompatibility(word.lexical!.root, buildRootRimePolicy(config.phonology.codaConstraints))).not.toThrow();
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
    expect(isNucleusCodaPairAllowed("ɚ", "ŋ", 0, rimes)).toBe(false);
    expect(isNucleusCompatibleWithCoda("ɚ", [phone("k"), phone("ŋ")], rimes)).toBe(false);
    const syllables = [shape([goose, rhotic], [phone("k"), phone("ŋ")])];
    expect(() => assertRootRimeCompatibility(syllables, rimes)).toThrow(/nucleus 1, coda 1/);
    expect(() => assertRootRimeCompatibility(syllables, {})).not.toThrow();
    expect(() => assertRootRimeCompatibility([shape([rhotic], [])], rimes)).not.toThrow();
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

  it.each([false, true])("preserves trace/no-trace output and stage draws with morphology=%s", morphology => {
    for (let seed = 1777; seed < 1777 + 1000; seed++) {
      const [on] = expectSameWordsAndDraws(
        () => generateWord({ seed, morphology, trace: true }), () => generateWord({ seed, morphology }), `seed ${seed}`);
      expect(on.trace).toBeDefined();
    }
  });
});

describe("rimes allowed after a whole onset", () => {
  const config = {
    ...englishConfig,
    phonology: {
      ...englishConfig.phonology,
      codaConstraints: {
        bannedOnsetRimeCombinations: [{ onsetFinal: ["p"], coda: ["f"] }],
        wholeOnsetRimes: [{ onsets: [["s", "p"], ["s", "t"]], nuclei: ["u", "ɑ"], bannedCoda: ["ŋ"] }],
      },
    },
  };
  const onsets = ["s p", "s t", "p", "s p l", ""].map(sounds => sounds.split(" ").filter(Boolean).map(phone));

  it("limits only the listed onsets", () => {
    const { onsetRime } = buildRootRimePolicy(config.phonology.codaConstraints);
    const allowed = (vowel: string) => onsets.map(onset => isNucleusCompatibleWithOnset(vowel, onset, onsetRime));
    expect(allowed("u")).toEqual([true, true, true, true, true]);
    expect(allowed("ɛ")).toEqual([false, false, true, true, true]);
    // The ban for a last "p" still applies to "s p".
    expect(onsets.map(onset => [...excludedCodaAfterOnset(onset, onsetRime) ?? []].sort())).toEqual([["f", "ŋ"], ["ŋ"], ["f"], [], []]);
  });

  it("rejects another nucleus in a root, and repairs it to an allowed one", () => {
    const { onsetRime } = buildRootRimePolicy(config.phonology.codaConstraints);
    const root = (): Syllable[] => [{ onset: onsets[0], nucleus: [phone("ɛ")], coda: [phone("t")], stress: "ˈ" }];
    expect(() => assertRootRimeCompatibility(root(), { onsetRime })).toThrow(/onset\/rime pair/);
    const context = repairContext(root());
    repairRootNuclei(context, { ...repairPolicy([phone("ɛ"), phone("u")]), rimes: { onsetRime } });
    expect(context.word.syllables[0].nucleus[0].sound).toBe("u");
  });

  it("lets an onset with `after` follow only the listed rimes, and repairs the vowel before it", () => {
    const { onsetRime } = buildRootRimePolicy({
      wholeOnsetRimes: [{ onsets: [["s", "p"]], nuclei: ["u"], after: { nuclei: ["ɛ"], codaFinal: ["n"] } }],
    });
    const allowed = (nucleus: string | undefined, coda: string[], onset = onsets[0]) =>
      isOnsetAllowedAfter(onset, nucleus, coda.map(phone), onsetRime);
    expect([allowed("ɛ", ["n"]), allowed("ɛ", ["l", "n"])]).toEqual([true, true]);
    expect([allowed(undefined, []), allowed("ɛ", []), allowed("ɛ", ["t"]), allowed("u", ["n"])]).toEqual([false, false, false, false]);
    expect(allowed(undefined, [], onsets[1])).toBe(true);

    const context = repairContext([
      { onset: [], nucleus: [phone("u")], coda: [phone("n")], stress: "ˈ" },
      { onset: onsets[0], nucleus: [phone("u")], coda: [] },
    ]);
    repairRootNuclei(context, { ...repairPolicy([phone("u"), phone("ɛ")]), rimes: { onsetRime } });
    expect(context.word.syllables.map(({ nucleus }) => nucleus[0].sound)).toEqual(["ɛ", "u"]);
  });

  it("keeps onsets with the same last sound apart in the nucleus sampler", () => {
    const rows = [{ outcome: "ɛ", weight: 10 }, { outcome: "u", weight: 1 }];
    const model = { ...englishConfig.root.fittedRoots, nucleusByOnset: { "mono|p": rows }, nucleusByOnsetClass: {}, onsetVowels: undefined };
    const sampler = createNucleusSampler(model, { ...rootPhonologyFor(config), repairs: [] });
    const draw = (onset: Phoneme[]) => sampler("mono", onset, () => 0)[0].sound;
    expect([draw(onsets[2]), draw(onsets[0]), draw(onsets[2])]).toEqual(["ɛ", "u", "ɛ"]);
  });
});

describe("English rime ban rules", () => {
  it("name only sounds in the phoneme inventory", () => {
    // A sound outside the inventory can never match, so its entry is silently dead.
    const inventory = new Set(englishConfig.phonology.phonemes.map(p => p.sound));
    const constraints = englishConfig.phonology.codaConstraints!;
    const named = [
      ...constraints.bannedNucleusCodaCombinations!.flatMap(rule => [...rule.nucleus, ...rule.coda]),
      ...constraints.bannedOnsetRimeCombinations!.flatMap(rule => [...rule.onsetFinal, ...(rule.nucleus ?? []), ...(rule.coda ?? [])]),
      ...constraints.wholeOnsetRimes!.flatMap(rule => [...rule.onsets.flat(), ...rule.nuclei, ...(rule.bannedCoda ?? []), ...(rule.after?.nuclei ?? []), ...(rule.after?.codaFinal ?? [])]),
    ];
    expect(named.filter(sound => !inventory.has(sound))).toEqual([]);
  });

  it("leave a vowel to stress after every onset, at the end of a root and before every coda sound the onset allows", () => {
    // Stress repair throws when no vowel is left.
    const { nucleusRepair, tables } = rootPhonologyFor(englishConfig);
    const { rimes } = nucleusRepair;
    const vowels = tables.positionPhonemes.nucleus.map(p => p.sound).filter(v => !stress.nucleus!.stressedNucleusBan!.includes(v));
    const listed = [...new Set([...englishConfig.phonology.clusterLimits!.attestedOnsets!, ...tables.positionPhonemes.onset.map(p => [p.sound])])];
    const stuck = listed.flatMap(sounds => {
      const onset = sounds.map(phone);
      const codas = tables.positionPhonemes.coda.filter(({ sound }) => !excludedCodaAfterOnset(onset, rimes.onsetRime)?.has(sound));
      return codas.filter(coda => !vowels.some(vowel => permitsRootNucleus(vowel, { onset, nucleus: [], coda: [coda] }, undefined, rimes)))
        .map(({ sound }) => `${sounds.join("")}-${sound}`);
    });
    expect(stuck).toEqual([]);
    const stuckOpen = listed.filter(sounds => {
      const open = (vowel: string): Syllable[] => [{ onset: sounds.map(phone), nucleus: [phone(vowel)], coda: [] }];
      return !vowels.some(vowel => allowedRootVowel(nucleusRepair, open(vowel), 0, vowel));
    });
    expect(stuckOpen).toEqual([]);
  });

  it("keeps empty onset and literal '#' onset bans distinct in the nucleus sampler", () => {
    const hashPhone: Phoneme = { ...phone("p"), sound: "#" };
    const phonology = rootPhonologyFor({
      ...englishConfig,
      phonology: {
        ...englishConfig.phonology,
        phonemes: [...englishConfig.phonology.phonemes, hashPhone],
        codaConstraints: {
          bannedOnsetRimeCombinations: [{ onsetFinal: ["#"], nucleus: ["æ"] }],
        },
      },
    });
    const baseModel = englishConfig.root.fittedRoots;
    const model = {
      ...baseModel,
      nucleusByOnset: {
        "mono|#": [{ outcome: "æ", weight: 10 }, { outcome: "ɛ", weight: 1 }],
      },
      nucleusByOnsetClass: {},
    };
    const rules = { ...phonology, repairs: [] };
    const samplerA = createNucleusSampler(model, rules);
    expect(samplerA("mono", [hashPhone], () => 0)[0].sound).toBe("ɛ");
    expect(samplerA("mono", [], () => 0)[0].sound).toBe("æ");

    const samplerB = createNucleusSampler(model, rules);
    expect(samplerB("mono", [], () => 0)[0].sound).toBe("æ");
    expect(samplerB("mono", [hashPhone], () => 0)[0].sound).toBe("ɛ");
  });
});
