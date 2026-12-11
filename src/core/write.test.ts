import { describe, it, expect } from "vitest";
import {
  repairConsonantPileups,
  repairJunctions,
  repairConsonantLetters,
  repairFinalConsonantLetters,
  repairVowelLetters,
  tokenizeGraphemes,
  mannerGroup,
  placeGroup,
  isCoronal,
  filterByPosition,
  SyllableBoundary,
  applySilentE,
  appendSilentE,
  normalizeGraphemeCondition,
} from "./write";
import { validateJunction } from "./junction";
import { createGenerator } from "./generate";

import { GraphemeCondition, Phoneme } from "../types";
import { generateWord, generateWords, legacyEnglishConfig } from "../test-support/legacy-english.js";

// ---------------------------------------------------------------------------
// tokenizeGraphemes
// ---------------------------------------------------------------------------

describe("tokenizeGraphemes", () => {
  it("splits digraphs and trigraphs as atomic units", () => {
    expect(tokenizeGraphemes("tchwng")).toEqual(["tch", "w", "ng"]);
  });

  it("handles plain letters", () => {
    expect(tokenizeGraphemes("str")).toEqual(["s", "t", "r"]);
  });

  it("handles mixed vowels and consonants", () => {
    expect(tokenizeGraphemes("strengths")).toEqual([
      "s",
      "t",
      "r",
      "e",
      "ng",
      "th",
      "s",
    ]);
  });

  it("handles \"dge\"", () => {
    expect(tokenizeGraphemes("bridge")).toEqual(["b", "r", "i", "dge"]);
  });

  it("handles empty string", () => {
    expect(tokenizeGraphemes("")).toEqual([]);
  });

  it("handles \"ck\"", () => {
    expect(tokenizeGraphemes("ckstr")).toEqual(["ck", "s", "t", "r"]);
  });
});

// ---------------------------------------------------------------------------
// repairConsonantPileups (grapheme-aware)
// ---------------------------------------------------------------------------

describe("repairConsonantPileups", () => {
  it("preserves four consonant graphemes before terminal y", () => {
    const clean = ["atchstr", "y"];
    const hyph = ["atchstr", "&shy;", "y"];
    repairConsonantPileups(clean, hyph, 4);
    expect(clean).toEqual(["atchstr", "y"]);
    expect(hyph).toEqual(["atchstr", "&shy;", "y"]);
  });

  it("does nothing when no run exceeds max", () => {
    const clean = ["stri", "ble"];
    const hyph = ["stri", "&shy;", "ble"];
    repairConsonantPileups(clean, hyph, 4);
    expect(clean.join("")).toBe("strible");
  });

  it("trims a 5-consonant-grapheme run across syllable boundary", () => {
    const clean = ["strng", "ths"];
    const hyph = ["strng", "&shy;", "ths"];
    repairConsonantPileups(clean, hyph, 4);
    const word = clean.join("");
    const maxRun = getMaxConsonantGraphemeRun(word);
    expect(maxRun).toBeLessThanOrEqual(4);
  });

  it("treats \"tch\" as a single grapheme unit", () => {
    const clean = ["atch", "str"];
    const hyph = ["atch", "&shy;", "str"];
    repairConsonantPileups(clean, hyph, 4);
    expect(clean.join("")).toBe("atchstr");
  });

  it("does not split \"tch\" when dropping", () => {
    const clean = ["atch", "strk"];
    const hyph = ["atch", "&shy;", "strk"];
    repairConsonantPileups(clean, hyph, 4);
    const word = clean.join("");
    expect(word).not.toMatch(/tc[^h]/);
    expect(word).not.toContain("tcs");
    const maxRun = getMaxConsonantGraphemeRun(word);
    expect(maxRun).toBeLessThanOrEqual(4);
  });

  it("handles run within a single syllable", () => {
    const clean = ["strngths"];
    const hyph = ["strngths"];
    repairConsonantPileups(clean, hyph, 4);
    const maxRun = getMaxConsonantGraphemeRun(clean.join(""));
    expect(maxRun).toBeLessThanOrEqual(4);
  });

  it("respects configurable max of 3", () => {
    const clean = ["blrt", "fen"];
    const hyph = ["blrt", "&shy;", "fen"];
    repairConsonantPileups(clean, hyph, 3);
    const maxRun = getMaxConsonantGraphemeRun(clean.join(""));
    expect(maxRun).toBeLessThanOrEqual(3);
  });

  it("updates hyphenatedParts in sync", () => {
    const clean = ["strng", "ths"];
    const hyph = ["strng", "&shy;", "ths"];
    repairConsonantPileups(clean, hyph, 4);
    expect(hyph[0]).toBe(clean[0]);
    expect(hyph[2]).toBe(clean[1]);
  });
});

// ---------------------------------------------------------------------------
// Articulatory helper tests
// ---------------------------------------------------------------------------

// Helper to create minimal phoneme objects for testing
function makePhoneme(
  overrides: Partial<Phoneme> & {
    sound: string;
    mannerOfArticulation: Phoneme["mannerOfArticulation"];
    placeOfArticulation: Phoneme["placeOfArticulation"];
  },
): Phoneme {
  return {
    voiced: false,
    startWord: 1,
    midWord: 1,
    endWord: 1,
    ...overrides,
  };
}

// Some commonly-needed test phonemes
const P_t = makePhoneme({
  sound: "t",
  mannerOfArticulation: "stop",
  placeOfArticulation: "alveolar",
});
const P_d = makePhoneme({
  sound: "d",
  mannerOfArticulation: "stop",
  placeOfArticulation: "alveolar",
  voiced: true,
});
const P_p = makePhoneme({
  sound: "p",
  mannerOfArticulation: "stop",
  placeOfArticulation: "bilabial",
});
const P_k = makePhoneme({
  sound: "k",
  mannerOfArticulation: "stop",
  placeOfArticulation: "velar",
});
const P_g = makePhoneme({
  sound: "g",
  mannerOfArticulation: "stop",
  placeOfArticulation: "velar",
  voiced: true,
});
const P_s = makePhoneme({
  sound: "s",
  mannerOfArticulation: "sibilant",
  placeOfArticulation: "alveolar",
});
const P_ʃ = makePhoneme({
  sound: "ʃ",
  mannerOfArticulation: "sibilant",
  placeOfArticulation: "postalveolar",
});
const P_f = makePhoneme({
  sound: "f",
  mannerOfArticulation: "fricative",
  placeOfArticulation: "labiodental",
});
const P_n = makePhoneme({
  sound: "n",
  mannerOfArticulation: "nasal",
  placeOfArticulation: "alveolar",
});
const P_l = makePhoneme({
  sound: "l",
  mannerOfArticulation: "lateralApproximant",
  placeOfArticulation: "alveolar",
});
const P_r = makePhoneme({
  sound: "r",
  mannerOfArticulation: "liquid",
  placeOfArticulation: "postalveolar",
});
const P_w = makePhoneme({
  sound: "w",
  mannerOfArticulation: "glide",
  placeOfArticulation: "labial-velar",
});

