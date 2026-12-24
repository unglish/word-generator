import { describe, it, expect } from "vitest";
import { _applyAspiration, _reduceUnstressedVowels, compileVowelReduction } from "./pronounce.js";
import { phonemes } from "../elements/phonemes.js";
import { createGenerator, englishConfig, generateWord } from "../index.js";
import { Phoneme, Syllable, Word, WordGenerationContext } from "../types.js";
import { resolveAspirationRules, validateConfig, VowelReductionConfig } from "../config/language.js";
import { createSeededRng } from "../utils/random.js";
import { TraceCollector } from "./trace.js";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Minimal lax vowel phoneme. */
const vowel = (sound: string, opts?: Partial<Phoneme>): Phoneme => ({
  sound,
  voiced: true,
  mannerOfArticulation: "midVowel",
  placeOfArticulation: "central",
  startWord: 1,
  midWord: 1,
  endWord: 1,
  ...opts,
});

/** Minimal consonant phoneme. */
const consonant = (
  sound: string,
  opts?: Partial<Phoneme>,
): Phoneme => ({
  sound,
  voiced: false,
  mannerOfArticulation: "stop",
  placeOfArticulation: "alveolar",
  startWord: 1,
  midWord: 1,
  endWord: 1,
  ...opts,
});

/** Build a syllable with a single nucleus vowel. */
const syl = (v: Phoneme, stress?: "ˈ" | "ˌ"): Syllable => ({
  onset: [],
  nucleus: [v],
  coda: [],
  stress,
});

/** Build a minimal WordGenerationContext around the given syllables. */
const ctx = (syllables: Syllable[], seed = 42): WordGenerationContext => ({
  rand: createSeededRng(seed),
  word: { syllables, pronunciation: "", written: { clean: "", hyphenated: "" } },
  syllableCount: syllables.length,
  currSyllableIndex: 0,
});

const phonemeBySound = new Map(phonemes.map((phoneme) => [phoneme.sound, phoneme]));

const reduce = (c: WordGenerationContext, config: VowelReductionConfig): void =>
  _reduceUnstressedVowels(c, compileVowelReduction(config, phonemeBySound)!, c.rand);

