// From the archive root: node --import tsx evaluation/experiments/issue-589/verification/writer-boundaries.mjs
import assert from "node:assert/strict";
import "../../../../src/core/engines/sound-first.ts";
import { createGenerator, englishConfig } from "../../../../src/index.ts";

const generator = createGenerator({
  ...englishConfig,
  rootEngine: "sound-first",
  experimentalWrittenTargeting: "respell",
});

const bareSeed = 1342;
const bare = generator.generateWord({
  seed: bareSeed, mode: "text", morphology: false, syllableCount: 1, trace: true,
});
const bareTrace = bare.trace;
const bareSelection = bareTrace.selection;
const bareAttempt = bareTrace.writtenTargeting.attempts[bareSelection.selectedAttempt];
const bareCandidate = bareAttempt.candidates[bareTrace.writtenTargeting.selectedSpelling];
const override = bareTrace.repairs.find(({ rule }) => rule === "gapSpelling:could");

assert(override);
assert.deepEqual([override.before, override.after], ["cood", "could"]);
assert.equal(bareAttempt.affixes.template, "bare");
assert.equal(bareCandidate.written, override.after);
assert.equal(bareSelection.selected.letters, 5);
assert.equal(bareSelection.acceptedBy, "exact");
assert.equal(bare.written.clean, override.after);

const affixedSeed = 707;
const affixed = generator.generateWord({
  seed: affixedSeed, mode: "lexicon", morphology: true, trace: true,
});
const affixedTrace = affixed.trace;
const affixedSelection = affixedTrace.selection;
const affixedPolicy = affixedTrace.writtenTargeting;
const affixedAttempt = affixedPolicy.attempts[affixedSelection.selectedAttempt];
const [first, replay] = affixedAttempt.candidates;
const { rootSyllableStart, prefix, suffix } = affixedAttempt.affixes;
const stress = (syllables) => syllables.map(({ stress }) => stress ?? "");
const before = stress(affixedAttempt.proposalRoot);
const after = stress(affixedAttempt.assembled.slice(
  rootSyllableStart, rootSyllableStart + affixedAttempt.root.length,
));

assert.equal(affixedSelection.selectedAttempt, 0);
assert.equal(affixedPolicy.selectedSpelling, 1);
assert.deepEqual([first.written, first.acceptedBy], ["limestose", null]);
assert.deepEqual([replay.written, replay.acceptedBy], ["limestos", "exact"]);
assert.equal(affixedSelection.selected.letters, replay.written.length);
assert.deepEqual(first.root, replay.root);
assert.deepEqual(first.assembled, replay.assembled);
assert.deepEqual(first.affixes, replay.affixes);

assert.equal(prefix.resolved.written, "out");
assert.equal(suffix.allomorphIndex, 1);
assert.deepEqual([suffix.resolved.written, suffix.resolved.phonemes], ["ed", ["d"]]);
assert.deepEqual(before, ["ˈ", ""]);
assert.deepEqual(after, ["ˌ", ""]);
const assembly = affixedTrace.stages.find(({ name }) => name === "repairFinalStressedNuclei");
assert.deepEqual(assembly.after, replay.assembled);
assert.deepEqual(stress(affixed.lexical.syllables), ["ˈ", "ˌ", ""]);
assert.deepEqual(affixedTrace.morphology.realization.suffix, suffix);
assert.equal(affixed.written.clean, "outlimestosed");

console.log(JSON.stringify({
  exactOverride: { seed: bareSeed, ...override, scoredLetters: bareSelection.selected.letters },
  stressAndRespelling: {
    seed: affixedSeed,
    word: affixed.written.clean,
    pronunciation: affixed.pronunciation,
    before,
    after,
    suffix: suffix.resolved,
    spellings: [first.written, replay.written],
  },
}, null, 2));