describe("mannerGroup", () => {
  it("maps sibilant to fricative", () => {
    expect(mannerGroup(P_s)).toBe("fricative");
  });
  it("maps lateralApproximant to liquid", () => {
    expect(mannerGroup(P_l)).toBe("liquid");
  });
  it("passes through stop", () => {
    expect(mannerGroup(P_t)).toBe("stop");
  });
});

describe("placeGroup", () => {
  it("groups bilabial as labial", () => {
    expect(placeGroup(P_p)).toBe("labial");
  });
  it("groups alveolar as coronal", () => {
    expect(placeGroup(P_t)).toBe("coronal");
  });
  it("groups velar as dorsal", () => {
    expect(placeGroup(P_k)).toBe("dorsal");
  });
  it("groups labial-velar as labial", () => {
    expect(placeGroup(P_w)).toBe("labial");
  });
});

describe("isCoronal", () => {
  it("true for alveolar", () => {
    expect(isCoronal(P_t)).toBe(true);
  });
  it("true for postalveolar", () => {
    expect(isCoronal(P_ʃ)).toBe(true);
  });
  it("false for bilabial", () => {
    expect(isCoronal(P_p)).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// validateJunction (articulatory + SSP)
// ---------------------------------------------------------------------------

describe("validateJunction", () => {
  const cases: Array<{
    name: string;
    coda: Phoneme[];
    onset: Phoneme[];
    expected: boolean;
  }> = [
    {
      name: "two-phoneme stop boundary can pass",
      coda: [P_t],
      onset: [P_p],
      expected: true,
    },
    {
      name: "identical phonemes are rejected",
      coda: [P_t],
      onset: [P_t],
      expected: false,
    },
    {
      name: "same manner+place are rejected (t->d)",
      coda: [P_t],
      onset: [P_d],
      expected: false,
    },
    {
      name: "s-exception allows s+stop onset",
      coda: [P_n],
      onset: [P_s, P_t],
      expected: true,
    },
    {
      name: "Rule 1 rising coda is rejected (/ts.g/)",
      coda: [P_t, P_s],
      onset: [P_g],
      expected: false,
    },
    {
      name: "Rule 2 plateau is rejected (/nt.p/)",
      coda: [P_n, P_t],
      onset: [P_p],
      expected: false,
    },
    {
      name: "Rule 2 s-exception is allowed (/ns.ʃ/)",
      coda: [P_n, P_s],
      onset: [P_ʃ],
      expected: true,
    },
    {
      name: "Rule 3 onset rise is rejected (/nt.fr/)",
      coda: [P_n, P_t],
      onset: [P_f, P_r],
      expected: false,
    },
    {
      name: "Rule 3 s-exception onset is allowed (/t.str/)",
      coda: [P_t],
      onset: [P_s, P_t, P_r],
      expected: true,
    },
    {
      name: "clear valley is allowed (/n.tr/)",
      coda: [P_n],
      onset: [P_t, P_r],
      expected: true,
    },
    {
      name: "interior coda rise regression is rejected (/lnts.g/)",
      coda: [P_l, P_n, P_t, P_s],
      onset: [P_g],
      expected: false,
    },
  ];

  for (const tc of cases) {
    it(tc.name, () => {
      expect(validateJunction(tc.coda, tc.onset, legacyEnglishConfig)).toBe(
        tc.expected,
      );
    });
  }
});

// ---------------------------------------------------------------------------
// repairJunctions (feature-based)
// ---------------------------------------------------------------------------

describe("repairJunctions (feature-based)", () => {
  it("does nothing for valid junction", () => {
    // n→f: different manner (nasal vs fricative) → P4 pass
    const boundaries: SyllableBoundary[] = [
      {
        onsetCluster: [P_f],
        codaCluster: [P_n],
      },
    ];
    const clean = ["an", "fe"];
    const hyph = ["an", "&shy;", "fe"];
    repairJunctions(clean, hyph, boundaries, legacyEnglishConfig);
    expect(clean.join("")).toBe("anfe");
  });

  it("drops coda consonant for invalid junction (F2: t→d)", () => {
    const boundaries: SyllableBoundary[] = [
      {
        onsetCluster: [P_d],
        codaCluster: [P_t],
      },
    ];
    const clean = ["art", "de"];
    const hyph = ["art", "&shy;", "de"];
    repairJunctions(clean, hyph, boundaries, legacyEnglishConfig);
    expect(clean[0]).toBe("ar");
  });

  it("handles empty coda", () => {
    const boundaries: SyllableBoundary[] = [
      {
        onsetCluster: [P_t],
        codaCluster: [],
      },
    ];
    const clean = ["a", "ter"];
    const hyph = ["a", "&shy;", "ter"];
    repairJunctions(clean, hyph, boundaries, legacyEnglishConfig);
    expect(clean.join("")).toBe("ater");
  });

  it("removes doubled consonant grapheme fully for invalid junction (dd→k)", () => {
    // d→k: voiced stop + voiceless stop → F4 fail
    const boundaries: SyllableBoundary[] = [
      {
        onsetCluster: [P_k],
        codaCluster: [P_d],
      },
    ];
    const clean = ["ridd", "kerng"];
    const hyph = ["ridd", "&shy;", "kerng"];
    repairJunctions(clean, hyph, boundaries, legacyEnglishConfig);
    // Both d's should be stripped across multiple passes
    expect(clean[0]).toBe("ri");
    expect(clean.join("")).toBe("rikerng");
  });
});

// ---------------------------------------------------------------------------
// repairConsonantLetters
// ---------------------------------------------------------------------------

describe("repairConsonantLetters", () => {
  it("preserves t in wacts + ly at the four-letter cap", () => {
    const clean = ["wacts", "ly"];
    const hyph = ["wacts", "", "ly"];
    repairConsonantLetters(clean, hyph, 4);
    expect(clean).toEqual(["wacts", "ly"]);
    expect(hyph).toEqual(["wacts", "", "ly"]);
  });

  it.each([
    ["fly", 2],
    ["quickly", 3],
  ] as const)("preserves %s at its consonant-letter cap", (word, cap) => {
    const clean = [word];
    const hyph = [word];
    repairConsonantLetters(clean, hyph, cap);
    expect(clean).toEqual([word]);
    expect(hyph).toEqual([word]);
  });

  it("does nothing when under limit", () => {
    const clean = ["str", "ong"];
    const hyph = ["str", "&shy;", "ong"];
    repairConsonantLetters(clean, hyph, 4);
    expect(clean.join("")).toBe("strong");
  });

  it("trims 5 consonant letters to 4", () => {
    const clean = ["strnk", "a"];
    const hyph = ["strnk", "&shy;", "a"];
    repairConsonantLetters(clean, hyph, 4);
    const word = clean.join("");
    const maxRun = getMaxConsonantLetterRun(word);
    expect(maxRun).toBeLessThanOrEqual(4);
  });
});

describe("repairFinalConsonantLetters", () => {
  it("does not trim fly when terminal y ends the consonant run", () => {
    const clean = ["fly"];
    const hyph = ["fly"];
    repairFinalConsonantLetters(clean, hyph, 2);
    expect(clean).toEqual(["fly"]);
    expect(hyph).toEqual(["fly"]);
  });
});

// ---------------------------------------------------------------------------
// repairVowelLetters
// ---------------------------------------------------------------------------

describe("repairVowelLetters", () => {
  it("retains a protected terminal unit while capping the preceding run", () => {
    const clean = ["eauay"];
    const hyph = ["eauay"];
    expect(repairVowelLetters(clean, hyph, 2, 3)).toBe(true);
    expect(clean).toEqual(["eaay"]);
    expect(hyph).toEqual(["eaay"]);
  });

  it("does not exempt terminal y without selected-vowel ownership", () => {
    const clean = ["guey"];
    const hyph = ["guey"];
    repairVowelLetters(clean, hyph, 2);
    expect(clean).toEqual(["gue"]);
    expect(hyph).toEqual(["gue"]);
  });

  it("counts terminal y toward the vowel-letter cap", () => {
    const clean = ["eay"];
    const hyph = ["eay"];
    repairVowelLetters(clean, hyph, 2);
    expect(clean).toEqual(["ea"]);
    expect(hyph).toEqual(["ea"]);
  });

  it("trims 3 consecutive vowels to 2", () => {
    const clean = ["drogeoom"];
    const hyph = ["drogeoom"];
    repairVowelLetters(clean, hyph, 2);
    expect(clean[0]).toBe("drogeom");
  });

  it("trims initial vowel run", () => {
    const clean = ["eaorts"];
    const hyph = ["eaorts"];
    repairVowelLetters(clean, hyph, 2);
    expect(clean[0]).toBe("earts");
  });

  it("does nothing when vowels are within limit", () => {
    const clean = ["steam"];
    const hyph = ["steam"];
    repairVowelLetters(clean, hyph, 2);
    expect(clean[0]).toBe("steam");
  });

  it("treats word-initial Y before vowel as consonant (not part of vowel run)", () => {
    const clean = ["yoarts"];
    const hyph = ["yoarts"];
    repairVowelLetters(clean, hyph, 2);
    // Y is consonantal here, so vowel run is 'oa' (2) — within limit, no trimming
    expect(clean[0]).toBe("yoarts");
  });
});

// ---------------------------------------------------------------------------
// Integration tests
// ---------------------------------------------------------------------------

describe("consonant pileup integration", () => {
  const legacyGenerator = createGenerator({
    ...legacyEnglishConfig,
    writtenFormConstraints: {
      ...legacyEnglishConfig.writtenFormConstraints,
      policy: undefined,
    },
  });

  it(
    "generates 100k words with no 5+ consonant grapheme runs under legacy repairs",
    { timeout: 120_000 },
    () => {
      let violations = 0;
      for (let i = 0; i < 100_000; i++) {
        const word = legacyGenerator.generateWord({
          seed: i,
          morphology: false,
        });
        if (getMaxConsonantGraphemeRun(word.written.clean) > 4) {
          violations++;
        }
      }
      expect(violations).toBe(0);
    },
  );

  it(
    "reports every retained 5+ consonant grapheme run as an infeasible budget under preserve-phones",
    { timeout: 120_000 },
    () => {
      let violations = 0;
      for (let i = 0; i < 100_000; i++) {
        const word = generateWord({ seed: i, morphology: false });
        if (getMaxConsonantGraphemeRun(word.written.clean) <= 4) continue;
        violations++;
        const traced = generateWord({
          seed: i,
          morphology: false,
          trace: true,
        });
        expect(traced.written.clean).toBe(word.written.clean);
        expect(
          traced.trace!.spellingBudgets!.some(
            (outcome) =>
              outcome.status === "infeasible" &&
              outcome.after.exceeded.includes("consonantGraphemes"),
          ),
        ).toBe(true);
      }
      // Retention is the exception: almost every word still fits the cap.
      expect(violations).toBeLessThan(100);
    },
  );

  it(
    "generates 100k words with no 5+ consonant letter runs under legacy repairs",
    { timeout: 120_000 },
    () => {
      let violations = 0;
      for (let i = 0; i < 100_000; i++) {
        const word = legacyGenerator.generateWord({
          seed: i,
          morphology: false,
        });
        if (getMaxConsonantLetterRun(word.written.clean) > 4) {
          violations++;
        }
      }
      expect(violations).toBe(0);
    },
  );

  it(
    "reports every retained 5+ consonant letter run as an infeasible budget under preserve-phones",
    { timeout: 120_000 },
    () => {
      let violations = 0;
      for (let i = 0; i < 100_000; i++) {
        const word = generateWord({ seed: i, morphology: false });
        if (getMaxConsonantLetterRun(word.written.clean) <= 4) continue;
        violations++;
        const traced = generateWord({
          seed: i,
          morphology: false,
          trace: true,
        });
        expect(traced.written.clean).toBe(word.written.clean);
        expect(
          traced.trace!.spellingBudgets!.some(
            (outcome) =>
              outcome.status === "infeasible" &&
              outcome.after.exceeded.includes("consonantLetters"),
          ),
        ).toBe(true);
      }
      // 117 is the one-sided 95% binomial limit for a 0.1% rate in 100k draws.
      expect(violations).toBeLessThanOrEqual(117);
    },
  );

  it("with max=3, generates 10k words with no 4+ consonant grapheme runs", () => {
    const customConfig = {
      ...legacyEnglishConfig,
      writtenFormConstraints: {
        ...legacyEnglishConfig.writtenFormConstraints,
        policy: undefined,
        maxConsonantGraphemes: 3,
      },
    };
    const gen = createGenerator(customConfig);
    let violations = 0;
    for (let i = 0; i < 10_000; i++) {
      const word = gen.generateWord({ seed: i, morphology: false });
      if (getMaxConsonantGraphemeRun(word.written.clean) > 3) {
        violations++;
      }
    }
    expect(violations).toBe(0);
  });
});

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function getMaxConsonantGraphemeRun(word: string): number {
  const graphemeList = ["tch", "dge", "ch", "sh", "th", "ng", "ph", "wh", "ck"];
  const tokens = tokenizeGraphemes(word.toLowerCase(), graphemeList);
  const vowels = new Set(["a", "e", "i", "o", "u", "y"]);
  let max = 0;
  let run = 0;
  for (const token of tokens) {
    let isVowel = false;
    for (const ch of token) {
      if (vowels.has(ch)) {
        isVowel = true;
        break;
      }
    }
    if (!isVowel) {
      run++;
      if (run > max) max = run;
    } else {
      run = 0;
    }
  }
  return max;
}

function getMaxConsonantLetterRun(word: string): number {
  const vowels = new Set(["a", "e", "i", "o", "u", "y"]);
  let max = 0;
  let run = 0;
  for (const ch of word.toLowerCase()) {
    if (!vowels.has(ch)) {
      run++;
      if (run > max) max = run;
    } else {
      run = 0;
    }
  }
  return max;
}

// ---------------------------------------------------------------------------
// filterByPosition
// ---------------------------------------------------------------------------

describe("filterByPosition", () => {
  const makeGrapheme = (
    overrides: Partial<import("../types").Grapheme> = {},
  ): import("../types").Grapheme => ({
    phoneme: "test",
    form: "x",
    frequency: 10,
    startWord: 5,
    midWord: 5,
    endWord: 5,
    ...overrides,
  });

  it("preserves explicit position bans when every candidate is excluded", () => {
    const candidates = [
      makeGrapheme({ form: "igh", midWord: 0 }),
      makeGrapheme({ form: "ough", midWord: 0 }),
    ];
    const result = filterByPosition(candidates, false, false, false);
    expect(result).toEqual([]);
  });

  it("returns candidates with midWord > 0 when mid-word", () => {
    const candidates = [
      makeGrapheme({ form: "igh", midWord: 0 }),
      makeGrapheme({ form: "i", midWord: 5 }),
    ];
    const result = filterByPosition(candidates, false, false, false);
    expect(result).toHaveLength(1);
    expect(result[0].form).toBe("i");
  });

  it("does not filter by midWord at start of word", () => {
    const candidates = [makeGrapheme({ form: "a", midWord: 0, startWord: 5 })];
    const result = filterByPosition(candidates, false, true, false);
    expect(result).toHaveLength(1);
  });

  it("does not filter by midWord at end of word", () => {
    const candidates = [makeGrapheme({ form: "a", midWord: 0, endWord: 5 })];
    const result = filterByPosition(candidates, false, false, true);
    expect(result).toHaveLength(1);
  });

  it("tier 2 excludes explicit startWord: 0 at start position", () => {
    const candidates = [
      makeGrapheme({ form: "ck", startWord: 0, midWord: 5, endWord: 5 }),
      makeGrapheme({ form: "k", startWord: undefined, midWord: 5, endWord: 5 }),
    ];
    const result = filterByPosition(candidates, false, true, false);
    expect(result).toHaveLength(1);
    expect(result[0].form).toBe("k");
  });

  it("tier 2 excludes explicit endWord: 0 at end position", () => {
    const candidates = [
      makeGrapheme({ form: "wh", endWord: 0, startWord: 5, midWord: 5 }),
      makeGrapheme({ form: "w", endWord: 5, startWord: 5, midWord: 5 }),
    ];
    const result = filterByPosition(candidates, false, false, true);
    expect(result).toHaveLength(1);
    expect(result[0].form).toBe("w");
  });

  it("tier 1 prefers graphemes with positive position values over undefined", () => {
    const candidates = [
      makeGrapheme({ form: "a", startWord: 10 }),
      makeGrapheme({ form: "b", startWord: undefined }),
    ];
    const result = filterByPosition(candidates, false, true, false);
    // Both pass tier 1 (positive or undefined)
    expect(result).toHaveLength(2);
  });

  it("tier 2 relaxed fallback keeps undefined when strict fails", () => {
    // All have startWord undefined (pass tier 1 for startWord) but midWord: 0
    // At mid-word: tier 1 requires midWord > 0 or undefined
    const candidates = [
      makeGrapheme({ form: "a", midWord: undefined }),
      makeGrapheme({ form: "b", midWord: 3 }),
    ];
    // Both pass tier 1 at mid-word position
    const result = filterByPosition(candidates, false, false, false);
    expect(result).toHaveLength(2);
  });
});

describe("normalizeGraphemeCondition", () => {
  it("merges alias conditions with explicit condition fields", () => {
    const aliases: Record<string, Omit<GraphemeCondition, "alias">> = {
      bareSyllableNucleus: {
        syllableShape: { onset: "empty", coda: "empty" },
        wordPosition: ["initial", "final"],
      },
    };
    const condition: GraphemeCondition = {
      alias: "bareSyllableNucleus",
      wordPosition: ["final"],
      syllableShape: { onset: "nonEmpty" },
    };
    const normalized = normalizeGraphemeCondition(condition, aliases, "eye");
    expect(normalized).toEqual({
      wordPosition: ["final"],
      syllableShape: { onset: "nonEmpty", coda: "empty" },
    });
  });

  it("throws on unknown condition alias", () => {
    const condition: GraphemeCondition = { alias: "missingAlias" };
    expect(() => normalizeGraphemeCondition(condition, {}, "eye")).toThrow(
      /Unknown grapheme condition alias/,
    );
  });
});

describe("grapheme condition alias wiring", () => {
  it("fails fast when a grapheme references an unknown alias", () => {
    const brokenConfig = {
      ...legacyEnglishConfig,
      graphemeConditionAliases: undefined,
    };
    expect(() => createGenerator(brokenConfig)).toThrow(
      /Unknown grapheme condition alias/,
    );
  });
});

// ---------------------------------------------------------------------------
// Monosyllable position weight selection
// ---------------------------------------------------------------------------

describe("monosyllable position weight selection", () => {
  it("requires isolated licensing for a syllable-scoped grapheme banned at the start", () => {
    const grapheme = {
      phoneme: "test",
      form: "xe",
      frequency: 1,
      startWord: 0,
      midWord: 10,
      endWord: 10,
      positionScope: "syllable" as const,
    };
    expect(filterByPosition([grapheme], false, true, true)).toEqual([]);
    expect(filterByPosition([grapheme], false, false, true)).toEqual([
      grapheme,
    ]);
    const isolated = { ...grapheme, isolatedSyllableWeight: 10 };
    expect(filterByPosition([isolated], false, true, true)).toEqual([isolated]);
  });

  it("uses literal segment positions for consonants in monosyllables", () => {
    const words = generateWords(2000, {
      seed: 789,
      morphology: false,
      syllableCount: 1,
      trace: true,
    });
    let codas = 0;
    for (const word of words) {
      const choices = word.trace!.graphemeSelections;
      for (const choice of choices) {
        if (choice.position !== "coda") continue;
        codas++;
        expect(choice.selection?.positionScope).toBe(
          choice.selected === "ck" ? "syllable" : "segment",
        );
        expect(choice.selection?.segmentPosition).toBe(
          choice.index === choices.length - 1 ? "final" : "medial",
        );
        expect(
          choice.weights.every(
            ([, weight]) => weight > 0 && Number.isFinite(weight),
          ),
        ).toBe(true);
      }
    }
    expect(codas).toBeGreaterThan(1000);
  });
});

// ---------------------------------------------------------------------------
// Syllable-based position filtering integration
// ---------------------------------------------------------------------------

describe("syllable-based position filtering", () => {
  it("\"igh\" only appears in the final syllable (10k words)", () => {
    const words = generateWords(10000, { seed: 42, morphology: false });
    let violations = 0;

    for (const w of words) {
      const hyph = w.written.hyphenated.toLowerCase();
      const syllableParts = hyph.split("&shy;");

      // Check if "igh" appears in any non-final syllable
      for (let si = 0; si < syllableParts.length - 1; si++) {
        if (syllableParts[si].includes("igh")) {
          violations++;
        }
      }
    }

    console.log(`  igh in non-final syllable: ${violations}/10000`);
    expect(violations).toBeLessThanOrEqual(5);
  });

  it("\"wh\" only appears in the first syllable (10k words)", () => {
    const words = generateWords(10000, { seed: 42, morphology: false });
    let violations = 0;

    for (const w of words) {
      const hyph = w.written.hyphenated.toLowerCase();
      const syllableParts = hyph.split("&shy;");

      // Check if "wh" appears in any non-first syllable
      for (let si = 1; si < syllableParts.length; si++) {
        if (syllableParts[si].includes("wh")) {
          violations++;
        }
      }
    }

    console.log(`  wh in non-first syllable: ${violations}/10000`);
    expect(violations).toBeLessThanOrEqual(5);
  });

  it("does not produce impossible onset clusters with \"wh\" (twh/swh/cwh/quh)", () => {
    const words = generateWords(10000, { seed: 254, morphology: false });
    let violations = 0;

    for (const w of words) {
      const clean = w.written.clean.toLowerCase();
      if (/(twh|swh|cwh|quh)/.test(clean)) {
        violations++;
      }
    }

    console.log(`  impossible wh onset clusters: ${violations}/10000`);
    expect(violations).toBe(0);
  });

  it("\"ight\" or \"ought\" mid-word rate < 0.1% in 10k words", () => {
    const words = generateWords(10000, { seed: 42, morphology: false });
    let midWordCount = 0;

    for (const w of words) {
      const written = w.written.clean.toLowerCase();
      for (const pattern of ["ight", "ought"]) {
        let idx = written.indexOf(pattern);
        while (idx !== -1) {
          if (idx + pattern.length < written.length) {
            midWordCount++;
          }
          idx = written.indexOf(pattern, idx + 1);
        }
      }
    }

    const rate = (midWordCount / words.length) * 100;
    console.log(
      `  ight/ought mid-word: ${midWordCount}/10000 (${rate.toFixed(2)}%)`,
    );
    expect(rate).toBeLessThan(0.1);
  });

  it("startWord: 0 graphemes do not appear in the first syllable (10k words)", () => {
    // Verify that graphemes banned from word-start don't appear in the first syllable
    // We check "ck" which typically has startWord: 0
    const words = generateWords(10000, { seed: 42, morphology: false });
    let violations = 0;

    for (const w of words) {
      // "ck" has startWord/onset: 0 — it should never START a word.
      // It's fine in the coda of any syllable (including the first).
      const word = w.written.clean.toLowerCase();
      if (word.startsWith("ck")) {
        violations++;
      }
    }

    console.log(`  words starting with ck: ${violations}/10000`);
    expect(violations).toBe(0);
  });

  // Judge "eye" by the traced grapheme choice, not by letters: "ey" + "ed" (as in
  // "obeyed") also spells e-y-e without selecting the "eye" grapheme.
  function eyeSelections(seed: number) {
    const words = generateWords(50000, {
      seed,
      morphology: false,
      trace: true,
    });
    return words.flatMap((word) => {
      const selections = word.trace!.graphemeSelections;
      return selections
        .filter((choice) => choice.selected === "eye")
        .map((choice) => ({
          syllableIndex: choice.syllableIndex,
          syllableCount: word.syllables.length,
          hasMargin: selections.some(
            (other) =>
              other.syllableIndex === choice.syllableIndex &&
              (other.position === "onset" || other.position === "coda") &&
              other.emitted !== "",
          ),
        }));
    });
  }

  it("\"eye\" is selected only for a bare syllable nucleus (50k words)", () => {
    const eyes = eyeSelections(175);
    expect(eyes.length).toBeGreaterThan(0);
    expect(eyes.filter((eye) => eye.hasMargin)).toEqual([]);
  });

  it("\"eye\" is not selected in medial syllables (50k words)", () => {
    const eyes = eyeSelections(27175);
    expect(eyes.length).toBeGreaterThan(0);
    expect(
      eyes.filter(
        (eye) =>
          eye.syllableIndex > 0 && eye.syllableIndex < eye.syllableCount - 1,
      ),
    ).toEqual([]);
  });

  it("other /aɪ/ spellings still appear alongside \"eye\" (50k words)", () => {
    const words = generateWords(50000, { seed: 98175, morphology: false });
    let eyeWords = 0;
    let nonEyeAiWords = 0;

    for (const w of words) {
      const clean = w.written.clean.toLowerCase();
      if (clean.includes("eye")) {
        eyeWords++;
      } else if (
        /(igh|ie|ai|is|ye|y|i)/.test(clean) &&
        w.syllables.some((s) => s.nucleus.some((p) => p.sound === "aɪ"))
      ) {
        nonEyeAiWords++;
      }
    }

    console.log(`  eye words: ${eyeWords}/50000`);
    console.log(`  non-eye /aɪ/ words: ${nonEyeAiWords}/50000`);
    expect(eyeWords).toBeGreaterThan(0);
    expect(nonEyeAiWords).toBeGreaterThan(0);
  });
});

// ---------------------------------------------------------------------------
// applySilentE
// ---------------------------------------------------------------------------

describe("applySilentE", () => {
  // Helper to build a minimal phoneme
  function ph(sound: string, extras: Partial<Phoneme> = {}): Phoneme {
    return {
      sound,
      voiced: false,
      mannerOfArticulation: "stop",
      placeOfArticulation: "alveolar",
      startWord: 1,
      midWord: 1,
      endWord: 1,
      ...extras,
    };
  }

  const lookup = new Map([
    ["eɪ", [{ from: "ai", to: "a" }]],
    [
      "i:",
      [
        { from: "ee", to: "e" },
        { from: "ea", to: "e" },
      ],
    ],
    [
      "aɪ",
      [
        { from: "igh", to: "i" },
        { from: "ie", to: "i" },
      ],
    ],
    ["o", [{ from: "oa", to: "o" }]],
    [
      "u",
      [
        { from: "oo", to: "u" },
        { from: "ue", to: "u" },
      ],
    ],
  ]);
  const excluded = new Set(["w", "j", "h"]);

  it("converts \"maik\" to \"make\" for /eɪk/", () => {
    const clean = ["maik"];
    const hyph = ["maik"];
    const syllables = [
      { onset: [ph("m")], nucleus: [ph("eɪ")], coda: [ph("k")] },
    ];
    applySilentE(
      clean,
      hyph,
      syllables,
      ["ai"],
      lookup,
      excluded,
      100,
      () => 0,
    );
    expect(clean[0]).toBe("make");
  });

  it("converts \"hoap\" to \"hope\" for /oʊp/ with nucleus \"oa\"", () => {
    const clean = ["hoap"];
    const hyph = ["hoap"];
    const syllables = [
      { onset: [ph("h")], nucleus: [ph("o")], coda: [ph("p")] },
    ];
    applySilentE(
      clean,
      hyph,
      syllables,
      ["oa"],
      lookup,
      excluded,
      100,
      () => 0,
    );
    expect(clean[0]).toBe("hope");
  });

  it("converts \"tighm\" to \"time\" for /aɪm/ with nucleus \"igh\"", () => {
    const clean = ["tighm"];
    const hyph = ["tighm"];
    const syllables = [
      { onset: [ph("t")], nucleus: [ph("aɪ")], coda: [ph("m")] },
    ];
    applySilentE(
      clean,
      hyph,
      syllables,
      ["igh"],
      lookup,
      excluded,
      100,
      () => 0,
    );
    expect(clean[0]).toBe("time");
  });

  it("applies when coda has 2 consonants (e.g. \"nce\", \"nge\")", () => {
    const clean = ["maiks"];
    const hyph = ["maiks"];
    const syllables = [
      { onset: [ph("m")], nucleus: [ph("eɪ")], coda: [ph("k"), ph("s")] },
    ];
    applySilentE(
      clean,
      hyph,
      syllables,
      ["ai"],
      lookup,
      excluded,
      100,
      () => 0,
    );
    expect(clean[0]).toBe("makse");
  });

  it("does not apply when coda has 3+ consonants", () => {
    const clean = ["maikst"];
    const hyph = ["maikst"];
    const syllables = [
      {
        onset: [ph("m")],
        nucleus: [ph("eɪ")],
        coda: [ph("k"), ph("s"), ph("t")],
      },
    ];
    applySilentE(
      clean,
      hyph,
      syllables,
      ["ai"],
      lookup,
      excluded,
      100,
      () => 0,
    );
    expect(clean[0]).toBe("maikst");
  });

  it("does not apply when coda sound is excluded", () => {
    const clean = ["maiw"];
    const hyph = ["maiw"];
    const syllables = [
      { onset: [ph("m")], nucleus: [ph("eɪ")], coda: [ph("w")] },
    ];
    applySilentE(
      clean,
      hyph,
      syllables,
      ["ai"],
      lookup,
      excluded,
      100,
      () => 0,
    );
    expect(clean[0]).toBe("maiw");
  });

  it("respects probability (rand >= threshold → no change)", () => {
    // Use a polysyllabic word to avoid monosyllable probability boost
    const clean = ["ba", "maik"];
    const hyph = ["ba", "&shy;", "maik"];
    const syllables = [
      { onset: [ph("b")], nucleus: [ph("ə")], coda: [] },
      { onset: [ph("m")], nucleus: [ph("eɪ")], coda: [ph("k")] },
    ];
    applySilentE(
      clean,
      hyph,
      syllables,
      ["a", "ai"],
      lookup,
      excluded,
      50,
      () => 0.99,
    );
    expect(clean[1]).toBe("maik");
  });

  it("applies only to last syllable in multi-syllable words", () => {
    const clean = ["bai", "seek"];
    const hyph = ["bai", "&shy;", "seek"];
    const syllables = [
      { onset: [ph("b")], nucleus: [ph("eɪ")], coda: [] },
      { onset: [ph("s")], nucleus: [ph("i:")], coda: [ph("k")] },
    ];
    applySilentE(
      clean,
      hyph,
      syllables,
      ["ai", "ee"],
      lookup,
      excluded,
      100,
      () => 0,
    );
    expect(clean[0]).toBe("bai"); // unchanged
    expect(clean[1]).toBe("seke"); // ee→e + e
  });

  it("does nothing when nucleus grapheme has no matching swap", () => {
    const clean = ["meyk"];
    const hyph = ["meyk"];
    const syllables = [
      { onset: [ph("m")], nucleus: [ph("eɪ")], coda: [ph("k")] },
    ];
    applySilentE(
      clean,
      hyph,
      syllables,
      ["ey"],
      lookup,
      excluded,
      100,
      () => 0,
    );
    expect(clean[0]).toBe("meyk"); // 'ey' not in swaps
  });
});

// ---------------------------------------------------------------------------
// appendSilentE (orthographic silent-e for short vowels)
// ---------------------------------------------------------------------------

describe("appendSilentE", () => {
  function ph(sound: string, extras: Partial<Phoneme> = {}): Phoneme {
    return {
      sound,
      voiced: false,
      mannerOfArticulation: "stop",
      placeOfArticulation: "alveolar",
      startWord: 1,
      midWord: 1,
      endWord: 1,
      ...extras,
    };
  }

  const lookup = new Map([["v", 95]]);

  it("appends \"e\" after word-final /v/ — \"giv\" → \"give\"", () => {
    const clean = ["giv"];
    const hyph = ["giv"];
    const syllables = [
      { onset: [ph("g")], nucleus: [ph("ɪ")], coda: [ph("v")] },
    ];
    appendSilentE(clean, hyph, syllables, lookup, () => 0);
    expect(clean[0]).toBe("give");
  });

  it("appends \"e\" after word-final /v/ — \"luv\" → \"luve\"", () => {
    const clean = ["luv"];
    const hyph = ["luv"];
    const syllables = [
      { onset: [ph("l")], nucleus: [ph("ʌ")], coda: [ph("v")] },
    ];
    appendSilentE(clean, hyph, syllables, lookup, () => 0);
    expect(clean[0]).toBe("luve");
  });

  it("does not double-append when word already ends in \"e\" (magic-e fired)", () => {
    const clean = ["lave"];
    const hyph = ["lave"];
    const syllables = [
      { onset: [ph("l")], nucleus: [ph("eɪ")], coda: [ph("v")] },
    ];
    appendSilentE(clean, hyph, syllables, lookup, () => 0);
    expect(clean[0]).toBe("lave"); // unchanged
  });

  it("does not apply to sounds not in the lookup", () => {
    const clean = ["gib"];
    const hyph = ["gib"];
    const syllables = [
      { onset: [ph("g")], nucleus: [ph("ɪ")], coda: [ph("b")] },
    ];
    appendSilentE(clean, hyph, syllables, lookup, () => 0);
    expect(clean[0]).toBe("gib");
  });

  it("respects probability (rand >= threshold → no change)", () => {
    const clean = ["giv"];
    const hyph = ["giv"];
    const syllables = [
      { onset: [ph("g")], nucleus: [ph("ɪ")], coda: [ph("v")] },
    ];
    appendSilentE(clean, hyph, syllables, lookup, () => 0.99);
    expect(clean[0]).toBe("giv");
  });

  it("works on multi-syllable words (applies to last syllable)", () => {
    const clean = ["a", "bov"];
    const hyph = ["a", "&shy;", "bov"];
    const syllables = [
      { onset: [], nucleus: [ph("ə")], coda: [] },
      { onset: [ph("b")], nucleus: [ph("ʌ")], coda: [ph("v")] },
    ];
    appendSilentE(clean, hyph, syllables, lookup, () => 0);
    expect(clean[1]).toBe("bove");
  });

  it("does not apply when coda is empty", () => {
    const clean = ["ba"];
    const hyph = ["ba"];
    const syllables = [{ onset: [ph("b")], nucleus: [ph("æ")], coda: [] }];
    appendSilentE(clean, hyph, syllables, lookup, () => 0);
    expect(clean[0]).toBe("ba");
  });
});

// ---------------------------------------------------------------------------
// Silent-e integration
// ---------------------------------------------------------------------------

describe("silent-e integration", () => {
  it("produces some silent-e words in 10k generated words", () => {
    const gen = createGenerator(legacyEnglishConfig);
    // Pattern: word ends in consonant + 'e', with a single vowel letter before the consonant
    // e.g., "...aCe" where C is a consonant
    const silentEPattern = /[aeiou][bcdfghjklmnpqrstvwxyz]e$/;
    let silentECount = 0;
    const total = 10000;

    for (let i = 0; i < total; i++) {
      const word = gen.generateWord({ seed: i, morphology: false });
      if (silentEPattern.test(word.written.clean)) {
        silentECount++;
      }
    }

    // With 35% probability on eligible words, we should see at least some
    expect(silentECount).toBeGreaterThan(0);
    // Log for visibility
    console.log(
      `  Silent-e words: ${silentECount}/${total} (${(
        (silentECount / total) *
        100
      ).toFixed(1)}%)`,
    );
  });

  // ---------------------------------------------------------------------------
  // Y consonant/vowel counting (#63)
  // ---------------------------------------------------------------------------

  it("treats Y before a vowel as consonant in consonant pileup repair", () => {
    // "yat" → Y is before 'a' (vowel), so Y is consonantal → only 1 consonant letter before the vowel
    // This should NOT be flagged as a consonant pileup
    const parts = ["yat"];
    const hyph = ["yat"];
    repairConsonantLetters(parts, hyph, 3);
    expect(parts[0]).toBe("yat");
  });

  it("treats Y not before a vowel as vowel in consonant pileup repair", () => {
    // "gym" → Y is between g and m, not before a vowel → Y is a vowel
    // g-y-m = consonant-vowel-consonant, no pileup
    const parts = ["gym"];
    const hyph = ["gym"];
    repairConsonantLetters(parts, hyph, 3);
    expect(parts[0]).toBe("gym");
  });

  // -----------------------------------------------------------------------
  // Consonant doubling: Issue #14
  // -----------------------------------------------------------------------

  it("produces \"ck\" (not \"kk\") when k doubles after lax vowel", () => {
    const gen = createGenerator(legacyEnglishConfig);
    let ckCount = 0;
    let kkCount = 0;
    const total = 10000;

    for (let i = 0; i < total; i++) {
      const word = gen.generateWord({ seed: i, morphology: false });
      const clean = word.written.clean.toLowerCase();
      if (clean.includes("ck")) ckCount++;
      if (clean.includes("kk")) kkCount++;
    }

    console.log(
      `  ck occurrences: ${ckCount}/${total}, kk occurrences: ${kkCount}/${total}`,
    );
    expect(kkCount).toBe(0);
    expect(ckCount).toBeGreaterThan(0);
  });

  it("configures zero unstressed doubling probability", () => {
    expect(legacyEnglishConfig.doubling?.unstressedModifier).toBe(0);
  });

  it("never doubles b, d, g word-finally via doubling system", () => {
    // Note: a few "gg" endings may appear from the dʒ→"gg" grapheme (not from doubling).
    // We check that b and d never produce doubled forms word-finally,
    // and that gg is very rare (only from the grapheme, not doubling).
    const gen = createGenerator(legacyEnglishConfig);
    let finalBB = 0;
    let finalDD = 0;
    let finalGG = 0;
    const total = 10000;

    for (let i = 0; i < total; i++) {
      const word = gen.generateWord({ seed: i, morphology: false });
      const clean = word.written.clean.toLowerCase();
      if (clean.endsWith("bb")) finalBB++;
      if (clean.endsWith("dd")) finalDD++;
      if (clean.endsWith("gg")) finalGG++;
    }

    console.log(`  Word-final bb: ${finalBB}, dd: ${finalDD}, gg: ${finalGG}`);
    expect(finalBB).toBe(0);
    expect(finalDD).toBe(0);
    // gg may appear from dʒ→"gg" grapheme (endWord:0, but fallback selection);
    // neverDoubleFinal prevents doubling-sourced gg. Allow up to 10 from grapheme.
    expect(finalGG).toBeLessThan(15);
  });

  it("ck counts toward maxPerWord doubling limit", () => {
    const gen = createGenerator(legacyEnglishConfig);
    let violations = 0;
    const total = 10000;
    const doublePattern = /([bcdfglmnprst])\1/;

    for (let i = 0; i < total; i++) {
      const word = gen.generateWord({ seed: i, morphology: false });
      const clean = word.written.clean.toLowerCase();
      if (clean.includes("ck") && doublePattern.test(clean)) {
        violations++;
      }
    }

    console.log(
      `  Words with both ck and another double: ${violations}/${total}`,
    );
    expect(violations).toBeLessThanOrEqual(5);
  });

  it("very few words end in bare \"v\" in 10k generated words", () => {
    const gen = createGenerator(legacyEnglishConfig);
    let bareV = 0;
    let totalEndingV = 0;
    const total = 10000;

    for (let i = 0; i < total; i++) {
      const word = gen.generateWord({ seed: i, morphology: false });
      const clean = word.written.clean.toLowerCase();
      if (clean.endsWith("v")) bareV++;
      if (clean.endsWith("v") || clean.endsWith("ve")) totalEndingV++;
    }

    console.log(
      `  Bare 'v' endings: ${bareV}/${total}, total v/ve endings: ${totalEndingV}/${total}`,
    );
    expect(totalEndingV).toBeGreaterThan(0);
    expect(bareV / totalEndingV).toBeLessThan(0.1);
  });
});

describe("nucleus-ends-consonant-letter doubling suppression", () => {
  it("does not produce doubled consonants after rhotic vowel graphemes (er/or/ur + ss/ll/ff)", () => {
    const gen = createGenerator(legacyEnglishConfig);
    let violations = 0;
    const total = 10000;
    const rhoticDoubled = /[rlnm](ss|ll|ff|tt|pp|bb)/;

    for (let i = 0; i < total; i++) {
      const word = gen.generateWord({ seed: i, morphology: false });
      const clean = word.written.clean.toLowerCase();
      if (rhoticDoubled.test(clean)) violations++;
    }

    // Before fix: ~1.1% of words. After: ~0.1% (residual ngg from /dʒ/→"gg").
    // Allow up to 0.5% as a generous gate.
    console.log(
      `  Sonorant+doubled: ${violations}/${total} (${(
        (violations / total) *
        100
      ).toFixed(2)}%)`,
    );
    expect(violations / total).toBeLessThan(0.005);
  });

  it("still produces doubled consonants after regular vowel graphemes (a/e/i/o/u)", () => {
    const gen = createGenerator(legacyEnglishConfig);
    let doubled = 0;
    const total = 10000;
    const vowelDoubled = /[aeiouy](ss|ll|ff|tt|pp|bb|dd|gg|mm|nn|rr|zz)/;

    for (let i = 0; i < total; i++) {
      const word = gen.generateWord({ seed: i, morphology: false });
      const clean = word.written.clean.toLowerCase();
      if (vowelDoubled.test(clean)) doubled++;
    }

    // Doubling should still fire after regular vowel letters.
    console.log(
      `  Vowel+doubled: ${doubled}/${total} (${(
        (doubled / total) *
        100
      ).toFixed(1)}%)`,
    );
    expect(doubled).toBeGreaterThan(100);
  });
});
