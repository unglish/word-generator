import { expect, it } from "vitest";
import { createGenerator, createSeededRng, englishConfig } from "../index.js";
import { findExample, searchSeeds } from "../test-support/find-example.js";
import { withPhonemeWeights } from "../test-support/phoneme-weights.js";
import { ruleStress } from "../test-support/rule-stress.js";
import type { Syllable, Word } from "../types.js";
import { matchesEnding } from "./selected-ending.js";
import { verifyBaseSpellingEvidence } from "./spelling-evidence.js";

const { unstressedRootEnding, ...pronunciation } = englishConfig.pronunciation;
const otRuleStress = ruleStress({
  type: "ot",
  otConfig: {
    constraints: [
      { name: "WSP", weight: 3 },
      { name: "ALIGN-LEFT", weight: 6.5 },
      { name: "ALIGN-RIGHT", weight: 1 },
      { name: "NONFINALITY", weight: 12, nucleusWeightAdjustments: { "ɚ": 5.5 } },
      { name: "NONINITIAL", weight: 8.5 },
    ],
    noise: 4,
  },
});
// ST4 stress-keyed tables emit 0 unstressed final /i:k/ in 100k default words (#640 ST4;
// deletion is tracked in ST5). Run the ending-replay contract under rule-based stress.
const stressedEnglish = { ...englishConfig, pronunciation: { ...englishConfig.pronunciation, stress: otRuleStress } };
const control = createGenerator({ ...englishConfig, pronunciation: { ...pronunciation, stress: otRuleStress } });
const reading = createGenerator(stressedEnglish);
const english = [control, reading] as const;

const hasShortI = (syllable?: Syllable) => !!syllable?.nucleus.some(p => p.sound === "ɪ");
function finalRootVowel(word: Word): string | undefined {
  const root = word.lexical!.root;
  const last = root.at(-1)!;
  if (root.length < 2 || last.stress || last.nucleus.length !== 1 || last.coda.length !== 1
    || last.coda[0].sound !== "k") return undefined;
  return last.nucleus[0].sound;
}
const spelledIc = (word: Word) => finalRootVowel(word) === "i:" && word.trace!.baseSpelling!.surface.endsWith("ic");
const rootEnd = (word: Word) => word.lexical!.rootSyllableStart + word.lexical!.root.length - 1;
const reducedBeforeEnding = (word: Word) => spelledIc(word)
  && hasShortI(word.syllables[rootEnd(word) - 1]) && !hasShortI(word.lexical!.root.at(-2));

type Template = "bare" | "suffixed" | "prefixed" | "both";

/** English, or English with every word built on one template so a rare template is common. */
function readingGenerators(template: Template) {
  if (template === "bare" || template === "suffixed") return english;
  const templateWeights = { bare: 0, suffixed: 0, prefixed: 0, both: 0, [template]: 1 };
  const config = { ...stressedEnglish, morphology: { ...englishConfig.morphology!, templateWeights } };
  return [createGenerator({ ...config, pronunciation: { ...pronunciation, stress: otRuleStress } }), createGenerator(config)] as const;
}

function findReading(template: Template) {
  const [original, reading] = readingGenerators(template);
  return searchSeeds({ property: `a ${template} root whose final unstressed /i:k/ is read short`, limit: 20_000 }, seed => {
    const before = original.generateWord({ seed, trace: true });
    if (before.trace!.morphology?.template !== template || finalRootVowel(before) !== "i:") return undefined;
    const word = reading.generateWord({ seed, trace: true });
    return word.pronunciation === before.pronunciation ? undefined : { seed, word, original: before };
  });
}

it.each(["bare", "suffixed", "prefixed", "both"] as const)("changes only the unstressed root vowel in a %s word", template => {
  const { seed, word, original } = findReading(template);
  const [, reading] = readingGenerators(template);
  expect(word.written).toEqual(original.written);
  expect(original.pronunciation).toBe(word.pronunciation.replace(/ɪk(?!.*ɪk)/u, "i:k"));
  expect(word.trace!.selection).toEqual(original.trace!.selection);
  expect(word.trace!.morphology).toEqual(original.trace!.morphology);
  const lexical = word.lexical!;
  const index = lexical.rootSyllableStart + lexical.root.length - 1;
  for (const syllable of [lexical.root.at(-1)!, lexical.syllables[index], word.syllables[index]]) {
    expect(syllable.nucleus[0].sound).toBe("ɪ");
    expect(syllable.stress).toBeUndefined();
  }
  const stage = word.trace!.stages.find(s => s.name === "readUnstressedEnding")!;
  expect(stage.before.at(-1)!.nucleus).toEqual(["i:"]);
  expect(stage.after.at(-1)!.nucleus).toEqual(["ɪ"]);
  expect(word.trace!.graphemeSelections.at(-2)!.phoneme).toBe("ɪ");
  expect(word.trace!.repairs).toContainEqual(expect.objectContaining({
    rule: "readUnstressedEnding", before: "i:", after: "ɪ",
  }));
  verifyBaseSpellingEvidence(word.trace!.baseSpelling!, englishConfig);
  const plain = { ...word };
  delete plain.trace;
  expect(plain).toEqual(reading.generateWord({ seed }));
});

it("preserves the entire original trace when declining an accepted root", () => {
  // For example, the alternative would respell the root.
  const { seed, word } = searchSeeds({ property: "an accepted -ic root whose reading is declined", limit: 10_000 }, seed => {
    const word = control.generateWord({ seed, trace: true });
    const declined = word.trace!.selection!.status === "accepted" && !reducedBeforeEnding(word)
      && matchesEnding(word.lexical!.root, unstressedRootEnding!) && spelledIc(word)
      && reading.generateWord({ seed }).pronunciation === word.pronunciation;
    return declined ? { seed, word } : undefined;
  });
  expect(reading.generateWord({ seed, trace: true })).toEqual(word);
});

