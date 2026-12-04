#!/usr/bin/env node
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import wordGenerator, {
  createGenerator,
  createSeededRng,
  englishConfig,
  generateWord,
  generateWords,
} from "@unglish/word-generator";

function observeWord(word) {
  return {
    spelling: word.written.clean,
    pronunciation: word.pronunciation,
    syllableCount: word.syllables.length,
  };
}

function doctor() {
  const packageName = "@unglish/word-generator";
  const manifest = new URL(`./node_modules/${packageName}/package.json`, import.meta.url);
  const { name, main, version } = JSON.parse(readFileSync(manifest, "utf8"));
  const entry = fileURLToPath(import.meta.resolve(packageName));
  assert.equal(name, packageName);
  assert.equal(entry, fileURLToPath(new URL(main, manifest)), "package must resolve to the installed consumer");
  assert.match(version, /\S/);

  const options = { seed: 42 };
  const word = observeWord(generateWord(options));
  assert.match(word.spelling, /\S/);
  assert.match(word.pronunciation, /\S/);
  return {
    inputs: { packageName, options },
    observations: { entry, packageVersion: version, nodeVersion: process.version, word },
  };
}

function replay() {
  const count = 4;
  const seed = 42;
  const settings = { mode: "lexicon", morphology: false, trace: true };
  const options = { ...settings, seed };
  const one = generateWord(options);
  assert.deepEqual(generateWord(options), one, "single seeded calls must replay");
  assert.deepEqual(wordGenerator.generateWord(options), one, "the default export must replay the same word");

  const batch = generateWords(count, options);
  assert.equal(batch.length, count, "batch size must match the request");
  assert.deepEqual(generateWords(count, options), batch, "seeded batches must replay in order");
  assert.deepEqual(batch[0], one, "the batch must start at the same word as the single call");
  const rand = createSeededRng(seed);
  const singles = Array.from({ length: count }, () => generateWord({ ...settings, rand }));
  assert.deepEqual(singles, batch, "single calls sharing a stream must match the batch");
  assert.ok(new Set(batch.map(word => word.written.clean)).size > 1, "the batch must advance its stream");

  return {
    inputs: { count, options, stream: { factory: "createSeededRng", seed } },
    observations: { batch: batch.map(word => ({ ...observeWord(word), streamKey: word.trace.random.key })) },
  };
}

function morphology() {
  const rootOptions = { seed: 42, mode: "lexicon", syllableCount: 1, trace: true };
  const bare = generateWord({ ...rootOptions, morphology: false });
  const affixed = generateWord({ ...rootOptions, morphology: true });
  const plan = affixed.trace.morphology;
  const realization = plan?.realization;
  assert.ok(realization?.suffix, "the seed must witness a resolved suffix");
  const { suffix, emittedParts } = realization;

  assert.equal(bare.trace.morphology, undefined, "disabling morphology must skip the plan");
  assert.equal(bare.trace.summary.morphologyApplied, false);
  assert.equal(affixed.trace.summary.morphologyApplied, true);
  assert.equal(bare.syllables.length, rootOptions.syllableCount, "a bare word must have the requested root count");
  assert.equal(affixed.trace.syllableCount, rootOptions.syllableCount, "the affix must leave the root target intact");
  assert.equal(affixed.lexical.root.length, rootOptions.syllableCount, "the affix must leave the realized root count intact");
  assert.equal(plan.suffix, suffix.planned.written);
  assert.ok(suffix.resolved.syllableCount > suffix.planned.syllableCount, "the seed must witness a syllabic allomorph");
  const affixSyllables = (realization.prefix?.resolved.syllableCount ?? 0) + suffix.resolved.syllableCount;
  assert.equal(affixed.syllables.length, rootOptions.syllableCount + affixSyllables);
  assert.equal(emittedParts.map(part => part.text).join(""), affixed.written.clean);

  return {
    inputs: { rootOptions, morphology: [false, true] },
    observations: {
      bare: observeWord(bare),
      affixed: { ...observeWord(affixed), rootSyllableCount: affixed.lexical.root.length },
      morphology: plan,
    },
  };
}

