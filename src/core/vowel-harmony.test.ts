import { describe, expect, it } from "vitest";
import { createGenerator, englishConfig, validateConfig, type LanguageConfig, type MorphologyConfig, type Phoneme, type Word } from "../index.js";
import { cvLanguage } from "../test-support/cv-language.js";

type Affix = MorphologyConfig["suffixes"][number];

const back = ["a", "u"];
const front = ["æ", "y"];
const groups = [back, front];

/** /m k/ with /a u/ against /æ y/. The vowel /i/ goes with either pair. */
function harmonic(): LanguageConfig {
  const config = cvLanguage();
  const [, , a, u] = config.phonology.phonemes;
  const added: Phoneme[] = [
    { ...a, sound: "æ" }, { ...u, sound: "y", placeOfArticulation: "front" }, { ...u, sound: "i", placeOfArticulation: "front" },
  ];
  config.phonology.phonemes.push(...added);
  for (const vowel of added) config.phonology.phonemeMaps.nucleus.set(vowel.sound, [vowel]);
  config.phonology.vowelHarmony = { groups };
  config.targets = {
    phonemeLengthWeights: [[4, 1], [8, 1]], phonemeToSyllableWeights: { 4: [[2, 1]], 8: [[4, 1]] },
  };
  config.spelling = { writer: "direct", mapping: { m: "m", k: "k", a: "a", u: "u", æ: "ä", y: "y", i: "i" } };
  return config;
}

function suffix(vowel: string, extra: Partial<Affix> = {}): Affix {
  return {
    type: "suffix", written: `k${vowel}`, phonemes: ["k", vowel], syllableCount: 1, frequency: 1,
    syllables: [{ onset: ["k"], nucleus: [vowel], coda: [] }], stressEffect: "none", ...extra,
  };
}

function withSuffixes(config: LanguageConfig, ...suffixes: Affix[]): LanguageConfig {
  config.morphology = {
    enabled: true, prefixes: [], suffixes, templateWeights: { bare: 0, suffixed: 1, prefixed: 0, both: 0 },
  };
  return config;
}

const vowels = (syllables: Word["syllables"]) => syllables.map(s => s.nucleus[0].sound);
const groupsIn = (sounds: string[]) => groups.filter(group => sounds.some(sound => group.includes(sound))).length;
const words = (config: LanguageConfig, count = 1000) => createGenerator(config).generateWords(count, { seed: 5 });

