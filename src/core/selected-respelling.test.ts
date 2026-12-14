import { expect, it } from "vitest";
import { createGenerator, englishConfig, generateWord } from "../index.js";
import { verifyBaseSpellingEvidence } from "./spelling-evidence.js";

const { unstressedRootRespelling: rule, ...pronunciation } = englishConfig.pronunciation;
const control = createGenerator({ ...englishConfig, pronunciation });

it.each([
  [938003788, "pepintercsed", "pepintexed", "ɛ"],
  [938041648, "wailercs", "wailex", "ɛ"],
  [938019858, "ralvercsing", "ralvexing", "ɪ"],
  [948050807, "fandercses", "fandexes", "ɛ"],
] as const)("replays the accepted winner with a shorter root at %i", (seed, old, revised, vowel) => {
  const before = control.generateWord({ seed, trace: true });
  const word = generateWord({ seed, trace: true });
  const selection = word.trace!.selection!;
  const previous = before.trace!.selection!;
  expect(before.written.clean).toBe(old);
  expect(word.written.clean).toBe(revised);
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
  expect(plain).toEqual(generateWord({ seed }));
});

it("records the shorter winner once and retains the rejected proposal", () => {
  const word = generateWord({ seed: 938003788, trace: true });
  expect(word.trace!.selection!.proposedLengths).toEqual([
    { syllables: 3, phonemes: 9, letters: 11, count: 1 },
    { syllables: 3, phonemes: 9, letters: 8, count: 1 },
  ]);
});

it.each([
  [938024425, "spingarcs"], // shorter spelling would change acceptance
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
