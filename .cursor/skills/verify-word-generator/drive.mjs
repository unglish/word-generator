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

/** The first traced word, by seed, in which `find` finds something. */
function findWitness(generate, options, find) {
  for (let seed = 0; seed <= LAST_SEED; seed++) {
    const word = generate({ ...options, seed, trace: true });
    const witness = find(word);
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
    // The suffix -s has a syllable of its own after a hiss, as in *buses*.
    const { seed, word: affixed, witness: { suffix, parts } } = findWitness(
      generateWord, { syllableCount: 1, morphology: true },
      ({ trace: { morphology }, lexical }) =>
        morphology.template === "suffixed" && morphology.suffix === "s" && lexical.syllables.length > 1 && morphology,
    );
    const options = { seed, syllableCount: 1, trace: true };
    const bare = generateWord({ ...options, morphology: false });
    assert.equal(bare.trace.morphology, undefined, "disabling morphology must skip the plan");
    assert.equal(bare.syllables.length, 1, "a bare word must have the requested root count");
    assert.equal(affixed.lexical.root.length, 1, "the affix must leave the root count intact");
    assert.equal(affixed.syllables.length, 2, "the suffix must add its syllable");
    assert.deepEqual(parts.map(({ role }) => role), ["root", "suffix"]);
    assert.notEqual(parts[1].text, suffix, "the trace must show the suffix's own form beside its name");
    assert.equal(parts.map(({ text }) => text).join(""), affixed.written.clean);
    return { options, bare: observe(bare), affixed: observe(affixed), morphology: affixed.trace.morphology };
  },

  trace() {
    const { generateWord: generate } = createGenerator(englishConfig);
    const settings = { syllableCount: 2, morphology: false };
    const { seed, word: { trace, ...word }, witness: { repair, aspiration } } = findWitness(
      generate, settings,
      ({ trace: { repairs: [repair], structural } }) => {
        const aspiration = structural.find(({ event }) => event === "aspirationDecision");
        return repair && aspiration && { repair, aspiration };
      },
    );
    const options = { ...settings, seed };
    assert.deepEqual(generate(options), word, "tracing must only add diagnostics");
    assert.deepEqual([trace.engine, trace.writer], ["joint-rime-onset", "fitted-pair-trigram"]);
    const { stages, graphemeSelections, repairs, selection, random } = trace;
    const stageNames = stages.map(({ name }) => name);
    assert.equal(stageNames[0], "engineDraws");
    assert.equal(stageNames.at(-1), "generatePronunciation");
    assert.ok(aspiration.rule && aspiration.phoneme);
    assert.ok(Number.isFinite(aspiration.probability) && typeof aspiration.applied === "boolean");
    assert.notEqual(repair.before, repair.after);
    assert.equal(graphemeSelections.map(({ emitted }) => emitted).join(""), word.written.clean, "the letters must join to the word");
    assert.equal(selection.accepted, selection.sizes[selection.selectedAttempt].phonemes === trace.targetPhonemeCount);
    if (selection.accepted) assert.equal(selection.selectedAttempt, selection.sizes.length - 1, "the search must stop at a root that fits");
    const halves = [random.key.slice(0, 8), random.key.slice(8)].map(half => parseInt(half, 16) / 2 ** 32);
    assert.deepEqual(generate({ ...settings, rand: () => halves.shift() }), word, "the key must make the word again");
    return {
      options, word: observe(word), stageNames, repairs, aspiration, selection,
      graphemeSelections: graphemeSelections.map(({ phoneme, emitted }) => ({ phoneme, emitted })),
    };
  },
};

const [, , feature] = process.argv;
if (!Object.hasOwn(features, feature)) throw new Error(`Choose ${Object.keys(features).join(", ")}.`);
console.log(JSON.stringify({ feature, ...features[feature]() }));