describe("vowel harmony", () => {
  it("draws each root from one group and the neutral vowels, but mixes the groups without the rule", () => {
    const config = harmonic();
    const roots = words(config).map(word => vowels(word.lexical!.root));
    expect(roots.every(root => groupsIn(root) <= 1)).toBe(true);
    for (const group of groups) {
      expect(roots.some(root => root.includes("i") && root.some(vowel => group.includes(vowel)))).toBe(true);
    }
    delete config.phonology.vowelHarmony;
    expect(words(config).some(word => groupsIn(vowels(word.lexical!.root)) === 2)).toBe(true);
  });

  it("goes back for another group when the first cannot fill a later position", () => {
    const config = harmonic();
    config.phonology.stress = { rule: "last", nucleus: { stressedNucleusBan: [...front, "i"] } };
    const roots = words(config, 200).map(word => vowels(word.lexical!.root));
    expect(roots.every(root => back.includes(root.at(-1)!) && groupsIn(root) === 1)).toBe(true);
  });

  it("matches one or two suffixes to the root, and leaves them as listed after neutral vowels", () => {
    const config = withSuffixes(harmonic(), suffix("æ"), suffix("u", { frequency: 0 }));
    config.morphology!.secondSuffixes = { kæ: { ku: 1 } };
    const endings = new Map<string, Set<string>>();
    for (const word of words(config)) {
      const { root, syllables } = word.lexical!;
      const group = groups.findIndex(sounds => vowels(root).some(vowel => sounds.includes(vowel)));
      const kind = ["neutral", "back", "front"][group + 1];
      if (!endings.has(kind)) endings.set(kind, new Set());
      endings.get(kind)!.add(vowels(syllables.slice(root.length)).join(" "));
      expect(word.written.clean).toBe(syllables.map(s => s.onset[0].sound + s.nucleus[0].sound).join("").replaceAll("æ", "ä"));
    }
    expect(Object.fromEntries(endings)).toEqual({
      back: new Set(["a u"]), front: new Set(["æ y"]), neutral: new Set(["æ y"]),
    });
  });

  it("leaves prefixes alone and does not let them choose a suffix's vowel", () => {
    const config = withSuffixes(harmonic(), suffix("æ"));
    Object.assign(config.morphology!, {
      prefixes: [{ ...suffix("u"), type: "prefix" }], templateWeights: { bare: 0, suffixed: 0, prefixed: 0, both: 1 },
    });
    for (const word of words(config, 300)) {
      const { root, syllables } = word.lexical!;
      expect(vowels(syllables)[0]).toBe("u");
      expect(vowels(syllables).at(-1)).toBe(vowels(root).some(vowel => back.includes(vowel)) ? "a" : "æ");
    }
  });

  it("does not let a prefix choose the second suffix's vowel when the root and first suffix are neutral", () => {
    const config = withSuffixes(harmonic(), suffix("i"), suffix("æ", { frequency: 0 }));
    Object.assign(config.morphology!, {
      prefixes: [{ ...suffix("u"), type: "prefix" }], secondSuffixes: { ki: { kæ: 1 } },
      templateWeights: { bare: 0, suffixed: 0, prefixed: 0, both: 1 },
    });
    const neutral = words(config).filter(word => vowels(word.lexical!.root).every(vowel => vowel === "i"));
    expect(neutral.length).toBeGreaterThan(0);
    expect(new Set(neutral.map(word => vowels(word.lexical!.syllables).at(-1)))).toEqual(new Set(["æ"]));
  });

  it("matches the vowels that a suffix gives the root", () => {
    const boundary = suffix("i", { openFinalNucleusReplacements: [{ sources: ["a", "æ"], replacements: [["u", 1]] }] });
    const alternation = suffix("i", { morphophonemicRules: [{
      name: "raise", target: "nucleus", replaceSound: "u",
      phonologicalCondition: { position: "preceding", sounds: ["a", "æ"] },
    }] });
    for (const affix of [boundary, alternation]) {
      const beforeSuffix = words(withSuffixes(harmonic(), affix)).map(word => vowels(word.lexical!.syllables).slice(0, -1));
      expect(beforeSuffix.every(root => groupsIn(root) <= 1)).toBe(true);
      expect(new Set(beforeSuffix.map(root => root.at(-1)))).toEqual(new Set(["u", "y", "i"]));
    }
  });

  it("keeps the group when a suffix moves stress onto a vowel that cannot bear it", () => {
    const config = withSuffixes(harmonic(), suffix("æ", { stressEffect: "attract-preceding" }));
    config.phonology.stress = { rule: "first", nucleus: { stressedNucleusBan: ["a", "æ"] } };
    const batch = createGenerator(config).generateWords(500, { seed: 5, trace: true });
    expect(batch.some(word => word.trace!.repairs.some(repair => repair.rule === "repairFinalStressedNuclei"))).toBe(true);
    expect(batch.every(word => groupsIn(vowels(word.lexical!.syllables)) <= 1)).toBe(true);
  });

  it("keeps the group when a second suffix stresses the first", () => {
    const config = withSuffixes(harmonic(), suffix("æ", { stressedNucleus: "y" }), suffix("i", { frequency: 0, stressEffect: "attract-preceding" }));
    config.morphology!.secondSuffixes = { kæ: { ki: 1 } };
    const batch = words(config).map(word => vowels(word.lexical!.syllables));
    expect(batch.every(word => groupsIn(word) <= 1)).toBe(true);
    expect(new Set(batch.map(word => word.at(-2)))).toEqual(new Set(["u", "y"]));
  });

  it("remembers which group failed when the same neutral vowel comes before the dead end", () => {
    const config = harmonic();
    config.phonology.stress = { rule: "last", nucleus: { stressedNucleusBan: [...front, "i"] } };
    for (const phone of config.phonology.phonemes) {
      if (phone.sound === "y") phone.nucleus = 1_000_000;
      if ([...back, ...front].includes(phone.sound)) phone.midWord = 0;
    }
    const batch = createGenerator(config).generateWords(50, { seed: 5, syllableCount: 3 });
    for (const word of batch) {
      const [first, middle, last] = vowels(word.lexical!.root);
      expect(middle).toBe("i");
      expect(back).toContain(last);
      expect([...back, "i"]).toContain(first);
    }
  });

  it("matches the form a suffix takes after it moves the stress", () => {
    const config = withSuffixes(harmonic(), suffix("i", { stressEffect: "attract-preceding", allomorphs: [{
      boundarySyllable: { stress: ["primary"] }, phonemes: ["k", "y"], syllableCount: 1,
      syllables: [{ onset: ["k"], nucleus: ["y"], coda: [] }],
    }] }));
    const batch = words(config).map(word => vowels(word.lexical!.syllables));
    expect(new Set(batch.map(word => word.at(-1)))).toEqual(new Set(["u", "y"]));
    expect(batch.every(word => groupsIn(word) <= 1)).toBe(true);
  });

  it("matches a vowel that changes again after a stress repair", () => {
    const config = withSuffixes(harmonic(), suffix("i", { stressEffect: "attract-preceding", morphophonemicRules: [{
      name: "round", target: "nucleus", replaceSound: "u", phonologicalCondition: { position: "preceding", sounds: ["i"] },
    }] }));
    config.phonology.stress = { rule: "first", nucleus: { stressedNucleusBan: ["a", "æ"] } };
    const batch = words(config).map(word => vowels(word.lexical!.syllables));
    expect(new Set(batch.map(word => word.at(-2)))).toEqual(new Set(["u", "y"]));
    expect(batch.every(word => groupsIn(word) <= 1)).toBe(true);
  });

  it("skips an unstressed vowel change that would mix the groups", () => {
    const config = harmonic();
    config.root.unstressedRootNuclei = { initial: [], final: [{ source: "i", target: "u", probability: 100 }] };
    const roots = words(config).map(word => vowels(word.lexical!.root));
    expect(roots.every(root => groupsIn(root) <= 1)).toBe(true);
    expect(roots.some(root => root.at(-1) === "i" && root.some(vowel => front.includes(vowel)))).toBe(true);
    expect(roots.some(root => root.at(-1) === "i" && root.at(-2) === "a")).toBe(false);
  });

  it("records the suffix's sounds as listed and as matched", () => {
    const generator = createGenerator(withSuffixes(harmonic(), suffix("æ")));
    const traces = Array.from({ length: 100 }, (_, seed) => generator.generateWord({ seed, trace: true }));
    for (const { trace, lexical } of traces) {
      const last = lexical!.syllables.at(-1)!.nucleus[0].sound;
      expect(trace!.morphology!.vowelHarmony).toEqual(last === "æ" ? undefined
        : [{ suffix: "kæ", before: ["k", "æ"], after: ["k", "a"] }]);
    }
  });

  it("reads groups from getters and copies them", () => {
    const config = withSuffixes(harmonic(), suffix("æ"));
    const expected = words(config, 100);
    class Harmony { get groups() { return groups; } }
    config.phonology.vowelHarmony = new Harmony();
    const generator = createGenerator(config);
    delete config.phonology.vowelHarmony;
    expect(generator.generateWords(100, { seed: 5 })).toEqual(expected);
  });

  it("rejects groups it cannot apply", () => {
    const reject = (value: unknown, message: RegExp) => {
      const config = harmonic();
      Object.assign(config.phonology, { vowelHarmony: value });
      expect(() => validateConfig(config)).toThrow(message);
    };
    reject({}, /groups must be an array/);
    reject({ groups: [back] }, /at least two groups/);
    reject({ groups: [back, ["y"]] }, /same number of vowels/);
    reject({ groups: [[], []] }, /same number of vowels/);
    reject({ groups: [["a"], ["a"]] }, /repeats "a"/);
    reject({ groups: [["a"], ["ø"]] }, /unknown phoneme "ø"/);
    reject({ groups: [["a"], ["k"]] }, /unknown phoneme "k"/);
    reject({ groups, neutral: ["i"] }, /unsupported field "neutral"/);
    reject([], /vowelHarmony must be an object/);
  });

  it("rejects engines and writers that would ignore the rule", () => {
    const fitted = { ...englishConfig, phonology: { ...englishConfig.phonology, vowelHarmony: { groups: [["æ"], ["ɛ"]] } } };
    expect(() => validateConfig(fitted)).toThrow(/vowelHarmony requires the phonotactics engine/);
    const root = { ...englishConfig.root, engine: "phonotactics" as const };
    expect(() => createGenerator({ ...fitted, root })).toThrow(/vowelHarmony .* direct writer/);
  });
});
