#!/usr/bin/env node
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const packageName = "@unglish/word-generator";
const seedRange = { first: 0, last: 127 };

function reportInputs(inputs) {
  process.stderr.write(`${JSON.stringify({ feature, record: "inputs", inputs })}\n`);
}

function findWitness(generateWord, options, description, inspectTrace) {
  const { first, last } = seedRange;
  for (let seed = first; seed <= last; seed++) {
    const candidateOptions = { ...options, seed };
    try {
      const word = generateWord(candidateOptions);
      assert.ok(word.trace, "trace must be present when requested");
      const witness = inspectTrace(word.trace);
      if (witness) return { seed, word, witness };
    } catch (error) {
      reportInputs({ options: candidateOptions });
      throw error;
    }
  }
  assert.fail(`No ${description} found in seeds ${first} through ${last} with options ${JSON.stringify(options)}`);
}

function observeWord(word) {
  return {
    spelling: word.written.clean,
    pronunciation: word.pronunciation,
    syllableCount: word.syllables.length,
  };
}

async function doctor() {
  const options = { seed: 42 };
  const inputs = { packageName, options };
  reportInputs(inputs);
  const manifest = new URL(`./node_modules/${packageName}/package.json`, import.meta.url);
  const { name, main, version } = JSON.parse(readFileSync(manifest, "utf8"));
  const entry = fileURLToPath(import.meta.resolve(packageName));
  assert.equal(name, packageName);
  assert.equal(entry, fileURLToPath(new URL(main, manifest)), "package must resolve to the installed consumer");
  assert.match(version, /\S/);

  const { generateWord } = await import(packageName);
  const word = observeWord(generateWord(options));
  assert.match(word.spelling, /\S/);
  assert.match(word.pronunciation, /\S/);
  return {
    inputs,
    observations: { entry, packageVersion: version, nodeVersion: process.version, word },
  };
}

async function replay() {
  const count = 4;
  const seed = 42;
  const settings = { morphology: false, trace: true };
  const options = { ...settings, seed };
  const inputs = { count, options, stream: { factory: "createSeededRng", seed } };
  reportInputs(inputs);
  const { default: wordGenerator, createSeededRng, generateWord, generateWords } = await import(packageName);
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
    inputs,
    observations: { batch: batch.map(word => ({ ...observeWord(word), streamKey: word.trace.random.key })) },
  };
}

function inspectSyllabicSuffix(trace) {
  const plan = trace.morphology;
  assert.ok(plan, "enabling morphology must produce a plan");
  if (plan.template === "bare" || plan.template === "prefixed") return;
  const realization = plan.realization;
  const suffix = realization?.suffix;
  assert.ok(suffix, "a suffix template must produce a realized suffix");
  assert.equal(plan.suffix, suffix.planned.written, "the realized suffix must refer to the planned spelling");
  for (const form of [suffix.planned, suffix.resolved]) {
    assert.ok(Number.isInteger(form.syllableCount) && form.syllableCount >= 0, "suffix syllable counts must be nonnegative integers");
  }
  if (suffix.resolved.syllableCount > suffix.planned.syllableCount) return realization;
}

async function morphology() {
  const settings = { syllableCount: 1, trace: true };
  const morphology = [false, true];
  reportInputs({ rootOptions: settings, morphology, seedRange });
  const { generateWord } = await import(packageName);
  const { seed, word: affixed, witness } = findWitness(
    generateWord, { ...settings, morphology: true }, "syllabic suffix", inspectSyllabicSuffix,
  );
  const rootOptions = { ...settings, seed };
  const inputs = { rootOptions, morphology };
  reportInputs(inputs);
  const bare = generateWord({ ...rootOptions, morphology: false });
  const { prefix, suffix, emittedParts } = witness;

  assert.equal(bare.trace.morphology, undefined, "disabling morphology must skip the plan");
  assert.equal(bare.trace.summary.morphologyApplied, false);
  assert.equal(affixed.trace.summary.morphologyApplied, true);
  assert.equal(bare.syllables.length, rootOptions.syllableCount, "a bare word must have the requested root count");
  assert.equal(affixed.trace.syllableCount, rootOptions.syllableCount, "the affix must leave the root target intact");
  assert.equal(affixed.lexical.root.length, rootOptions.syllableCount, "the affix must leave the realized root count intact");
  const affixSyllables = (prefix?.resolved.syllableCount ?? 0) + suffix.resolved.syllableCount;
  assert.equal(affixed.syllables.length, rootOptions.syllableCount + affixSyllables);
  assert.equal(emittedParts.map(part => part.text).join(""), affixed.written.clean);

  return {
    inputs,
    observations: {
      bare: observeWord(bare),
      affixed: { ...observeWord(affixed), rootSyllableCount: affixed.lexical.root.length },
      morphology: affixed.trace.morphology,
    },
  };
}