it("preserves the entire original trace when declining a fallback root", () => {
  // Three-syllable letter targets no root can meet, so every root falls back.
  const unreachable: [number, number, number, number] = [1000, 1000, 1000, 1000];
  const syllableStructure = { ...englishConfig.syllableStructure,
    letterLengthTargets: { ...englishConfig.syllableStructure.letterLengthTargets, 3: unreachable } };
  const fallbackControl = createGenerator({ ...englishConfig, syllableStructure, pronunciation: { ...pronunciation, stress: otRuleStress } });
  const fallbackEnglish = createGenerator({ ...stressedEnglish, syllableStructure });
  const { options, word } = findExample(word => matchesEnding(word.lexical!.root, unstressedRootEnding!) && spelledIc(word), {
    generator: fallbackControl, options: { syllableCount: 3, morphology: false },
    property: "a fallback root whose final unstressed /i:k/ is spelled ic", limit: 8_000,
  });
  expect(word.trace!.selection!.status).toBe("fallback");
  expect(fallbackEnglish.generateWord(options)).toEqual(word);
});

const boostedVowels = withPhonemeWeights(stressedEnglish, phoneme =>
  ["i:", "ɛ", "ɪ"].includes(phoneme.sound) ? { ...phoneme, nucleus: (phoneme.nucleus ?? 1) * 15 } : phoneme);
const boostedRuled = [
  createGenerator({ ...boostedVowels, rootEngine: "legacy-weighted", pronunciation: { ...pronunciation, stress: otRuleStress } }),
  createGenerator({ ...boostedVowels, rootEngine: "legacy-weighted" }),
] as const;

// The reductions are rare under fitted stress, so those rows search the rule-stress generators.
// Each search starts at a seed known to hold an example; a change to an earlier stage's draws can move it.
it.each([
  ["a different vowel spelled before -ic", 0, english, {}, (word: Word) => {
    const vowel = finalRootVowel(word);
    return !!vowel && vowel !== "i:" && vowel !== "ɪ" && word.trace!.baseSpelling!.surface.endsWith("ic");
  }],
  ["a base spelling ending in -ick", 0, english, {},
    (word: Word) => finalRootVowel(word) === "i:" && word.trace!.baseSpelling!.surface.endsWith("ick")],
  ["a suffix vowel after -ic respelled -ik", 0, english, {}, (word: Word) => {
    const base = word.trace!.baseSpelling!.surface;
    return spelledIc(word) && word.syllables[rootEnd(word) + 1]?.onset.length === 0
      && word.written.clean.includes(base.slice(0, -1) + "k");
  }],
  ["a reduced closed syllable before the ending", 0, boostedRuled, { syllableCount: 3 },
    (word: Word) => reducedBeforeEnding(word) && word.lexical!.root.at(-2)!.coda.length > 0],
  ["a reduced open syllable before the ending", 0, boostedRuled, { syllableCount: 3 },
    (word: Word) => reducedBeforeEnding(word) && !word.lexical!.root.at(-2)!.coda.length],
  ["three consecutive short vowels", 0, boostedRuled, { syllableCount: 3 },
    (word: Word) => reducedBeforeEnding(word) && hasShortI(word.syllables[rootEnd(word) - 2])],
] as const)("preserves the entire original trace when declining %s", (property, firstSeed, [baseline, generator], options, situation) => {
  const { seed, word } = findExample(situation, { generator: baseline, property, firstSeed, limit: 10_000, options });
  expect(generator.generateWord({ ...options, seed, trace: true })).toEqual(word);
});

it("uses exactly one stream key even when the selected attempt is replayed", () => {
  const { seed, word } = findReading("suffixed");
  const next = createSeededRng(seed);
  let calls = 0;
  expect(reading.generateWord({ rand: () => { calls++; return next(); } }).pronunciation).toBe(word.pronunciation);
  expect(calls).toBe(2);
});

it("respects the configured root rime ban before spelling the alternative", () => {
  const constraints = englishConfig.codaConstraints;
  const codaConstraints = {
    ...constraints,
    bannedNucleusCodaCombinations: [
      ...constraints?.bannedNucleusCodaCombinations ?? [],
      { nucleus: ["ɪ"], coda: ["k"] },
    ],
  };
  const generator = createGenerator({ ...stressedEnglish, codaConstraints });
  const { seed, word: read, original } = findReading("suffixed");
  const word = generator.generateWord({ seed, trace: true });
  expect(word.written.clean).toBe(read.written.clean);
  expect(word.pronunciation).toBe(original.pronunciation);
});

it("keeps the original attempt distribution and spellings over a deterministic sample", () => {
  expect(unstressedRootEnding?.letters).toBe("ic");
  let changes = 0;
  for (let seed = 2604000; seed < 2610000; seed++) {
    const before = control.generateWord({ seed, trace: true });
    const after = reading.generateWord({ seed, trace: true });
    expect(after.written).toEqual(before.written);
    expect(after.trace!.selection).toEqual(before.trace!.selection);
    if (after.pronunciation !== before.pronunciation) {
      changes++;
      expect(after.trace!.graphemeSelections.map(g => g.selected).join("")).toMatch(/ic$/);
      expect(after.lexical!.root.at(-1)!.nucleus[0].sound).toBe("ɪ");
    }
  }
  expect(changes).toBeGreaterThan(0);
});