/** English-like vowel reduction config. */
const englishReduction: VowelReductionConfig = {
  enabled: true,
  rules: [
    { source: "ʌ", target: "ə", probability: 85 },
    { source: "ɛ", target: "ɪ", probability: 70 },
    { source: "ɑ", target: "ə", probability: 65 },
    { source: "ɔ", target: "ə", probability: 60 },
    { source: "æ", target: "ə", probability: 40 },
    { source: "ɜ", target: "ə", probability: 75 },
    { source: "ɪ", target: "ə", probability: 45 },
  ],
  reduceSecondaryStress: true,
  secondaryStressProbability: 30,
  positionalModifiers: {
    wordInitial: 0.7,
    wordMedial: 1.0,
    wordFinal: 0.5,
  },
};

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe("reduceUnstressedVowels", () => {
  it("does not reduce monosyllabic words", () => {
    const v = vowel("ʌ");
    const c = ctx([syl(v)]);
    reduce(c, englishReduction);
    expect(c.word.syllables[0].nucleus[0].sound).toBe("ʌ");
  });

  it("does not reduce primary-stressed syllables", () => {
    const v = vowel("ʌ");
    const c = ctx([syl(v, "ˈ"), syl(vowel("ʌ"))]);
    reduce(c, englishReduction);
    // Primary-stressed syllable must keep its vowel
    expect(c.word.syllables[0].nucleus[0].sound).toBe("ʌ");
  });

  it("tense vowels are immune to reduction", () => {
    // Use a naturally tense vowel — /i:/ not /ʌ/ (which is canonically lax)
    const tenseVowel = vowel("i:", { tense: true });
    // Run many seeds — none should reduce a tense vowel
    for (let seed = 0; seed < 50; seed++) {
      const c = ctx([syl(vowel("ɑ"), "ˈ"), syl(tenseVowel)], seed);
      reduce(c, englishReduction);
      expect(c.word.syllables[1].nucleus[0].sound).toBe("i:");
      expect(c.word.syllables[1].nucleus[0].reduced).toBeUndefined();
    }
  });

  it("diphthongs (no matching rule) are immune to reduction", () => {
    const diphthong = vowel("aɪ"); // no rule for this
    for (let seed = 0; seed < 50; seed++) {
      const c = ctx([syl(vowel("ɑ"), "ˈ"), syl(diphthong)], seed);
      reduce(c, englishReduction);
      expect(c.word.syllables[1].nucleus[0].sound).toBe("aɪ");
    }
  });

  it("sets the `reduced` flag on reduced phonemes", () => {
    // Use 100% probability to guarantee reduction
    const config: VowelReductionConfig = {
      enabled: true,
      rules: [{ source: "ʌ", target: "ə", probability: 100 }],
      reduceSecondaryStress: false,
    };
    const c = ctx([syl(vowel("ɑ"), "ˈ"), syl(vowel("ʌ"))]);
    reduce(c, config);
    const reduced = c.word.syllables[1].nucleus[0];
    expect(reduced.sound).toBe("ə");
    expect(reduced.reduced).toBe(true);
  });

  it("secondary stress reduces at a lower rate than fully unstressed", () => {
    // Statistical test: run many iterations, compare rates
    const config: VowelReductionConfig = {
      enabled: true,
      rules: [{ source: "ʌ", target: "ə", probability: 100 }],
      reduceSecondaryStress: true,
      secondaryStressProbability: 30,
    };

    let unstressedReductions = 0;
    let secondaryReductions = 0;
    const N = 200;

    for (let seed = 0; seed < N; seed++) {
      // Unstressed
      const c1 = ctx([syl(vowel("ɑ"), "ˈ"), syl(vowel("ʌ"))], seed);
      reduce(c1, config);
      if (c1.word.syllables[1].nucleus[0].reduced) unstressedReductions++;

      // Secondary stressed
      const c2 = ctx([syl(vowel("ɑ"), "ˈ"), syl(vowel("ʌ"), "ˌ")], seed + 10000);
      reduce(c2, config);
      if (c2.word.syllables[1].nucleus[0].reduced) secondaryReductions++;
    }

    // Secondary stress should reduce less than unstressed
    expect(secondaryReductions).toBeLessThan(unstressedReductions);
  });

  it("word-final position reduces less than word-medial", () => {
    const config: VowelReductionConfig = {
      enabled: true,
      rules: [{ source: "ʌ", target: "ə", probability: 80 }],
      reduceSecondaryStress: false,
      positionalModifiers: { wordInitial: 1.0, wordMedial: 1.0, wordFinal: 0.3 },
    };

    let medialReductions = 0;
    let finalReductions = 0;
    const N = 300;

    for (let seed = 0; seed < N; seed++) {
      // 3-syllable word: stressed | medial | final
      const c = ctx(
        [syl(vowel("ɑ"), "ˈ"), syl(vowel("ʌ")), syl(vowel("ʌ"))],
        seed,
      );
      reduce(c, config);
      if (c.word.syllables[1].nucleus[0].reduced) medialReductions++;
      if (c.word.syllables[2].nucleus[0].reduced) finalReductions++;
    }

    expect(finalReductions).toBeLessThan(medialReductions);
  });

  describe("each English VowelReductionRule fires", () => {
    // Guarantee firing with 100% probability override
    for (const rule of englishReduction.rules) {
      it(`reduces ${rule.source} → ${rule.target}`, () => {
        const config: VowelReductionConfig = {
          enabled: true,
          rules: [{ source: rule.source, target: rule.target, probability: 100 }],
          reduceSecondaryStress: false,
        };
        const c = ctx([syl(vowel("ɑ"), "ˈ"), syl(vowel(rule.source))]);
        reduce(c, config);
        expect(c.word.syllables[1].nucleus[0].sound).toBe(rule.target);
        expect(c.word.syllables[1].nucleus[0].reduced).toBe(true);
      });
    }
  });

  describe("coda modifiers (#475)", () => {
    const blockedBeforeVelarNasal: VowelReductionConfig = {
      enabled: true,
      rules: [
        {
          source: "ɪ",
          target: "ə",
          probability: 100,
          codaModifiers: [
            { sounds: ["ŋ"], multiplier: 0 },
            { sounds: ["k", "ŋ"], multiplier: 0.5 },
          ],
        },
      ],
      reduceSecondaryStress: false,
    };
    const closed = (coda: string[]): Syllable => ({
      onset: [],
      nucleus: [vowel("ɪ")],
      coda: coda.map((sound) => consonant(sound)),
    });

    it("blocks reduction before a coda with multiplier 0", () => {
      for (let seed = 0; seed < 50; seed++) {
        const c = ctx([syl(vowel("ɑ"), "ˈ"), closed(["ŋ", "z"])], seed);
        reduce(c, blockedBeforeVelarNasal);
        expect(c.word.syllables[1].nucleus[0].sound).toBe("ɪ");
        expect(c.word.syllables[1].nucleus[0].reduced).toBeUndefined();
      }
    });

    it("keys on the first coda consonant and leaves other codas and open syllables alone", () => {
      const c = ctx([syl(vowel("ɑ"), "ˈ"), closed(["z", "ŋ"]), syl(vowel("ɪ"))]);
      reduce(c, blockedBeforeVelarNasal);
      expect(c.word.syllables[1].nucleus[0].sound).toBe("ə");
      expect(c.word.syllables[2].nucleus[0].sound).toBe("ə");
    });

    it("matches coda consonants by feature selectors as well as sounds", () => {
      const velarNasal: VowelReductionConfig = {
        ...blockedBeforeVelarNasal,
        rules: [
          {
            source: "ɪ",
            target: "ə",
            probability: 100,
            codaModifiers: [{ manner: ["nasal"], place: ["velar"], multiplier: 0 }],
          },
        ],
      };
      const velar = ctx([syl(vowel("ɑ"), "ˈ"), {
        onset: [],
        nucleus: [vowel("ɪ")],
        coda: [consonant("ŋ", { mannerOfArticulation: "nasal", placeOfArticulation: "velar" })],
      }]);
      const alveolar = ctx([syl(vowel("ɑ"), "ˈ"), {
        onset: [],
        nucleus: [vowel("ɪ")],
        coda: [consonant("n", { mannerOfArticulation: "nasal", placeOfArticulation: "alveolar" })],
      }]);
      reduce(velar, velarNasal);
      reduce(alveolar, velarNasal);
      expect(velar.word.syllables[1].nucleus[0].sound).toBe("ɪ");
      expect(alveolar.word.syllables[1].nucleus[0].sound).toBe("ə");
    });

    it("applies a fractional coda multiplier", () => {
      let reduced = 0;
      const N = 400;
      for (let seed = 0; seed < N; seed++) {
        const c = ctx([syl(vowel("ɑ"), "ˈ"), closed(["k"])], seed);
        reduce(c, blockedBeforeVelarNasal);
        if (c.word.syllables[1].nucleus[0].reduced) reduced++;
      }
      expect(reduced / N).toBeGreaterThan(0.4);
      expect(reduced / N).toBeLessThan(0.6);
    });

    it("draws once per candidate even when blocked, so later draws do not shift", () => {
      const open: VowelReductionConfig = {
        ...blockedBeforeVelarNasal,
        rules: [{ source: "ɪ", target: "ə", probability: 100 }],
      };
      const blocked = ctx([syl(vowel("ɑ"), "ˈ"), closed(["ŋ"])], 7);
      const unblocked = ctx([syl(vowel("ɑ"), "ˈ"), closed(["ŋ"])], 7);
      reduce(blocked, blockedBeforeVelarNasal);
      reduce(unblocked, open);
      expect(blocked.word.syllables[1].nucleus[0].sound).toBe("ɪ");
      expect(unblocked.word.syllables[1].nucleus[0].sound).toBe("ə");
      expect(blocked.rand()).toBe(unblocked.rand());
    });
  });

  it("skips syllables when reduceSecondaryStress is false", () => {
    const config: VowelReductionConfig = {
      enabled: true,
      rules: [{ source: "ʌ", target: "ə", probability: 100 }],
      reduceSecondaryStress: false,
    };
    const c = ctx([syl(vowel("ɑ"), "ˈ"), syl(vowel("ʌ"), "ˌ")]);
    reduce(c, config);
    expect(c.word.syllables[1].nucleus[0].sound).toBe("ʌ");
  });
});