function inspectRepairAndAspiration({ repairs, structural }) {
  const repair = repairs.find(entry => entry.rule !== "");
  const aspiration = structural.find(entry => entry.event === "aspirationDecision" && entry.evaluated === true);
  if (repair && aspiration) return { spellingRepair: repair, aspiration };
}

async function trace() {
  const settings = { syllableCount: 2, morphology: false };
  const traceSettings = [false, true];
  const writer = "fitted-pair-trigram";
  reportInputs({ options: settings, trace: traceSettings, writer, seedRange });
  const { createGenerator, englishConfig } = await import(packageName);
  const { generateWord } = createGenerator({ ...englishConfig, writer });
  const { seed, word: traced, witness } = findWitness(
    generateWord, { ...settings, trace: true }, "repair with an evaluated aspiration decision", inspectRepairAndAspiration,
  );
  const options = { ...settings, seed };
  const inputs = { options, trace: traceSettings, writer };
  reportInputs(inputs);
  const { trace, ...word } = traced;
  const { spellingRepair, aspiration } = witness;
  assert.deepEqual(generateWord({ ...options, trace: false }), word, "tracing must only add diagnostics");

  const { stages, graphemeSelections, structural, repairs, summary, selection, baseSpelling } = trace;
  const stageNames = stages.map(stage => stage.name);
  const writing = stageNames.indexOf("generateWrittenForm");
  assert.equal(stageNames[0], "engineDraws");
  assert.ok(writing > 0 && stageNames.indexOf("generatePronunciation") > writing, "trace must show writing before pronunciation");
  assert.ok(graphemeSelections.length > 0, "trace must explain the grapheme choices");
  assert.equal(aspiration.eligible, true, "an evaluated aspiration decision must have an eligible target");
  assert.match(aspiration.ruleId, /\S/);
  assert.match(aspiration.targetPhoneme, /\S/);
  assert.ok(Number.isFinite(aspiration.probability), "an evaluated aspiration decision must report a probability");
  assert.ok(Number.isFinite(aspiration.roll), "an evaluated aspiration decision must report a roll");
  assert.notEqual(spellingRepair.before, spellingRepair.after);
  assert.equal(baseSpelling.cells.map(cell => cell.text).join(""), word.written.clean);
  assert.equal(summary.totalDecisions, graphemeSelections.length);
  assert.equal(summary.repairCount, repairs.length);
  assert.equal(trace.attempts, selection.attemptsExecuted - 1, "trace must account for executed retries");

  return {
    inputs,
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
  const options = { seed: 0, syllableCount: 3, morphology: false, trace: true };
  const fittedId = "joint-rime-onset";
  const inputs = { options, rootEngines: [fittedId] };
  reportInputs(inputs);
  const { createGenerator, englishConfig, generateWord } = await import(packageName);
  const fitted = createGenerator({ ...englishConfig, rootEngine: fittedId }).generateWord(options);
  assert.deepEqual(generateWord(options), fitted, "default English must match the explicit fitted engine");
  assert.equal(fitted.trace.engine, fittedId);
  assert.equal(fitted.syllables.length, options.syllableCount);

  return {
    inputs,
    observations: {
      fitted: { engine: fitted.trace.engine, ...observeWord(fitted) },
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
