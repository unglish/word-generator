import { describe, expect, it } from "vitest";
import { createGenerator, englishConfig, validateConfig, type LanguageConfig, type Phoneme, type StressRules, type Word } from "../../index.js";
import { stageCount, withStageDraws } from "../../test-support/stage-stream-probe.js";

// Only the writer needs English data unless a test explicitly supplies a fitted stress table.
function cvLanguage(stress: StressRules = { rule: "first" }): LanguageConfig {
  const weights = { startWord: 1, midWord: 1, endWord: 1 };
  const sounds: Phoneme[] = [
    { ...weights, sound: "m", mannerOfArticulation: "nasal", placeOfArticulation: "bilabial", voiced: true, onset: 3, coda: 1 },
    { ...weights, sound: "k", mannerOfArticulation: "stop", placeOfArticulation: "velar", voiced: false, onset: 1, coda: 1 },
    { ...weights, sound: "a", mannerOfArticulation: "lowVowel", placeOfArticulation: "front", voiced: true, nucleus: 1 },
    { ...weights, sound: "u", mannerOfArticulation: "highVowel", placeOfArticulation: "back", voiced: true, nucleus: 1 },
  ];
  const bySound = (position: "onset" | "nucleus" | "coda") =>
    new Map(sounds.filter(p => p[position]).map(p => [p.sound, [p]]));
  return {
    id: "cv", name: "Open syllables",
    phonology: {
      phonemes: sounds,
      phonemeMaps: { onset: bySound("onset"), nucleus: bySound("nucleus"), coda: bySound("coda") },
      invalidClusters: { onset: [], coda: [], boundary: [] },
      sonorityHierarchy: {
        mannerOfArticulation: { nasal: 2, stop: 1 }, placeOfArticulation: {}, voicedBonus: 0, tenseBonus: 0,
      },
      syllableStructure: { maxOnsetLength: 1, maxNucleusLength: 1, maxCodaLength: 0 },
      stress,
    },
    root: {
      engine: "phonotactics",
      generationWeights: {
        onsetLength: { monosyllabic: [[1, 1]], followingNucleus: [[1, 1]], default: [[1, 1]] },
        codaLength: {
          monosyllabic: {}, monosyllabicDefault: [[0, 1]], polysyllabicNonzero: [],
          zeroWeightEndOfWord: 1, zeroWeightMidWord: 1,
        },
        boundaryPolicy: { equalSonorityDrop: 0, risingCodaDrop: 0 },
      },
    },
    targets: { phonemeLengthWeights: [[4, 1]], phonemeToSyllableWeights: { 4: [[2, 1]] } },
    pronunciation: {},
    spelling: { fittedSpellings: englishConfig.spelling.fittedSpellings, fallbackSpellings: { a: "a" } },
  };
}

function rootSounds(word: Word): string {
  return word.lexical!.root.map(({ onset, nucleus, coda }) =>
    [...onset, ...nucleus, ...coda].map(p => p.sound).join("")).join(".");
}

// Only /i/ can carry stress at either end. /u/ is available inside longer roots.
function restrictedVowels(): LanguageConfig {
  const config = cvLanguage({ fitted: englishConfig.phonology.stress.fitted, nucleus: { stressedNucleusBan: ["a"] } });
  const u = config.phonology.phonemes[3];
  const i = { ...u, sound: "i" };
  config.phonology.phonemes.push(i);
  config.phonology.phonemeMaps.nucleus.set("i", [i]);
  config.spelling.fallbackSpellings = { a: "a", i: "i" };
  u.startWord = 0;
  u.endWord = 0;
  return config;
}