function trace() {
  const options = { seed: 1, mode: "lexicon", syllableCount: 2, morphology: false };
  const { trace, ...word } = generateWord({ ...options, trace: true });
  assert.ok(trace, "trace must be present when requested");
  assert.deepEqual(generateWord({ ...options, trace: false }), word, "tracing must only add diagnostics");

  const { stages, graphemeSelections, structural, repairs, summary, selection, baseSpelling } = trace;
  const stageNames = stages.map(stage => stage.name);
  const writing = stageNames.indexOf("generateWrittenForm");
  assert.equal(stageNames[0], "engineDraws");
  assert.ok(writing > 0 && stageNames.indexOf("generatePronunciation") > writing, "trace must show writing before pronunciation");
  assert.ok(graphemeSelections.length > 0, "trace must explain the grapheme choices");
  assert.ok(structural.some(entry => entry.event === "aspirationDecision"), "trace must include pronunciation decisions");
  const spellingRepair = repairs.find(repair => repair.rule.startsWith("spellingRule:"));
  assert.ok(spellingRepair, "the seed must witness a spelling repair");
  assert.notEqual(spellingRepair.before, spellingRepair.after);
  assert.ok(baseSpelling.edits.some(edit => edit.rule === spellingRepair.rule), "the repair must have spelling provenance");
  assert.equal(baseSpelling.cells.map(cell => cell.text).join(""), word.written.clean);
  assert.equal(summary.totalDecisions, graphemeSelections.length);
  assert.equal(summary.repairCount, repairs.length);
  assert.equal(trace.attempts, selection.attemptsExecuted - 1, "trace must account for executed retries");

  return {
    inputs: { options, trace: [false, true] },
    observations: {
      word: observeWord(word),
      stageNames,
      graphemeSelections: graphemeSelections.map(({ phoneme, selected, emitted }) => ({ phoneme, selected, emitted })),
      structural,
      repairs,
      selection: {
        status: selection.status,
        attemptsExecuted: selection.attemptsExecuted,
        selectedAttempt: selection.selectedAttempt,
      },
    },
  };
}

async function engines() {
  const options = { seed: 0, mode: "lexicon", syllableCount: 3, morphology: false, trace: true };
  const fittedId = "joint-rime-onset";
  const legacyId = "legacy-weighted";
  const soundFirstId = "sound-first";
  const fitted = createGenerator({ ...englishConfig, rootEngine: fittedId }).generateWord(options);
  const legacy = createGenerator({ ...englishConfig, rootEngine: legacyId }).generateWord(options);
  assert.deepEqual(generateWord(options), fitted, "default English must match the explicit fitted engine");
  assert.equal(fitted.trace.engine, fittedId);
  assert.equal(legacy.trace.engine, legacyId);
  assert.notDeepEqual(observeWord(legacy), observeWord(fitted), "the seed must distinguish fitted and legacy outputs");

  const config = { ...englishConfig, rootEngine: soundFirstId };
  assert.throws(() => createGenerator(config), /Unknown root engine "sound-first"/);
  const registration = "@unglish/word-generator/dist/core/engines/sound-first.js";
  await import(registration);
  assert.deepEqual(generateWord(options), fitted, "registering sound-first must preserve the default output");
  const generator = createGenerator(config);
  const soundFirst = generator.generateWord(options);
  assert.deepEqual(generator.generateWord(options), soundFirst, "sound-first must replay the seed");

  const { engine, stages, interludePlan, derivedBoundaries, syllablePlans } = soundFirst.trace;
  assert.equal(engine, soundFirstId);
  assert.equal(syllablePlans, undefined, "sound-first must report an interlude plan");
  assert.equal(interludePlan.interludeLengths.length, options.syllableCount - 1);
  const draws = stages.find(stage => stage.name === "engineDraws")?.after;
  assert.equal(draws?.length, options.syllableCount, "the draw stage must contain three syllables");
  assert.deepEqual(
    derivedBoundaries.sounds,
    draws.flatMap(syllable => [...syllable.onset, ...syllable.nucleus, ...syllable.coda]),
  );
  assert.deepEqual(
    derivedBoundaries.codaLengths,
    draws.slice(0, -1).map(syllable => syllable.coda.length),
  );
  assert.equal(soundFirst.syllables.length, options.syllableCount);

  return {
    inputs: { options, rootEngines: [fittedId, legacyId, soundFirstId], registration },
    observations: {
      fitted: { engine: fitted.trace.engine, ...observeWord(fitted) },
      legacy: { engine: legacy.trace.engine, ...observeWord(legacy) },
      soundFirst: { engine, ...observeWord(soundFirst), interludePlan, derivedBoundaries, engineDraws: draws },
    },
  };
}

const checks = { doctor, replay, morphology, trace, engines };
const feature = process.argv[2];
if (process.argv.length !== 3 || !Object.hasOwn(checks, feature)) {
  process.stderr.write(`Usage: node drive.mjs <${Object.keys(checks).join("|")}>\n`);
  process.exitCode = 1;
} else {
  const evidence = await checks[feature]();
  process.stdout.write(`${JSON.stringify({ feature, ...evidence })}\n`);
}
