import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { createReadStream, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { createInterface } from "node:readline";
import { pathToFileURL } from "node:url";
import { isDeepStrictEqual } from "node:util";
import { createGunzip } from "node:zlib";

const [productionCheckout, archiveCheckout] = process.argv.slice(2);
assert(productionCheckout && archiveCheckout, "Usage: replay.mjs PRODUCTION_CHECKOUT ARCHIVE_CHECKOUT");
const current = resolve(productionCheckout);
const study = resolve(archiveCheckout);
const measure = join(study, "evaluation/experiments/issue-589/measure");
const drawsPerStream = 250;
const readJSON = (file) => JSON.parse(readFileSync(file, "utf8"));
const reference = readJSON(join(measure, "reference-562.json"));
const soft = readJSON(join(import.meta.dirname, "summary.json"));
assert.equal(soft.sourceRevision, "7b2ea4b220dee2176a4fff9d75f52a49bb8afff1");
const schedule = soft.profiles["text-bare"].schedule;
for (const { id } of reference.profiles) assert.deepEqual(soft.profiles[id].schedule, schedule);
assert.deepEqual(schedule, {
  1: { 2: 5, 3: 0, 7: 0 },
  2: { 5: 0, 9: 0 },
  3: { 6: 0, 11: 0 },
  4: { 7: 0, 13: 0 },
  5: { 9: 0, 14: 0 },
  6: { 9: 0, 14: 0 },
  7: { 9: 0, 14: 0 },
});

async function loadApi(root) {
  await import(pathToFileURL(join(root, "src/core/engines/sound-first.ts")));
  return import(pathToFileURL(join(root, "src/index.ts")));
}

const production = await loadApi(current);
const archived = await loadApi(study);
const archivedSoundConfig = { ...archived.englishConfig, rootEngine: "sound-first" };
const pairs = {
  "sound-first": [
    production.createGenerator({ ...production.englishConfig, rootEngine: "sound-first" }),
    archived.createGenerator({
      ...archivedSoundConfig,
      syllableStructure: { ...archivedSoundConfig.syllableStructure, letterLengthRelaxedAfter: schedule },
    }),
  ],
  "default": [production.createGenerator(production.englishConfig), archived.createGenerator(archived.englishConfig)],
  "legacy-weighted": [
    production.createGenerator({ ...production.englishConfig, rootEngine: "legacy-weighted" }),
    archived.createGenerator({ ...archived.englishConfig, rootEngine: "legacy-weighted" }),
  ],
};

const keyPart = (value) => Math.floor(value * 2 ** 32).toString(16).padStart(8, "0");
const drawsForKey = (key) => [key.slice(0, 8), key.slice(8)].map((hex) => Number.parseInt(hex, 16) / 2 ** 32);
function byDraws(generator, options, draws, trace = true) {
  let consumed = 0;
  const word = generator.generateWord({
    ...options,
    trace,
    rand: () => {
      assert(consumed < draws.length, "A generator read a third external RNG value");
      return draws[consumed++];
    },
  });
  assert.equal(consumed, draws.length);
  return word;
}

function compare(pair, options, draws, context) {
  const [actual, expected] = pair.map((generator) => byDraws(generator, options, draws));
  const actualBytes = JSON.stringify(actual);
  const expectedBytes = JSON.stringify(expected);
  if (!isDeepStrictEqual(actual, expected) || actualBytes !== expectedBytes) {
    console.error(JSON.stringify({ context, actual, expected }, null, 2));
    assert.deepEqual(actual, expected);
    assert.equal(actualBytes, expectedBytes);
  }
  return [actual, actualBytes];
}

let streamCount = 0;
let drawCount = 0;
let traceOffChecks = 0;
for (const profile of reference.profiles) {
  const hashes = Object.fromEntries(Object.keys(pairs).map((name) => [name, createHash("sha256")]));
  let sampled = 0;
  let scheduledEarly = 0;
  let scheduledLate = 0;
  for (const seed of profile.seeds) {
    const input = createReadStream(join(measure, "projections", `${profile.id}-${seed}.jsonl.gz`));
    const unzip = createGunzip();
    const rows = createInterface({ input: input.pipe(unzip), crlfDelay: Infinity });
    const rand = archived.createSeededRng(seed);
    let draw = 0;
    for await (const line of rows) {
      const { key, draw: archivedDraw } = JSON.parse(line);
      assert.equal(archivedDraw, draw);
      const draws = [rand(), rand()];
      assert.equal(draws.map(keyPart).join(""), key);
      for (const [name, pair] of Object.entries(pairs)) {
        const context = { name, profile: profile.id, seed, draw, key };
        const [word, bytes] = compare(pair, profile.options, draws, context);
        assert.equal(word.trace.random.key, key);
        hashes[name].update(bytes + "\n");
        if (draw % 47 === 0) {
          const { trace, ...surface } = word;
          for (const generator of pair) {
            assert.deepEqual(byDraws(generator, profile.options, draws, false), surface);
            traceOffChecks++;
          }
        }
        if (name === "sound-first") {
          scheduledEarly += Number(word.trace.selection.scheduledRelaxedAfter === 0);
          scheduledLate += Number(word.trace.selection.scheduledRelaxedAfter === 5);
        }
      }
      draw++;
      if (draw === drawsPerStream) {
        rows.close();
        input.destroy();
        unzip.destroy();
        break;
      }
    }
    assert.equal(draw, drawsPerStream);
    streamCount++;
    sampled += draw;
  }
  drawCount += sampled;
  console.log(JSON.stringify({
    profile: profile.id, sampled, scheduledEarly, scheduledLate,
    pairedOutputSha256: Object.fromEntries(Object.entries(hashes).map(([k, h]) => [k, h.digest("hex")])),
  }));
}

const recordedResults = readFileSync(join(import.meta.dirname, "replay-results.jsonl"), "utf8")
  .trim().split("\n").map((line) => JSON.parse(line));
const witnesses = recordedResults.filter(({ label }) => label);
const archivedHard = archived.createGenerator(archivedSoundConfig);
for (const { label, options, key, written, sound, tries, schedule } of witnesses) {
  const context = { label, options, key };
  const draws = drawsForKey(key);
  const [actual] = compare(pairs["sound-first"], options, draws, context);
  assert.equal(actual.trace.random.key, key);
  assert.equal(actual.written.clean, written);
  assert.equal(actual.pronunciation, sound);
  assert.equal(actual.trace.selection.attemptsExecuted, tries);
  assert.equal(actual.trace.selection.scheduledRelaxedAfter, schedule);
  if (options.seed !== undefined) assert.deepEqual(pairs["sound-first"][0].generateWord({ ...options, trace: true }), actual);
  const control = byDraws(archivedHard, options, draws);
  console.log(JSON.stringify({
    ...context, written, sound, tries, schedule, score: actual.trace.selection.selected.score,
    control: control.written.clean, controlSound: control.pronunciation,
    controlTries: control.trace.selection.attemptsExecuted,
  }));
}

console.log(JSON.stringify({
  sourceRevision: soft.sourceRevision,
  runtime: process.version,
  streamCount,
  drawCount,
  streamWordAndTraceComparisons: drawCount * Object.keys(pairs).length,
  traceOffChecks,
  witnessComparisons: witnesses.length,
}));