describe("root stress without a stress table", () => {
  it.each(["first", "penultimate", "fitted"] as const)("can rebuild a root when a suffix moves %s stress onto an impossible rime", mode => {
    const nucleus = { stressedNucleusBan: ["a"] };
    const config = cvLanguage(mode === "fitted" ? { fitted: englishConfig.phonology.stress.fitted, nucleus } : { rule: mode, nucleus });
    config.phonology.codaConstraints = { wholeOnsetRimes: [{ onsets: [["m"]], nuclei: ["a"] }] };
    config.morphology = {
      enabled: true, prefixes: [], templateWeights: { bare: 0, suffixed: 1, prefixed: 0, both: 0 },
      suffixes: [{
        type: "suffix", written: "ku", phonemes: ["k", "u"], syllableCount: 1, frequency: 1,
        syllables: [{ onset: ["k"], nucleus: ["u"], coda: [] }], stressEffect: "attract-preceding",
      }],
    };
    const generator = createGenerator(config);
    const seed = mode === "fitted" ? 9 : 0;
    expect(rootSounds(generator.generateWord({ seed, morphology: false }))).toBe("ku.ma");
    const word = generator.generateWord({ seed, trace: true });
    expect(word.trace?.morphology?.stressRedraws).toEqual([1]);
    expect(word.lexical!.syllables.map(s => s.stress)).toEqual([mode === "fitted" ? undefined : "ˌ", "ˈ", undefined]);
    expect(rootSounds(word)).toBe("ku.ku");
    expect(generator.generateWord({ seed }).lexical).toEqual(word.lexical);
    const words = generator.generateWords(200, { seed: 0 });
    expect(words.every(w => rootSounds(w).endsWith(".ku") && w.lexical!.syllables[1].stress === "ˈ")).toBe(true);
    config.phonology.phonemes[1].midWord = 0;
    expect(() => createGenerator(config).generateWord({ seed })).toThrow(/no legal 2-syllable root/);
  });

  it("reads both stress bans from nested getters and proxies before copying the settings", () => {
    class Bans {
      get stressedNucleusBan() { return ["a"]; }
      get secondaryStressBan() { return ["a"]; }
    }
    const plain = { stressedNucleusBan: ["a"], secondaryStressBan: ["a"] };
    const make = (nucleus: typeof plain) => {
      const config = cvLanguage({ rule: "last", nucleus });
      config.phonology.phonemes[2].nucleus = 100;
      config.morphology = {
        enabled: true, suffixes: [], templateWeights: { bare: 0, suffixed: 0, prefixed: 1, both: 0 },
        prefixes: [{
          type: "prefix", written: "ma", phonemes: ["m", "a"], syllableCount: 1, frequency: 1,
          syllables: [{ onset: ["m"], nucleus: ["a"], coda: [], stress: "secondary" }], stressEffect: "none",
        }],
      };
      return createGenerator(config).generateWord({ seed: 0, trace: true });
    };
    const expected = make(plain);
    expect(expected.lexical!.syllables[0].stress).toBeUndefined();
    expect(expected.lexical!.root[1].nucleus[0].sound).toBe("u");
    expect(make(new Bans())).toEqual(expected);
    expect(make(new Proxy({} as typeof plain, { get: (_, key) => Reflect.get(plain, key) }))).toEqual(expected);
  });

  it.each([
    ["first", ["P", "PU", "PUU", "PUUU"]],
    ["last", ["P", "UP", "UUP", "UUUP"]],
    ["penultimate", ["P", "PU", "UPU", "UUPU"]],
    ["none", ["U", "UU", "UUU", "UUUU"]],
  ] as const)("uses %s stress with either root engine and makes no stress draw", (rule, patterns) => {
    const custom = cvLanguage({ rule });
    const fittedRoots = { ...englishConfig, phonology: { ...englishConfig.phonology, stress: { rule } } };
    for (const config of [custom, fittedRoots]) {
      const generator = createGenerator(config);
      for (const [index, expected] of patterns.entries()) {
        const options = { seed: 42, syllableCount: index + 1, morphology: false, trace: true };
        const { value: word, draws } = withStageDraws(() => generator.generateWord(options));
        expect(word.lexical!.root.map(s => s.stress === "ˈ" ? "P" : s.stress === "ˌ" ? "S" : "U").join("")).toBe(expected);
        expect(word.trace?.stressRule).toBe(rule);
        expect(word.trace?.fittedStress).toBeUndefined();
        expect(stageCount(draws, "assign_stress")).toBe(0);
        expect(generator.generateWord(options)).toEqual(word);
      }
    }
  });

  it("chooses a legal onset for the required position and never shifts stress to escape a ban", () => {
    const config = cvLanguage({ rule: "last", nucleus: { stressedNucleusBan: ["a"] } });
    config.phonology.codaConstraints = { wholeOnsetRimes: [{ onsets: [["m"]], nuclei: ["a"] }] };
    const generator = createGenerator(config);
    config.phonology.phonemes[1].midWord = 0;
    config.phonology.stress = { rule: "first" };
    const words = generator.generateWords(50, { seed: 0, trace: true });
    expect(words.map(rootSounds)).toContain("ma.ku");
    expect(words.every(w => rootSounds(w).endsWith(".ku") && w.trace!.repairs.length === 0)).toBe(true);
    config.phonology.stress = { rule: "last", nucleus: { stressedNucleusBan: ["a"] } };
    expect(() => createGenerator(config).generateWord({ seed: 0 })).toThrow(/no legal 2-syllable root/);
  });

  it("requires no stressable vowel for none, even with stress-bearing affixes", () => {
    const config = cvLanguage({ rule: "none", nucleus: { stressedNucleusBan: ["a", "u"] } });
    config.morphology = {
      enabled: true, templateWeights: { bare: 0, suffixed: 0, prefixed: 0, both: 1 },
      prefixes: [{
        type: "prefix", written: "ma", phonemes: ["m", "a"], syllableCount: 1, frequency: 1,
        syllables: [{ onset: ["m"], nucleus: ["a"], coda: [], stress: "secondary" }], stressEffect: "none",
      }],
      suffixes: [{
        type: "suffix", written: "ku", phonemes: ["k", "u"], syllableCount: 1, frequency: 1,
        syllables: [{ onset: ["k"], nucleus: ["u"], coda: [] }], stressEffect: "attract-preceding",
      }],
    };
    const word = createGenerator(config).generateWord({ seed: 0, syllableCount: 1, morphology: true, trace: true });
    expect(word.lexical!.syllables.map(s => s.stress)).toEqual([undefined, undefined, undefined]);
    expect(word.pronunciation).not.toMatch(/[ˈˌ]/);
    expect(word.trace?.repairs).toEqual([]);
  });
});