describe("applyAspiration", () => {
  const aggressiveAspiration = resolveAspirationRules({
    enabled: true,
    targets: [{ segment: "onset", index: 0, manner: ["stop"], voiced: false }],
    rules: [
      { id: "post-s", when: { previousCodaSounds: ["s"] }, probability: 100 },
      { id: "word-initial", when: { wordInitial: true }, probability: 100 },
      { id: "stressed", when: { stressed: true }, probability: 100 },
      { id: "post-stressed", when: { postStressed: true }, probability: 100 },
    ],
    fallbackProbability: 100,
  });

  it("aspirates word-initial voiceless stop onsets", () => {
    const c = ctx([
      {
        onset: [consonant("p", { placeOfArticulation: "bilabial" })],
        nucleus: [vowel("ɑ")],
        coda: [],
      },
    ]);

    _applyAspiration(c, aggressiveAspiration);
    expect(c.word.syllables[0].onset[0].sound).toBe("p");
    expect(c.word.syllables[0].onset[0].aspirated).toBe(true);
  });

  it("does not aspirate onsets outside the default English selectors", () => {
    const c = ctx([
      {
        onset: [consonant("b", { voiced: true, placeOfArticulation: "bilabial" })],
        nucleus: [vowel("ɑ")],
        coda: [],
      },
    ]);

    _applyAspiration(c, aggressiveAspiration);
    expect(c.word.syllables[0].onset[0].sound).toBe("b");
    expect(c.word.syllables[0].onset[0].aspirated).toBeUndefined();
  });

  it("uses target selectors from config to determine eligibility", () => {
    const c = ctx([
      {
        onset: [consonant("b", { voiced: true, placeOfArticulation: "bilabial" })],
        nucleus: [vowel("ɑ")],
        coda: [],
      },
    ]);

    _applyAspiration(c, {
      ...aggressiveAspiration,
      targets: [{ segment: "onset", index: 0, sounds: ["b"] }],
    });

    expect(c.word.syllables[0].onset[0].sound).toBe("b");
    expect(c.word.syllables[0].onset[0].aspirated).toBe(true);
  });

  it("does not aspirate word-final codas", () => {
    const c = ctx([
      {
        onset: [consonant("k", { placeOfArticulation: "velar" })],
        nucleus: [vowel("ɑ")],
        coda: [],
      },
      {
        onset: [],
        nucleus: [vowel("ɑ")],
        coda: [consonant("t")],
      },
    ]);

    _applyAspiration(c, aggressiveAspiration);
    expect(c.word.syllables[1].coda[0].sound).toBe("t");
    expect(c.word.syllables[1].coda[0].aspirated).toBeUndefined();
  });

  it("respects post-/s/ suppression probability", () => {
    const c = ctx([
      {
        onset: [consonant("m", { mannerOfArticulation: "nasal", voiced: true, placeOfArticulation: "bilabial" })],
        nucleus: [vowel("ɑ")],
        coda: [consonant("s", { mannerOfArticulation: "sibilant", placeOfArticulation: "alveolar" })],
      },
      {
        onset: [consonant("t")],
        nucleus: [vowel("ɑ")],
        coda: [],
      },
    ]);

    const postSBlocked = resolveAspirationRules({
      enabled: true,
      targets: [{ segment: "onset", index: 0, manner: ["stop"], voiced: false }],
      rules: [
        { id: "post-s", when: { previousCodaSounds: ["s"] }, probability: 0 },
        { id: "word-initial", when: { wordInitial: true }, probability: 100 },
        { id: "stressed", when: { stressed: true }, probability: 100 },
      ],
      fallbackProbability: 100,
    });

    _applyAspiration(c, postSBlocked);
    expect(c.word.syllables[1].onset[0].sound).toBe("t");
    expect(c.word.syllables[1].onset[0].aspirated).toBeUndefined();
  });

  it("uses previousCodaSounds rules from config to determine suppression", () => {
    const c = ctx([
      {
        onset: [consonant("m", { mannerOfArticulation: "nasal", voiced: true, placeOfArticulation: "bilabial" })],
        nucleus: [vowel("ɑ")],
        coda: [consonant("ʃ", { mannerOfArticulation: "sibilant", placeOfArticulation: "postalveolar" })],
      },
      {
        onset: [consonant("t")],
        nucleus: [vowel("ɑ")],
        coda: [],
      },
    ]);

    _applyAspiration(c, {
      ...aggressiveAspiration,
      rules: [
        { id: "custom-post-sh", when: { previousCodaSounds: ["ʃ"] }, probability: 0 },
        { id: "default", when: {}, probability: 100 },
      ],
      fallbackProbability: 100,
    });

    expect(c.word.syllables[1].onset[0].aspirated).toBeUndefined();
  });

  it("can disable aspiration entirely", () => {
    const c = ctx([
      {
        onset: [consonant("p", { placeOfArticulation: "bilabial" })],
        nucleus: [vowel("ɑ")],
        coda: [],
      },
    ]);
    c.trace = new TraceCollector();

    _applyAspiration(c, { ...aggressiveAspiration, enabled: false });
    expect(c.word.syllables[0].onset[0].sound).toBe("p");
    expect(c.word.syllables[0].onset[0].aspirated).toBeUndefined();
    const events = c.trace.structural.filter((e) => e.event === "aspirationDecision");
    expect(events.length).toBe(1);
    if (events[0].event === "aspirationDecision") {
      expect(events[0].evaluated).toBe(false);
      expect(events[0].targetPhoneme).toBe("p");
      expect(events[0].probability).toBeNull();
      expect(events[0].roll).toBeNull();
    }
  });

  it("applies custom precedence order deterministically", () => {
    const c = ctx([
      {
        onset: [consonant("s", { mannerOfArticulation: "sibilant" })],
        nucleus: [vowel("ɑ")],
        coda: [consonant("s", { mannerOfArticulation: "sibilant" })],
      },
      {
        onset: [consonant("t", { placeOfArticulation: "alveolar" })],
        nucleus: [vowel("ɑ")],
        coda: [],
        stress: "ˈ",
      },
    ]);

    const precedenceDriven = resolveAspirationRules({
      enabled: true,
      targets: [{ segment: "onset", index: 0, manner: ["stop"], voiced: false }],
      rules: [
        { id: "stressed-priority", when: { stressed: true }, probability: 100 },
        { id: "post-s", when: { previousCodaSounds: ["s"] }, probability: 0 },
      ],
      fallbackProbability: 0,
    });

    _applyAspiration(c, precedenceDriven);
    expect(c.word.syllables[1].onset[0].aspirated).toBe(true);
  });

  it("records typed aspirationDecision trace entries", () => {
    const c = ctx([
      {
        onset: [consonant("p", { placeOfArticulation: "bilabial" })],
        nucleus: [vowel("ɑ")],
        coda: [],
      },
    ]);
    c.trace = new TraceCollector();

    _applyAspiration(c, aggressiveAspiration);

    const events = c.trace.structural.filter((e) => e.event === "aspirationDecision");
    expect(events.length).toBe(1);
    expect(events[0].event).toBe("aspirationDecision");
    if (events[0].event === "aspirationDecision") {
      expect(events[0].evaluated).toBe(true);
      expect(events[0].syllableIndex).toBe(0);
      expect(events[0].eligible).toBe(true);
      expect(events[0].targetSegment).toBe("onset");
      expect(events[0].targetIndex).toBe(0);
      expect(events[0].targetPhoneme).toBe("p");
    }
  });

  it("records target segment/index when non-onset aspiration selectors are used", () => {
    const c = ctx([
      {
        onset: [consonant("k", { placeOfArticulation: "velar" })],
        nucleus: [vowel("ɑ")],
        coda: [],
      },
    ]);
    c.trace = new TraceCollector();

    const nucleusAspiration = resolveAspirationRules({
      enabled: true,
      targets: [{ segment: "nucleus", index: 0 }],
      rules: [{ id: "always", when: { wordInitial: true }, probability: 100 }],
      fallbackProbability: 0,
    });

    _applyAspiration(c, nucleusAspiration);
    expect(c.word.syllables[0].nucleus[0].aspirated).toBe(true);

    const events = c.trace.structural.filter((e) => e.event === "aspirationDecision");
    expect(events.length).toBe(1);
    expect(events[0].event).toBe("aspirationDecision");
    if (events[0].event === "aspirationDecision") {
      expect(events[0].targetSegment).toBe("nucleus");
      expect(events[0].targetIndex).toBe(0);
      expect(events[0].targetPhoneme).toBe("ɑ");
    }
  });

  it("keeps canonical phoneme sounds free of aspiration diacritics across deterministic sweep", () => {
    for (let seed = 0; seed < 5000; seed++) {
      const word = generateWord({ seed, morphology: false });
      for (const syllable of word.syllables) {
        for (const phoneme of [...syllable.onset, ...syllable.nucleus, ...syllable.coda]) {
          expect(phoneme.sound.includes("ʰ")).toBe(false);
        }
      }
    }
  });

  it("default English generation only aspirates first-onset /p t k/", () => {
    let foundAspiratedWord = false;

    for (let seed = 0; seed < 3000; seed++) {
      const word = generateWord({ seed, morphology: false });
      word.syllables.forEach((syllable) => {
        for (const phoneme of syllable.nucleus) {
          expect(phoneme.aspirated).toBeUndefined();
        }
        for (const phoneme of syllable.coda) {
          expect(phoneme.aspirated).toBeUndefined();
        }
        syllable.onset.forEach((phoneme, onsetIndex) => {
          if (!phoneme.aspirated) return;
          foundAspiratedWord = true;
          expect(onsetIndex).toBe(0);
          expect(["p", "t", "k"]).toContain(phoneme.sound);
        });
      });
    }

    expect(foundAspiratedWord).toBe(true);
  });

  it("encodes aspiration with `aspirated: true` while pronunciation still renders ʰ", () => {
    let foundAspiratedWord = false;
    for (let seed = 0; seed < 3000; seed++) {
      const word = generateWord({ seed, morphology: false });
      const aspirated = word.syllables
        .flatMap(s => [...s.onset, ...s.nucleus, ...s.coda])
        .filter(p => p.aspirated);
      if (aspirated.length === 0) continue;

      foundAspiratedWord = true;
      expect(word.pronunciation.includes("ʰ")).toBe(true);
      for (const phoneme of aspirated) {
        expect(phoneme.sound.includes("ʰ")).toBe(false);
      }
      break;
    }
    expect(foundAspiratedWord).toBe(true);
  });
});

