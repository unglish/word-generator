import { expect, it } from "vitest";
import { createGenerator, englishConfig } from "../index.js";
import { verifyBaseSpellingEvidence } from "./spelling-evidence.js";
import { matchesEnding } from "./selected-ending.js";
import { findExample, searchSeeds } from "../test-support/find-example.js";
import { ruleStress } from "../test-support/rule-stress.js";
import type { Word, WordGenerationOptions } from "../types.js";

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
// ST4 stress-keyed tables reduce respellUnstressedEnding to 3 in 100k default words (#640 ST4;
// deletion is tracked in ST5). Run the respelling contract under rule-based stress.
const { unstressedRootRespelling: rule, ...pronunciation } = englishConfig.pronunciation;
const ruledEnglish = { ...englishConfig, pronunciation: { ...englishConfig.pronunciation, stress: otRuleStress } };
const control = createGenerator({ ...englishConfig, pronunciation: { ...pronunciation, stress: otRuleStress } });
const reading = createGenerator(ruledEnglish);
const generateWord = reading.generateWord;

const respellable = (word: Word) => matchesEnding(word.lexical!.root, rule!)
  && rule!.spellings.some(end => word.written.clean.endsWith(end))
  && !rule!.protectedEndings.some(end => word.written.clean.endsWith(end));
const respellings = (word: Word) => rule!.spellings.map(end => word.written.clean.replace(end, rule!.replacement));

/** English without and with the respelling, scoring two-syllable roots against `band`. */
function withTwoSyllableBand(band: [number, number, number, number]) {
  const syllableStructure = { ...englishConfig.syllableStructure,
    letterLengthTargets: { ...englishConfig.syllableStructure.letterLengthTargets, 2: band } };
  return [
    createGenerator({ ...ruledEnglish, syllableStructure, pronunciation: { ...pronunciation, stress: otRuleStress } }),
    createGenerator({ ...ruledEnglish, syllableStructure }),
  ] as const;
}

/** The first two-syllable root replayed with one of `vowels` in speech, in a word whose original `situation` accepts. */
function findReplayedWinner(
  property: string, vowels: readonly string[], situation: (before: Word) => boolean, input: WordGenerationOptions = {},
) {
  return searchSeeds({ property, limit: 60_000, firstSeed: 938000000 }, seed => {
    const options = { ...input, seed, syllableCount: 2 };
    const before = control.generateWord(options);
    if (!matchesEnding(before.lexical!.root, rule!)) return undefined;
    const at = before.lexical!.rootSyllableStart + before.lexical!.root.length - 1;
    if (!vowels.includes(generateWord(options).syllables[at].nucleus[0].sound)) return undefined;
    return situation(control.generateWord({ ...options, trace: true })) ? options : undefined;
  });
}

it.each([
  ["a bare word", { morphology: false }, () => true],
  ["a suffixed word", {}, (before: Word) => before.trace!.morphology?.suffix !== undefined],
] as const)("replays the accepted winner with a shorter root in %s", (property, input, situation) => {
  const options = findReplayedWinner(`a root ending replayed with /ɛ/ in ${property}`, ["ɛ"], situation, input);
  const { before, word } = expectReplayedWinner(options, "ɛ");
  expect(respellings(before)).toContain(word.written.clean);
});

it("replays the accepted winner when the new vowel reduces to /ɪ/ in speech", () => {
  const options = findReplayedWinner("a replayed root ending reduced to /ɪ/", ["ɪ"], () => true);
  const { before, word } = expectReplayedWinner(options, "ɪ");
  expect(respellings(before)).toContain(word.written.clean);
});

function expectReplayedWinner(options: WordGenerationOptions, vowel: string) {
  const before = control.generateWord({ ...options, trace: true });
  const word = generateWord({ ...options, trace: true });
  const selection = word.trace!.selection!;
  const previous = before.trace!.selection!;
  expect(word.pronunciation).toBe(before.pronunciation.replace("ɚks", vowel + "ks"));
  expect(word.lexical!.root.at(-1)!.nucleus[0].sound).toBe("ɛ");
  expect(word.trace!.morphology?.suffix).toBe(before.trace!.morphology?.suffix);
  expect(selection.selected).toEqual({ ...previous.selected, letters: previous.selected.letters - 2 });
  expect(selection.selectedAttempt).toBe(previous.selectedAttempt);
  expect(selection.acceptedBy).toBe(previous.acceptedBy);
  expect(selection.attemptsExecuted).toBe(previous.attemptsExecuted);
  expect(selection.rejectionReasons).toEqual(previous.rejectionReasons);
  expect(word.trace!.repairs).toContainEqual(expect.objectContaining({
    rule: "respellUnstressedEnding", before: "ɚ", after: "ɛ",
  }));
  verifyBaseSpellingEvidence(word.trace!.baseSpelling!, englishConfig);
  const plain = { ...word };
  delete plain.trace;
  expect(plain).toEqual(generateWord(options));
  return { before, word };
}

