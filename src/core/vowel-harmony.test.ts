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

/** /e/ is neutral like /i/, so a root can be neutral even where /i/ cannot be stressed. */
function open(): LanguageConfig {
  const config = harmonic();
  const e: Phoneme = { ...config.phonology.phonemes.at(-1)!, sound: "e" };
  config.phonology.phonemes.push(e);
  config.phonology.phonemeMaps.nucleus.set("e", [e]);
  config.spelling = { writer: "direct", mapping: { ...config.spelling!.mapping, e: "e" } };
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

  it("matches a vowel that replaces the root's last or first consonant", () => {
    const config = withSuffixes(harmonic(), suffix("i"));
    delete config.spelling;
    config.phonology.phonemes[0].coda = 1;
    config.phonology.syllableStructure.maxCodaLength = 1;
    Object.assign(config.root.generationWeights.codaLength, { zeroWeightEndOfWord: 0, polysyllabicNonzero: [[1, 1]] });
    config.targets = { phonemeLengthWeights: [[5, 1]], phonemeToSyllableWeights: { 5: [[2, 1]] } };
    const rule = (position: "preceding" | "following") => ({
      morphophonemicRules: [{ name: "vocalize", replaceSound: "u", phonologicalCondition: { position, sounds: ["m"] } }],
    });
    const sounds = (word: Word) => word.lexical!.syllables.map(s => [...s.onset, ...s.nucleus, ...s.coda].map(({ sound }) => sound));

    config.morphology!.suffixes = [suffix("i", rule("preceding"))];
    const last = words(config).map(sounds);
    expect(new Set(last.map(word => word.at(-2)!.at(-1)))).toEqual(new Set(["u", "y", "k"]));
    expect(last.every(word => groupsIn(word.flat()) <= 1)).toBe(true);

    Object.assign(config.morphology!, {
      prefixes: [{ ...suffix("i", rule("following")), type: "prefix" }], suffixes: [suffix("æ")],
      templateWeights: { bare: 0, suffixed: 0, prefixed: 0, both: 1 },
    });
    const first = words(config).map(sounds);
    expect(new Set(first.map(word => word[1][0]))).toEqual(new Set(["u", "y", "k"]));
    expect(first.every(word => groupsIn(word.flat()) <= 1)).toBe(true);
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

  it.each([false, true])("does not stress a banned counterpart of a suffix rule's vowel (checking clusters %s)", (preserveClusterLegality) => {
    const config = withSuffixes(open(), suffix("i", { stressEffect: "attract-preceding", morphophonemicRules: [{
      name: "round", target: "nucleus", replaceSound: "u", phonologicalCondition: { position: "preceding", sounds: ["a", "æ", "e"] },
    }] }));
    config.morphology!.morphophonemicPolicy = { preserveClusterLegality };
    config.phonology.stress = { rule: "first", nucleus: { stressedNucleusBan: ["y"] } };
    const stressed = words(config, 2000).map(word => vowels(word.lexical!.syllables.filter(({ stress }) => stress === "ˈ"))[0]);
    // /u/ still replaces /a/, but after a front root the repaired vowel stays.
    expect(new Set(stressed)).toEqual(new Set(["u", "æ", "i", "e"]));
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

  describe("when something changes a vowel after a neutral root", () => {
    const toBack = (sounds: string[], position: "preceding" | "following"): Partial<Affix> => ({ morphophonemicRules: [{
      name: "back", target: "nucleus", replaceSound: "u", phonologicalCondition: { position, sounds },
    }] });
    const banned = (config: LanguageConfig, ...sounds: string[]) => {
      config.phonology.stress = { rule: "first", nucleus: { stressedNucleusBan: sounds } };
      return config;
    };
    const withSecond = (config: LanguageConfig, first: Affix, second: Affix) => {
      withSuffixes(config, first, { ...second, frequency: 0 }).morphology!.secondSuffixes = { [first.written]: { [second.written]: 1 } };
      return config;
    };
    const withPrefix = (config: LanguageConfig, extra: Partial<Affix>) => {
      Object.assign(config.morphology!, {
        prefixes: [{ ...suffix("i"), type: "prefix", ...extra }], templateWeights: { bare: 0, suffixed: 0, prefixed: 0, both: 1 },
      });
      return config;
    };
    const attract = { stressEffect: "attract-preceding" } as const;

    it.each<[string, () => LanguageConfig]>([
      ["a suffix rule", () => withSuffixes(open(), suffix("a", toBack(["i"], "preceding")))],
      ["a suffix rule and a second suffix", () => withSecond(open(), suffix("a", toBack(["i"], "preceding")), suffix("y"))],
      ["a neutral suffix's rule and a second suffix", () => withSecond(open(), suffix("i", toBack(["i"], "preceding")), suffix("æ"))],
      ["a neutral suffix's rule for the last sound and a second suffix", () => withSecond(open(),
        suffix("i", { morphophonemicRules: [{ name: "back", replaceSound: "u", phonologicalCondition: { position: "preceding", sounds: ["i"] } }] }), suffix("æ"))],
      ["a neutral suffix's boundary vowel and a second suffix", () => withSecond(open(),
        suffix("i", { openFinalNucleusReplacements: [{ sources: ["i"], replacements: [["u", 1]] }] }), suffix("æ"))],
      ["a boundary vowel", () => withSuffixes(open(),
        suffix("a", { openFinalNucleusReplacements: [{ sources: ["i"], replacements: [["u", 1]] }] }))],
      ["a stress repair and then a suffix rule", () => banned(withSuffixes(open(),
        suffix("a", { ...attract, ...toBack(front, "preceding") })), "i")],
      ["a stress repair, a suffix rule and a second suffix", () => banned(withSecond(open(),
        suffix("i", { ...attract, ...toBack(front, "preceding") }), suffix("æ")), "i")],
      ["a stress repair of the first suffix", () => banned(withSecond(open(),
        suffix("y", { stressEffect: "primary", stressedNucleus: "y" }), suffix("u", attract)), "y")],
      ["the first suffix's stressed vowel", () => withSecond(open(), suffix("i", { stressedNucleus: "u" }), suffix("æ", attract))],
      ["a prefix rule and a second suffix", () => withPrefix(withSecond(open(), suffix("æ"), suffix("u")), toBack(["i"], "following"))],
      ["a prefix rule, a neutral suffix and a second suffix", () => withPrefix(withSecond(open(), suffix("i"), suffix("æ")), toBack(["i"], "following"))],
      ["a stress repair before a neutral suffix and a second suffix", () => banned(withSecond(open(), suffix("i", attract), suffix("æ")), "i")],
      ["a stress repair of a neutral suffix before a second suffix", () => banned(withSecond(open(), suffix("i"), suffix("æ", attract)), "i")],
      ["a prefix rule and a stress repair", () => withPrefix(banned(withSuffixes(open(), suffix("æ", attract)), "i"), toBack(["i"], "following"))],
    ])("keeps one group with %s", (_, build) => {
      const config = build();
      const bare = createGenerator(config).generateWords(2000, { seed: 5, morphology: false });
      expect(bare.some(word => groupsIn(vowels(word.lexical!.root)) === 0)).toBe(true);
      const batch = words(config, 2000).map(word => word.lexical!);
      const mixed = batch.filter(({ root, syllables, rootSyllableStart }) =>
        groupsIn([...vowels(root), ...vowels(syllables.slice(rootSyllableStart))]) > 1);
      expect(mixed.map(({ syllables }) => vowels(syllables).join(" "))).toEqual([]);
    });

    it("gives the word the suffix's group even if the suffix form it attaches is neutral", () => {
      const neutralForm = { phonemes: ["k", "i"], syllableCount: 1, syllables: [{ onset: ["k"], nucleus: ["i"], coda: [] }] };
      const first = suffix("æ", { allomorphs: [{ ...neutralForm, boundarySyllable: { stress: ["unstressed"] } }] });
      const config = withSecond(open(), first, suffix("u"));
      const neutral = words(config, 2000).filter(word => groupsIn(vowels(word.lexical!.root)) === 0);
      expect(new Set(neutral.map(word => vowels(word.lexical!.syllables).slice(-2).join(" ")))).toEqual(new Set(["i y"]));
    });

    it.each(["nucleus", "edge", undefined] as const)("counts a suffix rule's vowel even where the rule does not apply (target %s)", (target) => {
      const rule = { name: "back", target, replaceSound: "u", phonologicalCondition: { position: "preceding" as const, sounds: ["a"] } };
      const config = withSecond(open(), suffix("i", { morphophonemicRules: [rule] }), suffix("æ"));
      const neutral = words(config, 2000).filter(word => groupsIn(vowels(word.lexical!.root)) === 0);
      expect(new Set(neutral.map(word => vowels(word.lexical!.syllables).slice(-2).join(" ")))).toEqual(new Set(["i a"]));
    });

    it("makes the second suffix follow the first one's listed vowel, even after a repair makes it neutral", () => {
      const config = banned(withSecond(open(), suffix("y", { stressEffect: "primary" }), suffix("u")), "y");
      const neutral = words(config, 3000).filter(word => groupsIn(vowels(word.lexical!.root)) === 0);
      expect(new Set(neutral.map(word => vowels(word.lexical!.syllables).slice(-2).join(" ")))).toEqual(new Set(["i y", "e y", "æ y"]));
    });
  });

  it("draws another root when the suffix's matching vowel cannot carry its stress", () => {
    // After a front root the suffix could only be /æ/, /y/ or /i/, and none of them can end a stressed word.
    const config = withSuffixes(harmonic(), suffix("i", { stressEffect: "primary" }));
    config.phonology.stress = { rule: "first", nucleus: { stressedNucleusBan: ["i", "æ"] } };
    config.phonology.checkedVowels = ["y"];
    const batch = createGenerator(config).generateWords(300, { seed: 5, trace: true });
    expect(batch.every(word => back.includes(vowels(word.lexical!.syllables).at(-1)!))).toBe(true);
    expect(batch.every(word => groupsIn(vowels(word.lexical!.syllables)) === 1)).toBe(true);
    expect(batch.some(word => word.trace!.morphology!.harmonyRedraws! > 0)).toBe(true);

    // It keeps looking when only about one root in 200 works.
    for (const phone of config.phonology.phonemes) if (phone.sound === "y") phone.nucleus = 400;
    const seed = 108;
    expect(back).toContain(vowels(createGenerator(config).generateWord({ seed }).lexical!.syllables).at(-1));
  });

  it("rejects a neutral root too when the suffix's own listed vowel is the problem", () => {
    const config = withSuffixes(open(), suffix("æ", { stressEffect: "primary" }));
    config.phonology.stress = { rule: "first", nucleus: { stressedNucleusBan: ["i", "æ"] } };
    config.phonology.checkedVowels = ["y"];
    // A root can start with /e/, but the suffix cannot end the word with it.
    for (const phone of config.phonology.phonemes) if (phone.sound === "e") phone.nucleusWordPosition = { initial: 1, medial: 1, final: 0 };
    const batch = createGenerator(config).generateWords(300, { seed: 5, trace: true });
    expect(new Set(batch.map(word => vowels(word.lexical!.syllables).at(-1)))).toEqual(new Set(["a"]));
  });

  it("draws from the other group when a boundary vowel defeats a stress redraw", () => {
    const config = withSuffixes(harmonic(), suffix("a", {
      stressEffect: "attract-preceding", openFinalNucleusReplacements: [{ sources: ["a"], replacements: [["u", 1]] }],
    }));
    config.phonology.stress = { rule: "first", nucleus: { stressedNucleusBan: ["u", "i"] } };
    for (const phone of config.phonology.phonemes) {
      if (phone.sound === "a") phone.nucleusWordPosition = { initial: 1, medial: 0, final: 1 };
    }
    Object.assign(config.root.generationWeights.onsetLength, { default: [[0, 1]] });
    config.targets = { phonemeLengthWeights: [[3, 1]], phonemeToSyllableWeights: { 3: [[2, 1]] } };
    const batch = words(config, 200).map(word => vowels(word.lexical!.syllables));
    expect(batch.every(word => word.every(vowel => !back.includes(vowel)))).toBe(true);
  });

  it("draws another root of the same group when only some of them fit the suffix", () => {
    // The suffix can end a stressed word only as /ku/ or /ky/, the form it takes after /a/ or /æ/.
    const config = withSuffixes(harmonic(), suffix("i", {
      stressEffect: "primary",
      allomorphs: [{ phonemes: ["k", "u"], syllableCount: 1, syllables: [{ onset: ["k"], nucleus: ["u"], coda: [] }],
        boundarySyllable: { nucleus: { sounds: ["a", "æ"] } } }],
    }));
    config.phonology.stress = { rule: "first", nucleus: { stressedNucleusBan: ["i", "a", "æ"] } };
    for (const phone of config.phonology.phonemes) {
      if (["u", "y"].includes(phone.sound)) phone.nucleusWordPosition = { initial: 1, medial: 1, final: 0 };
    }
    config.targets = { phonemeLengthWeights: [[4, 1]], phonemeToSyllableWeights: { 4: [[2, 1]] } };
    const endings = words(config).map(word => vowels(word.lexical!.syllables).slice(-2).join(" "));
    expect(new Set(endings)).toEqual(new Set(["a u", "æ y"]));
  });

  it("draws another root when an unstressed vowel changes the root's group", () => {
    // Back roots cannot carry the suffix's stress, and a neutral root starting with /i/ becomes a back one.
    const config = withSuffixes(open(), suffix("i", {
      written: "kiki", stressEffect: "primary", phonemes: ["k", "i", "k", "i"], syllableCount: 2,
      syllables: [{ onset: ["k"], nucleus: ["i"], coda: [] }, { onset: ["k"], nucleus: ["i"], coda: [] }],
    }));
    config.phonology.stress = { rule: "last", nucleus: { stressedNucleusBan: [...back, "i"] } };
    for (const phone of config.phonology.phonemes) if (phone.sound === "e") phone.nucleusWordPosition = { initial: 1, medial: 0, final: 1 };
    config.root.unstressedRootNuclei = { initial: [{ source: "i", target: "u", probability: 100 }], final: [] };
    config.targets = { phonemeLengthWeights: [[4, 1]], phonemeToSyllableWeights: { 4: [[2, 1]] } };
    const batch = words(config).map(word => vowels(word.lexical!.syllables));
    expect(batch.every(word => front.includes(word[2]) && groupsIn(word) === 1)).toBe(true);
  });

  it("still reports a suffix that no root can carry", () => {
    const config = withSuffixes(harmonic(), suffix("i", { stressEffect: "primary" }));
    config.phonology.stress = { rule: "first", nucleus: { stressedNucleusBan: ["i"] } };
    config.phonology.checkedVowels = [...back, ...front];
    expect(() => words(config, 20)).toThrow(/None of 10001 roots had a legal vowel for the stress of "-ki"/);
  });

  it("does not change a consonant that shares its symbol with a grouped vowel", () => {
    const config = withSuffixes(harmonic(), suffix("i", { written: "l", phonemes: ["l"], syllableCount: 0, syllables: [] }));
    for (const sound of ["l", "r"]) {
      const liquid: Phoneme = { ...config.phonology.phonemes[0], sound, mannerOfArticulation: "liquid", onset: 1, nucleus: 1, coda: 1 };
      config.phonology.phonemes.push(liquid);
      for (const position of ["onset", "nucleus", "coda"] as const) config.phonology.phonemeMaps[position].set(sound, [liquid]);
    }
    config.phonology.sonorityHierarchy.mannerOfArticulation.liquid = 3;
    config.phonology.vowelHarmony = { groups: [["a", "l"], ["æ", "r"]] };
    delete config.spelling;
    expect(new Set(words(config).map(word => word.lexical!.syllables.at(-1)!.coda.at(-1)?.sound))).toEqual(new Set(["l"]));

    // The same goes for a prefix rule that changes the root's first consonant.
    Object.assign(config.morphology!, {
      prefixes: [{ ...suffix("i"), type: "prefix", morphophonemicRules: [
        { name: "liquid", replaceSound: "l", phonologicalCondition: { position: "following", sounds: ["m"] } },
      ] }],
      templateWeights: { bare: 0, suffixed: 0, prefixed: 1, both: 0 },
    });
    const changed = words(config).map(word => word.lexical!).filter(({ root }) => root[0].onset[0]?.sound === "m");
    expect(new Set(changed.map(({ syllables }) => syllables[1].onset[0].sound))).toEqual(new Set(["l"]));

    // A suffix rule for the root's last consonant does not count among the suffix's vowels.
    const lateral = { name: "liquid", replaceSound: "l", phonologicalCondition: { position: "preceding" as const, sounds: ["m"] } };
    expect(() => createGenerator(withSuffixes(config, suffix("æ", { morphophonemicRules: [lateral] })))).not.toThrow();
    expect(() => createGenerator(withSuffixes(config, suffix("æ", { morphophonemicRules: [{ ...lateral, target: "nucleus" }] }))))
      .toThrow(/lists vowels from two/);
  });

  it("records no suffix change without the rule, even if a suffix lists its sounds inconsistently", () => {
    const config = withSuffixes(harmonic(), suffix("a", { phonemes: ["a"] }));
    delete config.phonology.vowelHarmony;
    expect(createGenerator(config).generateWord({ seed: 1, trace: true }).trace!.morphology).not.toHaveProperty("vowelHarmony");
  });

  it("accepts fitted spelling when no word can take a suffix", () => {
    const root = { ...englishConfig.root, engine: "phonotactics" as const };
    const phonology = { ...englishConfig.phonology, vowelHarmony: { groups: [["æ"], ["ɛ"]] } };
    const { morphology } = englishConfig;
    const { templateWeights } = morphology!;
    const none = { bare: 1, prefixed: 1, suffixed: 0, both: 0 };
    const build = (changes: object) => createGenerator({ ...englishConfig, root, phonology, morphology: { ...morphology!, ...changes } });
    expect(build({ enabled: false }).generateWord({ seed: 1 }).written.clean).not.toBe("");
    expect(build({ templateWeights: none }).generateWord({ seed: 1 }).written.clean).not.toBe("");
    expect(() => build({ templateWeights: { ...none, byRootSyllables: { 2: templateWeights } } })).toThrow(/direct writer/);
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

  it("rejects a suffix that lists vowels from two groups", () => {
    const form = { phonemes: ["k", "u"], syllableCount: 1, syllables: [{ onset: ["k"], nucleus: ["u"], coda: [] }] };
    const mixed: Partial<Affix>[] = [
      { syllables: [{ onset: ["k"], nucleus: ["æ"], coda: [] }, { onset: ["k"], nucleus: ["u"], coda: [] }], syllableCount: 2 },
      { allomorphs: [{ ...form, boundarySyllable: { stress: ["primary"] } }] },
      { morphophonemicRules: [{ name: "back", target: "nucleus", replaceSound: "u", phonologicalCondition: { position: "preceding", sounds: ["i"] } }] },
      { morphophonemicRules: [{ name: "back", target: "edge", replaceSound: "u" }] },
      { morphophonemicRules: [{ name: "back", replaceSound: "u" }] },
      { openFinalNucleusReplacements: [{ sources: ["i"], replacements: [["u", 1]] }] },
      { stressedNucleus: "u" },
    ];
    for (const extra of mixed) {
      const config = withSuffixes(harmonic(), suffix("æ", extra));
      expect(() => createGenerator(config)).toThrow(/Suffix "-kæ" lists vowels from two .* groups/);
      config.morphology!.templateWeights = { bare: 1, suffixed: 0, prefixed: 0, both: 0 };
      expect(() => createGenerator(config)).not.toThrow();
    }
  });

  it("tries other edge lengths when harmony leaves no root with the first ones", () => {
    // Only front vowels can start a word and only back ones can end a root, so every root needs an onset.
    const config = withSuffixes(open(), suffix("a"));
    delete config.spelling;
    config.phonology.syllableStructure.maxOnsetLength = 2;
    config.root.generationWeights.codaLength.rootFinal = { counts: {}, lengths: { 2: { 4: [[0, 1]] } } };
    config.root.generationWeights.onsetLength.rootInitial = { 2: { 4: { 0: [[0, 1], [1, 1]] } } };
    config.root.generationWeights.onsetLength.followingNucleus = [[1, 1], [2, 1]];
    config.targets = { phonemeLengthWeights: [[4, 1]], phonemeToSyllableWeights: { 4: [[2, 1]] } };
    for (const phone of config.phonology.phonemes) {
      const edge = { initial: Number(front.includes(phone.sound)), medial: 1, final: Number(back.includes(phone.sound)) };
      if (config.phonology.phonemeMaps.nucleus.has(phone.sound)) phone.nucleusWordPosition = edge;
    }
    // It keeps looking when the one length that works is rare.
    const rare = structuredClone(config);
    rare.root.generationWeights.onsetLength.rootInitial = { 2: { 4: { 0: [[0, 499], [1, 1]] } } };
    expect(() => createGenerator(rare).generateWords(1000, { seed: 5, morphology: false })).not.toThrow();
    for (const morphology of [true, false]) {
      const roots = createGenerator(config).generateWords(100, { seed: 5, morphology }).map(word => word.lexical!.root);
      expect(roots.every(root => root[0].onset.length === 1 && back.includes(vowels(root)[1]))).toBe(true);
    }
  });

  it("names the suffix whose stress has no legal vowel", () => {
    const failing = (...suffixes: Affix[]) => {
      const config = withSuffixes(harmonic(), ...suffixes);
      config.phonology.stress = { rule: "first", nucleus: { stressedNucleusBan: ["i"] } };
      config.phonology.checkedVowels = [...back, ...front];
      return config;
    };
    const vowelSounds = [...back, ...front, "i"];
    const named = (written: string) => new RegExp(`stress of "-${written}"`);
    const primary = suffix("i", { written: "two", stressEffect: "primary" });
    // Every root ends in /i/, so the first suffix never attaches and the second replaces it.
    const unhosted = suffix("i", { written: "one", hostCondition: [{ nucleus: { sounds: ["a"] } }] });
    expect(() => words(failing(unhosted, { ...primary, frequency: 0.001 }), 20)).toThrow(named("two"));
    const config = failing(suffix("i", { written: "one" }), { ...primary, frequency: 0 });
    config.morphology!.secondSuffixes = { one: { two: 1 } };
    expect(() => words(config, 20)).toThrow(named("two"));

    // A prefix that leaves the stress alone is not to blame.
    for (const stressEffect of ["none", "secondary"] as const) {
      const both = failing(primary);
      Object.assign(both.morphology!, {
        prefixes: [{ ...suffix("i"), type: "prefix", stressEffect }], templateWeights: { bare: 0, suffixed: 0, prefixed: 0, both: 1 },
      });
      expect(() => words(both, 20)).toThrow(named("two"));
    }

    // A prefix can still be the cause: its rule puts the banned /i/ where no other vowel can go.
    const ruled = withSuffixes(harmonic(), suffix("i", { stressEffect: "secondary" }));
    ruled.phonology.stress = { rule: "first", nucleus: { stressedNucleusBan: ["i"] } };
    for (const phone of ruled.phonology.phonemes) {
      if (vowelSounds.includes(phone.sound)) phone.nucleusWordPosition = { initial: 1, medial: 0, final: 1 };
    }
    Object.assign(ruled.root.generationWeights.onsetLength, { default: [[0, 1]] });
    ruled.targets = { phonemeLengthWeights: [[3, 1]], phonemeToSyllableWeights: { 3: [[2, 1]] } };
    const rule = { name: "raise", replaceSound: "i", phonologicalCondition: { position: "following", sounds: vowelSounds } };
    Object.assign(ruled.morphology!, {
      prefixes: [{ ...suffix("i"), type: "prefix", written: "pre", morphophonemicRules: [rule] }],
      templateWeights: { bare: 0, suffixed: 0, prefixed: 0, both: 1 },
    });
    const weight = { longVowels: ["a"] };
    // The last two could move the stress, but not in these words.
    for (const extra of [{ stressEffect: "secondary" }, { pullDistantStress: { beyond: 5, weight } }, { syllableCount: 0, phonemes: ["k"], syllables: [], stressEffect: "primary" }] satisfies Partial<Affix>[]) {
      ruled.morphology!.suffixes = [suffix("i", extra)];
      expect(() => words(ruled, 20)).toThrow(/stress of "pre-" and "-ki"/);
    }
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
