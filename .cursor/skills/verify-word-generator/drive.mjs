// Uses one feature of the installed package, checks the result and prints what it saw. Runs in the consumer that
// scripts/package-engine-smoke.mjs makes. Usage: node drive.mjs doctor|replay|morphology|trace
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import wordGenerator, {
  createGenerator, createSeededRng, englishConfig, generateWord, generateWords,
} from "@unglish/word-generator";

const LAST_SEED = 127;

const observe = ({ written, pronunciation, syllables }) =>
  ({ spelling: written.clean, pronunciation, syllableCount: syllables.length });

/** The first word, by seed, whose trace has what `find` looks for. */
function findWitness(generate, options, find) {
  for (let seed = 0; seed <= LAST_SEED; seed++) {
    const word = generate({ ...options, seed, trace: true });
    const witness = find(word.trace);
    if (witness) return { seed, word, witness };
  }
  assert.fail(`No witness in seeds 0 through ${LAST_SEED} with options ${JSON.stringify(options)}`);
}

const features = {
  doctor() {
    const manifest = new URL("./node_modules/@unglish/word-generator/package.json", import.meta.url);
    const { main, version } = JSON.parse(readFileSync(manifest, "utf8"));
    const entry = fileURLToPath(import.meta.resolve("@unglish/word-generator"));
    assert.equal(entry, fileURLToPath(new URL(main, manifest)), "package must resolve to the installed consumer");
    const word = observe(generateWord({ seed: 42 }));
    assert.ok(word.spelling && word.pronunciation);
    return { entry, packageVersion: version, nodeVersion: process.version, seed: 42, word };
  },

  replay() {
    const settings = { morphology: false, trace: true };
    const options = { ...settings, seed: 42 };
    const batch = generateWords(4, options);
    assert.equal(batch.length, 4);
    assert.deepEqual(generateWords(4, options), batch, "seeded batches must replay in order");
    assert.deepEqual(generateWord(options), batch[0], "the batch must start at the same word as the single call");
    assert.deepEqual(wordGenerator.generateWord(options), batch[0], "the default export must replay the same word");
    const rand = createSeededRng(42);
    const singles = batch.map(() => generateWord({ ...settings, rand }));
    assert.deepEqual(singles, batch, "single calls sharing a stream must match the batch");
    assert.ok(new Set(batch.map(({ written }) => written.clean)).size > 1, "the batch must advance its stream");
    return { options, batch: batch.map(word => ({ ...observe(word), streamKey: word.trace.random.key })) };
  },

  morphology() {
    const { seed, word: affixed, witness: { prefix, suffix, emittedParts } } = findWitness(
      generateWord, { syllableCount: 1, morphology: true },
      ({ morphology: { realization } }) =>
        realization?.suffix?.resolved.syllableCount > realization?.suffix?.planned.syllableCount && realization,
    );
    const options = { seed, syllableCount: 1, trace: true };
    const bare = generateWord({ ...options, morphology: false });
    assert.equal(bare.trace.morphology, undefined, "disabling morphology must skip the plan");
    assert.equal(bare.syllables.length, 1, "a bare word must have the requested root count");
    assert.equal(affixed.lexical.root.length, 1, "the affix must leave the root count intact");
    assert.equal(affixed.trace.morphology.suffix, suffix.planned.written);
    assert.equal(affixed.syllables.length, 1 + (prefix?.resolved.syllableCount ?? 0) + suffix.resolved.syllableCount);
    assert.equal(emittedParts.map(({ text }) => text).join(""), affixed.written.clean);
    return { options, bare: observe(bare), affixed: observe(affixed), morphology: affixed.trace.morphology };
  },

  trace() {
    const writer = "fitted-pair-trigram";
    const spelling = { ...englishConfig.spelling, writer };
    const { generateWord: generate } = createGenerator({ ...englishConfig, spelling });
    const settings = { syllableCount: 2, morphology: false };
    const { seed, word: { trace, ...word }, witness: { repair, aspiration } } = findWitness(
      generate, settings,
      ({ repairs: [repair], structural }) => {
        const aspiration = structural.find(({ event, evaluated }) => event === "aspirationDecision" && evaluated);
        return repair && aspiration && { repair, aspiration };
      },
    );
    const options = { ...settings, seed, writer };
    assert.deepEqual(generate({ ...settings, seed }), word, "tracing must only add diagnostics");
    const { stages, graphemeSelections, repairs, summary, selection, baseSpelling } = trace;
    const stageNames = stages.map(({ name }) => name);
    const writing = stageNames.indexOf("generateWrittenForm");
    assert.equal(stageNames[0], "engineDraws");
    const speaking = stageNames.indexOf("generatePronunciation");
    assert.ok(writing > 0 && speaking > writing, "writing must come before pronunciation");
    assert.ok(aspiration.eligible && aspiration.ruleId && aspiration.targetPhoneme);
    assert.ok(Number.isFinite(aspiration.probability) && Number.isFinite(aspiration.roll));
    assert.notEqual(repair.before, repair.after);
    assert.equal(baseSpelling.cells.map(({ text }) => text).join(""), word.written.clean);
    assert.ok(graphemeSelections.length > 0, "trace must explain the grapheme choices");
    assert.equal(summary.totalDecisions, graphemeSelections.length);
    assert.equal(summary.repairCount, repairs.length);
    assert.equal(trace.attempts, selection.attemptsExecuted - 1, "trace must account for executed retries");
    return {
      options, word: observe(word), stageNames, repairs, aspiration,
      graphemeSelections: graphemeSelections.map(({ phoneme, selected, emitted }) => ({ phoneme, selected, emitted })),
      attemptsExecuted: selection.attemptsExecuted, selectedAttempt: selection.selectedAttempt,
    };
  },
};

const [, , feature] = process.argv;
if (!Object.hasOwn(features, feature)) throw new Error(`Choose ${Object.keys(features).join(", ")}.`);
console.log(JSON.stringify({ feature, ...features[feature]() }));