it("records the shorter winner once and retains the rejected proposal", () => {
  const vowels = [rule!.target, rule!.reducedTarget];
  const options = findReplayedWinner("a replayed winner after a proposal of another phoneme count", vowels, before => {
    const { proposedLengths: [rejected, winner, ...rest], selected } = before.trace!.selection!;
    return !rest.length && winner?.count === 1 && winner.phonemes === selected.phonemes
      && winner.letters === selected.letters && rejected.phonemes !== winner.phonemes;
  });
  const [rejected, winner] = control.generateWord({ ...options, trace: true }).trace!.selection!.proposedLengths;
  expect(generateWord({ ...options, trace: true }).trace!.selection!.proposedLengths).toEqual([
    rejected, { ...winner, letters: winner.letters - 2 },
  ]);
});

it("preserves the complete original word and trace when the shorter spelling would change its letter score", () => {
  // A peak one letter above the usual respellable root leaves many accepted roots off it.
  const [offPeakControl, offPeak] = withTwoSyllableBand([4, 9, 10, 12]);
  const { options, word } = findExample(word => {
    const { acceptedBy, selected } = word.trace!.selection!;
    return respellable(word) && acceptedBy !== null && selected.score.letterPenalty > 0;
  }, {
    generator: offPeakControl, options: { morphology: false, syllableCount: 2 },
    property: "an accepted respellable root off the letter-length peak", firstSeed: 938000000, limit: 10_000,
  });
  expect(offPeak.generateWord(options)).toEqual(word);
});

it("preserves the complete original word and trace of a fallback root", () => {
  // Two-syllable letter targets no root can meet, so every root falls back.
  const [fallbackControl, fallbackEnglish] = withTwoSyllableBand([1000, 1000, 1000, 1000]);
  const { options, word } = findExample(respellable, {
    generator: fallbackControl, options: { morphology: false, syllableCount: 2 },
    property: "a respellable fallback root", limit: 3_000,
  });
  expect(word.trace!.selection!.status).toBe("fallback");
  expect(fallbackEnglish.generateWord(options)).toEqual(word);
});

const protectedEnding = (word: Word) => rule!.protectedEndings.some(end => word.written.clean.endsWith(end));
const rootErBeforePlural = (word: Word) => {
  const last = word.lexical!.root.at(-1)!;
  return word.trace!.morphology?.suffix === "s" && !last.stress && last.nucleus[0]?.sound === "ɚ"
    && rule!.spellings.some(end => word.written.clean.endsWith(end));
};
const findRootErBeforePlural = () => findExample(rootErBeforePlural, {
  generator: control, property: "a root ending in /ɚ/ before plural -s, spelled like a respellable ending",
  firstSeed: 938000000, limit: 5_000,
});

it.each([
  ["a protected ending", () => findExample(protectedEnding, {
    generator: control, options: { morphology: false, syllableCount: 2 },
    property: "a protected ending", firstSeed: 938000000, limit: 100_000,
  })],
  ["a root /ɚk/ followed by plural -s", findRootErBeforePlural],
] as const)("preserves the complete original word and trace after %s", (_, find) => {
  const { options, word } = find();
  expect(generateWord(options)).toEqual(word);
});

it("keeps genuine plurals separate from a lexical /ks/ coda", () => {
  const { word } = findRootErBeforePlural();
  expect(word.lexical!.root.at(-1)!.coda.map(p => p.sound)).toEqual(["k"]);
  expect(word.trace!.morphology!.suffix).toBe("s");
});

it("only respells a respellable bare root in a fixed sample", () => {
  const changes: number[] = [];
  for (let seed = 949010000; seed < 949011000; seed++) {
    const options = { seed, morphology: false, trace: true };
    const before = control.generateWord(options);
    const after = generateWord(options);
    expect(after.trace!.selection!.selected.score).toEqual(before.trace!.selection!.selected.score);
    expect(after.trace!.selection!.selectedAttempt).toBe(before.trace!.selection!.selectedAttempt);
    if (after.written.clean !== before.written.clean) {
      expect(respellable(before), `seed ${seed}`).toBe(true);
      expect(respellings(before)).toContain(after.written.clean);
      changes.push(seed);
    }
  }
  expect(changes).not.toHaveLength(0);
});

it.each([
  { spellings: [] }, { spellings: ["ercs", "ks"] }, { replacement: "ercs" },
  { coda: ["ɛ"] }, { reducedTarget: "k" }, { source: "ɛ" }, { protectedEndings: ["*"] },
])("rejects an invalid respelling %o", change => {
  expect(() => createGenerator({
    ...englishConfig,
    pronunciation: { ...pronunciation, unstressedRootRespelling: { ...rule!, ...change } },
  })).toThrow(/unstressedRootRespelling/);
});
