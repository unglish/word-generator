import { expect, it } from "vitest";
import { createGenerator, englishConfig, generateWord } from "../index.js";
import { verifyBaseSpellingEvidence } from "./spelling-evidence.js";
import { matchesEnding } from "./selected-ending.js";
import { searchSeeds } from "../test-support/find-example.js";
import type { Word, WordGenerationOptions } from "../types.js";

const { unstressedRootRespelling: rule, ...pronunciation } = englishConfig.pronunciation;
const control = createGenerator({ ...englishConfig, pronunciation });

const respellable = (word: Word) => matchesEnding(word.lexical!.root, rule!)
  && rule!.spellings.some(end => word.written.clean.endsWith(end))
  && !rule!.protectedEndings.some(end => word.written.clean.endsWith(end));

it.each([
  [938003788, "pepintercsed", "pepintexed", "ɛ"],
  [938041648, "wailercs", "wailex", "ɛ"],
  [948050807, "fandercses", "fandexes", "ɛ"],
] as const)("replays the accepted winner with a shorter root at %i", (seed, old, revised, vowel) => {
  const { before, word } = expectReplayedWinner({ seed }, vowel);
  expect(before.written.clean).toBe(old);
  expect(word.written.clean).toBe(revised);
});

it("replays the accepted winner when the new vowel reduces to /ɪ/ in speech", () => {
  const options = searchSeeds({ property: "a replayed root ending reduced to /ɪ/", limit: 60_000, firstSeed: 938000000 }, seed => {
    const options = { seed, syllableCount: 2 };
    const before = control.generateWord(options);
    if (!matchesEnding(before.lexical!.root, rule!)) return undefined;
    const at = before.lexical!.rootSyllableStart + before.lexical!.root.length - 1;
    return generateWord(options).syllables[at].nucleus[0].sound === "ɪ" ? options : undefined;
  });
  const { before, word } = expectReplayedWinner(options, "ɪ");
  expect(rule!.spellings.map(end => before.written.clean.replace(end, rule!.replacement))).toContain(word.written.clean);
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
  const word = generateWord({ seed: 938003788, trace: true });
  expect(word.trace!.selection!.proposedLengths).toEqual([
    { syllables: 3, phonemes: 9, letters: 11, count: 1 },
    { syllables: 3, phonemes: 9, letters: 8, count: 1 },
  ]);
});

it("preserves the complete original word and trace when the shorter spelling would change its letter score", () => {
  const options = searchSeeds({ property: "an accepted respellable root off the letter-length peak", limit: 60_000, firstSeed: 938000000 }, seed => {
    const options = { seed, morphology: false, syllableCount: 2 };
    if (!respellable(control.generateWord(options))) return undefined;
    const { acceptedBy, selected } = control.generateWord({ ...options, trace: true }).trace!.selection!;
    return acceptedBy && selected.score.letterPenalty > 0 ? options : undefined;
  });
  expect(generateWord({ ...options, trace: true })).toEqual(control.generateWord({ ...options, trace: true }));
});

it.each([
  [938091450, "elallercs"], // fallback
  [948000589, "colworks"],
  [948035292, "lanolworks"],
  [948000403, "ignarks"], // root /ɚk/ followed by plural -s
] as const)("preserves the complete original word and trace at %i", (seed, spelling) => {
  const word = generateWord({ seed, trace: true });
  expect(word.written.clean).toBe(spelling);
  expect(word).toEqual(control.generateWord({ seed, trace: true }));
});

it("keeps genuine plurals separate from a lexical /ks/ coda", () => {
  const word = generateWord({ seed: 948000403, trace: true });
  expect(word.lexical!.root.at(-1)!.coda.map(p => p.sound)).toEqual(["k"]);
  expect(word.trace!.morphology!.suffix).toBe("s");
});

it("only changes the expected bare root in a fixed sample", () => {
  const changes: number[] = [];
  for (let seed = 949010000; seed < 949011000; seed++) {
    const options = { seed, morphology: false, trace: true };
    const before = control.generateWord(options);
    const after = generateWord(options);
    expect(after.trace!.selection!.selected.score).toEqual(before.trace!.selection!.selected.score);
    expect(after.trace!.selection!.selectedAttempt).toBe(before.trace!.selection!.selectedAttempt);
    if (after.written.clean !== before.written.clean) changes.push(seed);
  }
  expect(changes).toEqual([949010642]);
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
