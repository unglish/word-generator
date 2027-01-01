import { describe, it, expect } from "vitest";
import { _applyAspiration, _reduceUnstressedVowels, compileVowelReduction } from "./pronounce.js";
import { phonemes } from "../elements/phonemes.js";
import { createGenerator, englishConfig, generateWord, generateWords } from "../index.js";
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

/** Reduces /ʌ/ in every syllable it may. */
const always: VowelReductionConfig = {
  enabled: true,
  rules: [{ source: "ʌ", target: "ə", probability: 100 }],
  reduceSecondaryStress: false,
};

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe("reduceUnstressedVowels", () => {
  /** The vowels of a word that starts with a stressed /ʌ/, after reduction. */
  const reducedVowels = (rest: Syllable[], config = always) => {
    const c = ctx([syl(vowel("ʌ"), "ˈ"), ...rest]);
    reduce(c, config);
    return c.word.syllables.map(({ nucleus: [{ sound, reduced }] }) => reduced ? `${sound} reduced` : sound);
  };

  it("reduces an unstressed vowel, flags it, and leaves the main stress alone", () => {
    expect(reducedVowels([syl(vowel("ʌ"))])).toEqual(["ʌ", "ə reduced"]);
  });

  it("does not reduce monosyllabic words", () => {
    const c = ctx([syl(vowel("ʌ"))]);
    reduce(c, always);
    expect(c.word.syllables[0].nucleus[0].sound).toBe("ʌ");
  });

  it("leaves tense vowels and vowels without a rule alone", () => {
    expect(reducedVowels([syl(vowel("ʌ", { tense: true })), syl(vowel("aɪ")), syl(vowel("ʌ"))])).toEqual(["ʌ", "ʌ", "aɪ", "ə reduced"]);
  });

  it("applies the secondary stress and position settings", () => {
    const secondary = { ...always, reduceSecondaryStress: true };
    const rest = () => [syl(vowel("ʌ"), "ˌ"), syl(vowel("ʌ"))];
    expect(reducedVowels(rest())).toEqual(["ʌ", "ʌ", "ə reduced"]);
    expect(reducedVowels(rest(), secondary)).toEqual(["ʌ", "ə reduced", "ə reduced"]);
    expect(reducedVowels(rest(), { ...secondary, secondaryStressProbability: 0 })).toEqual(["ʌ", "ʌ", "ə reduced"]);
    expect(reducedVowels(rest(), { ...secondary, positionalModifiers: { wordFinal: 0 } })).toEqual(["ʌ", "ə reduced", "ʌ"]);
    expect(reducedVowels(rest(), { ...secondary, positionalModifiers: { wordMedial: 0 } })).toEqual(["ʌ", "ʌ", "ə reduced"]);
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

  it("marks only a first onset /p t k/ in English words, with a flag that the pronunciation renders as ʰ", () => {
    let aspiratedWords = 0;
    for (const { syllables, pronunciation } of generateWords(1_000, { seed: 1, morphology: false })) {
      const phones = syllables.flatMap(({ onset, nucleus, coda }) => [...onset, ...nucleus, ...coda]);
      const aspirated = phones.filter((phone) => phone.aspirated);
      expect(phones.filter(({ sound }) => sound.includes("ʰ")), pronunciation).toEqual([]);
      expect(pronunciation.match(/ʰ/g) ?? [], pronunciation).toHaveLength(aspirated.length);
      for (const phone of aspirated) {
        expect(["p", "t", "k"]).toContain(phone.sound);
        expect(syllables.some(({ onset }) => onset[0] === phone), pronunciation).toBe(true);
      }
      if (aspirated.length) aspiratedWords++;
    }
    expect(aspiratedWords).toBeGreaterThan(0);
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
    for (let seed = 0; seed < 500; seed++) {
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