describe("sounds spoken only before a vowel", () => {
  const withPrevocalicOnly = (...prevocalicOnly: string[]) =>
    ({ ...englishConfig, pronunciation: { ...englishConfig.pronunciation, prevocalicOnly } });
  const segments = ({ syllables }: Pick<Word, "syllables">) => syllables.flatMap(({ onset, nucleus, coda }) => [
    ...onset.map(phone => ({ phone, isVowel: false })),
    ...nucleus.map(phone => ({ phone, isVowel: true })),
    ...coda.map(phone => ({ phone, isVowel: false })),
  ]);

  it("drops them from speech everywhere else, and from nothing but speech", () => {
    const generator = createGenerator(withPrevocalicOnly("r"));
    let dropped = 0;
    let kept = 0;
    for (let seed = 0; seed < 2_000; seed++) {
      const everywhere = generateWord({ seed });
      const word = generator.generateWord({ seed });
      const sounds = segments(everywhere);
      const spoken = sounds.filter(({ phone }, i) => phone.sound !== "r" || sounds[i + 1]?.isVowel);
      expect(segments(word), everywhere.pronunciation).toEqual(spoken);
      expect(word.syllables).toHaveLength(everywhere.syllables.length);
      expect({ lexical: word.lexical, written: word.written }).toEqual({ lexical: everywhere.lexical, written: everywhere.written });
      dropped += sounds.length - spoken.length;
      kept += everywhere.syllables.filter(({ coda }, i) =>
        coda.at(-1)?.sound === "r" && everywhere.syllables[i + 1]?.onset.length === 0).length;
    }
    expect(dropped).toBeGreaterThan(0);
    expect(kept).toBeGreaterThan(0);
  });

  it("must name sounds that can end a syllable", () => {
    expect(() => validateConfig(withPrevocalicOnly("r"))).not.toThrow();
    expect(() => validateConfig(withPrevocalicOnly("h"))).toThrow("pronunciation.prevocalicOnly contains unknown phoneme \"h\"");
  });
});