describe("phonotactics root engine", () => {
  it("builds only CV roots from a custom inventory without fitted roots, with reproducible position weights", () => {
    const config = cvLanguage();
    validateConfig(config);
    const generator = createGenerator(config);
    const options = { seed: 594, morphology: false, trace: true };
    const word = generator.generateWord(options);
    expect(word.trace?.engine).toBe("phonotactics");
    expect(word.trace?.stages.map(s => s.name)).toContain("engineDraws");
    expect(word).toEqual(createGenerator(config).generateWord(options));
    const words = generator.generateWords(2000, { seed: 594 }).map(rootSounds);
    expect(words.every(root => /^[mk][au]\.[mk][au]$/.test(root))).toBe(true);
    const share = words.filter(root => root.startsWith("m")).length / words.length;
    expect(share).toBeGreaterThan(0.71);
    expect(share).toBeLessThan(0.79);
  });

  it("does not consult a root dictionary even when switching a fitted config by spread", () => {
    const root = {
      ...englishConfig.root,
      engine: "phonotactics",
      get fittedRoots(): never { throw new Error("unexpected root dictionary read"); },
    };
    const generator = createGenerator({ ...englishConfig, root });
    const options = { seed: 42, trace: true, morphology: false };
    const settings = { ...englishConfig.root, engine: "phonotactics" as const, fittedRoots: undefined };
    const other = createGenerator({ ...englishConfig, root: settings });
    expect(generator.generateWords(20, options)).toEqual(other.generateWords(20, options));
  });

  it("rejects invalid weights and an inventory with no usable vowel", () => {
    const config = cvLanguage();
    config.phonology.phonemes[0].onset = Number.NaN;
    expect(() => validateConfig(config)).toThrow(/onset must be a finite number/);
    config.phonology.phonemes[0].onset = 1;
    config.phonology.phonemeMaps.nucleus.clear();
    expect(() => createGenerator(config)).toThrow(/positive nucleus weight/);
  });

  it("keeps zero-weight sounds and lengths out even when the requested length cannot fit CV syllables", () => {
    const config = cvLanguage();
    const [m, k, a] = config.phonology.phonemes;
    m.startWord = 0;
    k.midWord = 0;
    a.nucleusWordPosition = { initial: 0, medial: 1, final: 0 };
    config.phonology.checkedVowels = ["a"];
    config.root.generationWeights.onsetLength.followingNucleus = [[0, 0], [1, 1]];
    const generator = createGenerator(config);
    m.startWord = 1;
    k.midWord = 1;
    const words = generator.generateWords(24, { seed: 91, syllableCount: 3 });
    expect(words.every(w => /^k[au]\.m[au]\.mu$/.test(rootSounds(w)))).toBe(true);
  });

  it("reconsiders an earlier vowel if it blocks every possible next onset", () => {
    const config = cvLanguage();
    config.phonology.phonemes[2].nucleus = 1_000_000;
    const options = { seed: 86, trace: true };
    expect(rootSounds(createGenerator(config).generateWord(options))).toMatch(/a\./);
    config.phonology.codaConstraints = {
      bannedNucleusCodaCombinations: [{ nucleus: ["a"], coda: ["m", "k"], followingOnset: true }],
    };
    config.root.rootRepairs = [];
    const word = createGenerator(config).generateWord(options);
    expect(rootSounds(word)).toMatch(/u\./);
    expect(word.trace?.repairs).toEqual([]);
  });

  it("selects legal codas and joins before repairs, including onset and nucleus restrictions", () => {
    const config = cvLanguage();
    config.root.rootRepairs = [];
    config.targets = { phonemeLengthWeights: [[6, 1]], phonemeToSyllableWeights: { 6: [[2, 1]] } };
    config.phonology.syllableStructure.maxCodaLength = 1;
    Object.assign(config.root.generationWeights.codaLength, {
      polysyllabicNonzero: [[1, 1]], zeroWeightMidWord: 0, zeroWeightEndOfWord: 0,
    });
    config.phonology.clusterConstraint = { banned: [["m", "k"]], repair: "drop-coda" };
    config.phonology.bannedWordFinalCodas = [["k"]];
    config.phonology.codaConstraints = {
      bannedNucleusCodaCombinations: [{ nucleus: ["a"], coda: ["m"] }],
      bannedOnsetRimeCombinations: [{ onsetFinal: ["k"], nucleus: ["u"] }],
    };
    const words = createGenerator(config).generateWords(50, { seed: 7 });
    expect(words.every(word => /^[mk][au]k\.mum$/.test(rootSounds(word)))).toBe(true);
    config.phonology.invalidClusters.boundary = ["km"];
    expect(() => createGenerator(config).generateWord({ seed: 7 })).toThrow(/no legal 2-syllable root/);
  });

  it("avoids an onset that only permits an unstressable vowel in a monosyllable", () => {
    const config = cvLanguage({ rule: "first", nucleus: { stressedNucleusBan: ["a"] } });
    config.phonology.codaConstraints = { wholeOnsetRimes: [{ onsets: [["m"]], nuclei: ["a"] }] };
    const batch = createGenerator(config).generateWords(20, { seed: 1, syllableCount: 1 });
    expect(batch.map(rootSounds)).toEqual(Array(20).fill("ku"));
  });

  it("finds a stressable syllable even when one onset only permits an unstressable vowel", () => {
    const config = cvLanguage({ fitted: englishConfig.phonology.stress.fitted, nucleus: { stressedNucleusBan: ["a"] } });
    config.phonology.codaConstraints = { wholeOnsetRimes: [{ onsets: [["m"]], nuclei: ["a"] }] };
    const generator = createGenerator(config);
    const words = Array.from({ length: 100 }, (_, seed) => generator.generateWord({ seed, trace: true }));
    for (const word of words) {
      const primary = word.lexical!.root.filter(s => s.stress === "ˈ");
      expect(primary.map(s => s.nucleus[0].sound)).toEqual(["u"]);
      expect(word.trace?.repairs).toEqual([]);
    }
    expect(words.map(rootSounds)).toEqual(expect.arrayContaining(["ma.ku", "ku.ma"]));
  });

  it("backtracks to a position the stress table permits and rejects a genuinely impossible root", () => {
    const { fitted } = englishConfig.phonology.stress;
    const config = cvLanguage({
      fitted: { ...fitted, patterns: { ...fitted.patterns, 2: { PU: 1 } } }, nucleus: { stressedNucleusBan: ["a"] },
    });
    config.phonology.codaConstraints = { wholeOnsetRimes: [{ onsets: [["m"]], nuclei: ["a"] }] };
    const word = createGenerator(config).generateWord({ seed: 0, trace: true });
    expect(rootSounds(word)).toMatch(/^ku\./);
    expect(word.trace?.fittedStress).toEqual({ pattern: "PU", probability: 1 });
    config.phonology.phonemes[1].startWord = 0;
    expect(() => createGenerator(config).generateWord({ seed: 0 })).toThrow(/no legal 2-syllable root/);
  });

  it("keeps zero-weight vowels out when assigning primary stress", () => {
    const generator = createGenerator(restrictedVowels());
    for (let seed = 0; seed < 100; seed++) {
      const word = generator.generateWord({ seed, trace: true });
      expect(rootSounds(word)).not.toContain("u");
      expect(word.lexical!.root.find(s => s.stress === "ˈ")?.nucleus[0].sound).toBe("i");
    }
  });

  it("revisits an identical middle syllable after finding a stressable first vowel", () => {
    const { fitted } = englishConfig.phonology.stress;
    const config = cvLanguage({
      fitted: { ...fitted, patterns: { ...fitted.patterns, 3: { PUU: 1, UUP: 1 } } }, nucleus: { stressedNucleusBan: ["a"] },
    });
    const [, , a, u] = config.phonology.phonemes;
    a.nucleus = 1_000_000;
    u.midWord = 0;
    u.endWord = 0;
    const word = createGenerator(config).generateWord({ seed: 0, syllableCount: 3, trace: true });
    expect(word.lexical!.root.map(s => s.nucleus[0].sound)).toEqual(["u", "a", "a"]);
    expect(word.trace?.fittedStress).toEqual({ pattern: "PUU", probability: 1 });
  });

  it.each(["fitted", "first"] as const)("keeps root position restrictions when a suffix moves %s stress", (mode) => {
    const config = restrictedVowels();
    if (mode === "first") config.phonology.stress = { rule: "first", nucleus: { stressedNucleusBan: ["a"] } };
    config.morphology = {
      enabled: true, prefixes: [], templateWeights: { bare: 0, suffixed: 1, prefixed: 0, both: 0 },
      suffixes: [{
        type: "suffix", written: "ma", phonemes: ["m", "a"], syllableCount: 1, frequency: 1,
        syllables: [{ onset: ["m"], nucleus: ["a"], coda: [] }], stressEffect: "attract-preceding",
      }],
    };
    const words = createGenerator(config).generateWords(30, { seed: 1, trace: true, morphology: true });
    const repairs = words.flatMap(w => w.trace!.repairs.filter(r => r.rule === "repairFinalStressedNuclei"));
    expect(repairs.length).toBeGreaterThan(0);
    expect(repairs.every(r => r.after === "i")).toBe(true);
    expect(words.every(w => !rootSounds(w).includes("u"))).toBe(true);
  });

  it("uses listed clusters and backtracks when only one whole onset and rime can finish", () => {
    const config = cvLanguage();
    config.targets = { phonemeLengthWeights: [[4, 1]], phonemeToSyllableWeights: { 4: [[1, 1]] } };
    config.phonology.clusterLimits = { maxOnset: 2, maxCoda: 1, attestedOnsets: [["k", "m"]] };
    config.root.generationWeights.onsetLength.monosyllabic = [[2, 1]];
    config.root.generationWeights.codaLength.monosyllabicDefault = [[1, 1]];
    config.phonology.codaConstraints = {
      wholeOnsetRimes: [{ onsets: [["k", "m"]], nuclei: ["u"], bannedCoda: ["m"] }],
    };
    expect(rootSounds(createGenerator(config).generateWord({ seed: 23 }))).toBe("kmuk");
    config.phonology.codaConstraints.allowedFinal = ["m"];
    expect(() => createGenerator(config).generateWord({ seed: 23 })).toThrow(/no legal 1-syllable root/);
  });

  it("uses default onset weights at the start and followingNucleus only after an open syllable", () => {
    const config = cvLanguage();
    config.targets = { phonemeLengthWeights: [[3, 1]], phonemeToSyllableWeights: { 3: [[2, 1]] } };
    config.root.generationWeights.onsetLength.followingNucleus = [[0, 1]];
    for (const vowel of config.phonology.phonemeMaps.nucleus.values()) {
      vowel[0].nucleusWordPosition = { initial: 0, medial: 1, final: 1 };
    }
    const word = createGenerator(config).generateWord({ seed: 0, trace: true });
    expect(rootSounds(word)).toMatch(/^[mk][au]\.[au]$/);
    expect(word.trace?.syllablePlans?.map(s => s.onsetLength)).toEqual([1, 0]);
  });

  it("inserts only configured bridges that leave both vowels legal", () => {
    const config = cvLanguage();
    config.targets = { phonemeLengthWeights: [[2, 1]], phonemeToSyllableWeights: { 2: [[2, 1]] } };
    config.root.generationWeights.onsetLength.default = [[0, 1]];
    config.root.generationWeights.onsetLength.followingNucleus = [[0, 1]];
    const options = { seed: 23, trace: true };
    expect(rootSounds(createGenerator(config).generateWord(options))).toMatch(/^[au]\.[au]$/);
    config.root.hiatusPolicy = { planGuardProbability: 0, postVowelGlideMultiplier: 1, fallbackBridgeOnsets: [["k", 1], ["m", 1]] };
    config.phonology.codaConstraints = { bannedOnsetRimeCombinations: [{ onsetFinal: ["k"], nucleus: ["a", "u"] }] };
    const bridged = createGenerator(config).generateWord(options);
    expect(rootSounds(bridged)).toMatch(/^[au]\.m[au]$/);
    expect(bridged.trace?.structural).toContainEqual(expect.objectContaining({ event: "vowelHiatusFallback", inserted: "m" }));
  });
});
