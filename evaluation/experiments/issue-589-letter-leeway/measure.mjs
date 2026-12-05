import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { createReadStream, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { createInterface } from "node:readline";
import { pathToFileURL } from "node:url";
import { compileFunction } from "node:vm";
import { createGunzip } from "node:zlib";

const [action, studyArg, outputArg, profileName, seedArg] = process.argv.slice(2);
assert(["list", "stream", "summarize"].includes(action));
const study = resolve(studyArg);
const output = resolve(outputArg);
const archive = join(study, "evaluation/experiments/issue-589/measure");
const read = path => JSON.parse(readFileSync(path, "utf8"));
const reference = read(join(archive, "reference-562.json"));
const sourceRevision = "7b2ea4b220dee2176a4fff9d75f52a49bb8afff1";
const names = ["control", "soft", "noTarget"];
const controls = ["control", "noTarget"];
const projectionPath = (dir, profile, seed) => join(dir, profile + "-" + seed + ".json");
const same = (left, right) => JSON.stringify(left) === JSON.stringify(right);
const add = (object, key, count = 1) => { object[key] = (object[key] ?? 0) + count; };
const record = (keys, make) => Object.fromEntries(keys.map(key => [key, make(key)]));
const write = (path, data) => {
  writeFileSync(path + ".partial", JSON.stringify(data, null, 2) + "\n");
  renameSync(path + ".partial", path);
};

function armCounts() {
  return {
    draws: 0, targetStates: {}, exactTypes: new Set(), spellings: new Set(), rootSpellings: new Set(),
    firstSoundEligibleRetained: 0, attempts: 0, attemptsByDraw: {}, fallbacks: 0, scheduled: 0,
    finalLetters: {}, finalMonosyllableLetters: {}, rootLetters: {}, scoredRootLetters: {},
  };
}

function countArm(stats, arm, target, first) {
  stats.draws++;
  add(stats.targetStates, target.state);
  if (target.state === "match") stats.exactTypes.add(arm.word);
  stats.spellings.add(arm.word);
  stats.rootSpellings.add(arm.root.word);
  const retainsFirst = !!first && arm.selectedAttempt === first.index;
  if (retainsFirst) {
    assert(same(arm.root.syllables, first.root));
    stats.firstSoundEligibleRetained++;
  }
  add(stats.finalLetters, arm.word.length);
  add(stats.rootLetters, arm.root.word.length);
  add(stats.scoredRootLetters, arm.root.scoreLetters);
  if (arm.surfaceSyllables.length === 1) add(stats.finalMonosyllableLetters, arm.word.length);
  return retainsFirst;
}

const lengthFields = ["finalLetters", "finalMonosyllableLetters", "rootLetters", "scoredRootLetters"];
const lessOrEqualThree = hist => [0, 1, 2, 3].reduce((sum, k) => sum + (hist[k] ?? 0), 0);
const pairFields = [
  "sameRoot", "sameIPA", "sameSpelling", "sameRootSpelling", "sameAttempt",
  "exactGains", "exactLosses", "firstEligibleGains", "firstEligibleLosses",
];

function compact(stats) {
  const { exactTypes, spellings, rootSpellings, ...rest } = stats;
  return {
    ...rest,
    exactDraws: stats.targetStates.match ?? 0,
    exactTypes: exactTypes.size,
    wrongDraws: stats.targetStates.wrong ?? 0,
    unmappedDraws: stats.targetStates.unmapped ?? 0,
    distinctSpellings: spellings.size,
    distinctRootSpellings: rootSpellings.size,
    atMostThreeLetters: record(lengthFields, field => lessOrEqualThree(stats[field])),
    meanAttempts: stats.attempts / stats.draws,
  };
}

if (action === "list") {
  for (const profile of reference.profiles) {
    for (const seed of profile.seeds) console.log(profile.id, seed);
  }
} else if (action === "summarize") {
  const profiles = record(reference.profiles.map(profile => profile.id), id => {
    const profile = reference.profiles.find(value => value.id === id);
    const streams = profile.seeds.map(seed => read(projectionPath(join(output, "streams"), id, seed)));
    assert.equal(streams.length, 5);
    const total = record(names, armCounts);
    const pairs = record(controls, () => record(pairFields, () => 0));
    const consistency = {};
    const fields = [
      "exactDraws", "exactTypes", "wrongDraws", "unmappedDraws", "distinctSpellings", "distinctRootSpellings",
      "firstSoundEligibleRetained", "attempts", "fallbacks",
    ];
    let firstSoundEligibleExists = 0;
    for (const stream of streams) {
      assert.equal(stream.draws, 10_000);
      assert(same(stream.schedule, streams[0].schedule));
      firstSoundEligibleExists += stream.firstSoundEligibleExists;
      for (const arm of names) {
        const into = total[arm];
        const from = stream.arms[arm];
        for (const field of ["draws", "firstSoundEligibleRetained", "attempts", "fallbacks", "scheduled"]) {
          add(into, field, from[field]);
        }
        for (const field of ["targetStates", "attemptsByDraw", ...lengthFields]) {
          for (const [key, count] of Object.entries(from[field])) add(into[field], key, count);
        }
        for (const [key, list] of Object.entries(stream.types[arm])) {
          for (const value of list) into[key].add(value);
        }
      }
      for (const control of controls) {
        for (const field of pairFields) add(pairs[control], field, stream.pairs[control][field]);
      }
    }
    const arms = record(names, arm => compact(total[arm]));
    const seedSummaries = streams.map(({ types, schedule, seconds, witnessRecords, ...stream }) => stream);
    const archivedProfile = read(join(archive, "summary.json")).profiles[id];
    for (const arm of controls) {
      const expected = archivedProfile.arms[arm].all;
      for (const field of ["draws", "fallbacks", "attempts", "distinctSpellings", "distinctRootSpellings"]) {
        assert.equal(arms[arm][field], expected[field], id + " " + arm + " " + field);
      }
      assert.equal(arms[arm].exactTypes, expected.targetTypes.match.length);
    }
    for (const arm of controls) {
      const deltas = Object.fromEntries(fields.map(field => [
        field, seedSummaries.map(({ arms }) => arms.soft[field] - arms[arm][field]),
      ]));
      for (const field of lengthFields) {
        deltas[field + "AtMostThree"] = seedSummaries.map(({ arms }) =>
          arms.soft.atMostThreeLetters[field] - arms[arm].atMostThreeLetters[field]);
      }
      consistency[arm] = Object.fromEntries(Object.entries(deltas).map(([field, values]) => [field, {
        softLower: values.filter(value => value < 0).length,
        equal: values.filter(value => value === 0).length,
        softHigher: values.filter(value => value > 0).length,
        minDelta: Math.min(...values),
        maxDelta: Math.max(...values),
        perSeedDelta: Object.fromEntries(seedSummaries.map(({ seed }, i) => [seed, values[i]])),
      }]));
    }
    return {
      draws: 50_000, firstSoundEligibleExists, schedule: streams[0].schedule, arms, pairs,
      consistency, streams: seedSummaries,
    };
  });
  write(join(output, "summary.json"), {
    sourceRevision, referenceRevision: reference.archiveCommit, node: process.version, totalDraws: 200_000, profiles,
  });
} else {
  const profile = reference.profiles.find(value => value.id === profileName);
  const seed = Number(seedArg);
  assert(profile?.seeds.includes(seed));
  const file = profileName + "-" + seed;
  const archived = read(projectionPath(join(archive, "streams"), profileName, seed));
  const load = path => import(pathToFileURL(join(study, path)).href);
  await load("src/core/engines/sound-first.ts");
  const api = await load("src/index.ts");
  const { resolveLetterLengthBounds } = await load("src/core/length-semantics.ts");
  const rootRules = api.englishConfig.syllableStructure;
  const originalSchedule = rootRules.letterLengthRelaxedAfter;
  const schedule = structuredClone(originalSchedule);
  const added = {};
  for (let syllables = 1; syllables <= 7; syllables++) {
    const [min, peakMin, peakMax, max] = resolveLetterLengthBounds(rootRules.letterLengthTargets, syllables);
    for (const length of [peakMin - 1, peakMax + 1]) {
      if (length < min || length > max) continue;
      (schedule[syllables] ??= {})[length] = 0;
      (added[syllables] ??= {})[length] = 0;
    }
  }
  const rules = { ...rootRules, letterLengthRelaxedAfter: schedule };
  const config = { ...api.englishConfig, rootEngine: "sound-first", syllableStructure: rules };
  assert(!Object.hasOwn(config, "experimentalWrittenTargeting"));
  assert.equal(rules.letterLengthTargets, rootRules.letterLengthTargets);
  assert.equal(schedule[1][2], 5);
  const generator = api.createGenerator(config);

  // Run the archived projection and #562 target classifier verbatim.
  const original = readFileSync(join(archive, "measure.mjs"), "utf8");
  const start = original.indexOf("function syllables(sounds)");
  const end = original.indexOf("const add = ", start);
  assert(start >= 0 && end > start);
  const codeForSound = new Map(api.LEGACY_ENGLISH_IDENTITIES.map(phone => [phone.sound, phone.legacyArpabet]));
  codeForSound.set("iː", "IY");
  codeForSound.set("ɡ", "G");
  const archivedFunctions = compileFunction(
    original.slice(start, end) + "\nreturn { armProjection, targetHit };", ["assert", "reference", "codeForSound"],
  );
  const { armProjection, targetHit } = archivedFunctions(assert, reference, codeForSound);
  const rand = api.createSeededRng(seed);
  const keyPart = value => Math.floor(value * 2 ** 32).toString(16).padStart(8, "0");
  const generate = (hi, lo, trace) => {
    let consumed = 0;
    const result = generator.generateWord({
      ...profile.options,
      rand: () => {
        assert(consumed < 2, "Generator read a third caller RNG value");
        return consumed++ === 0 ? hi : lo;
      },
      trace,
    });
    assert.equal(consumed, 2);
    return result;
  };

  const keyHash = createHash("sha256");
  const keys = new Set();
  const counts = record(names, armCounts);
  const pairs = record(controls, () => record(pairFields, () => 0));
  const witnessRecords = {};
  let firstSoundEligibleExists = 0;
  let traceToggleChecks = 0;
  let scheduledFromNewEntry = 0;
  let firstEligibleBeforeSoftSelection = 0;
  const witnessesDir = join(output, "witnesses", file);
  mkdirSync(witnessesDir, { recursive: true });
  const rows = createInterface({
    input: createReadStream(join(archive, "projections", file + ".jsonl.gz")).pipe(createGunzip()),
    crlfDelay: Infinity,
  });
  const started = performance.now();
  for await (const line of rows) {
    const row = JSON.parse(line);
    const { key, firstSoundEligible: first } = row;
    assert.equal(row.profile, profileName);
    assert.equal(row.seed, seed);
    assert.equal(row.draw, keys.size);
    assert.equal(row.mode, profile.options.mode);
    assert.equal(row.morphology, profile.options.morphology);
    assert(!keys.has(key));
    keys.add(key);
    keyHash.update(key + "\n");
    const hi = rand();
    const lo = rand();
    assert.equal(key, keyPart(hi) + keyPart(lo));
    const word = generate(hi, lo, true);
    const { trace, ...finished } = word;
    const selection = trace.selection;
    assert.equal(trace.random.key, key);
    assert.equal(trace.engine, "sound-first");
    assert.equal(trace.writtenTargeting, undefined);
    if (row.draw < 20 || row.draw % 257 === 0) {
      assert.deepEqual(generate(hi, lo, false), finished);
      traceToggleChecks++;
    }
    const arms = { control: row.arms.control, soft: armProjection(word), noTarget: row.arms.noTarget };
    const targets = record(names, name => targetHit(arms[name]));
    const retains = record(names, name => countArm(counts[name], arms[name], targets[name], first));
    if (first) {
      firstSoundEligibleExists++;
      assert(retains.noTarget);
      firstEligibleBeforeSoftSelection += Number(first.index < arms.soft.selectedAttempt);
    }
    const soft = counts.soft;
    soft.attempts += selection.attemptsExecuted;
    add(soft.attemptsByDraw, selection.attemptsExecuted);
    soft.fallbacks += Number(selection.status === "fallback");
    soft.scheduled += Number(selection.scheduledRelaxedAfter !== undefined);
    if (selection.scheduledRelaxedAfter === 0) {
      assert.equal(added[selection.selected.syllables]?.[selection.selected.letters], 0);
      scheduledFromNewEntry++;
    }
    for (const control of controls) {
      const pair = pairs[control];
      const other = arms[control];
      pair.sameRoot += Number(same(other.root.syllables, arms.soft.root.syllables));
      pair.sameIPA += Number(other.ipa === arms.soft.ipa);
      pair.sameSpelling += Number(other.word === arms.soft.word);
      pair.sameRootSpelling += Number(other.root.word === arms.soft.root.word);
      pair.sameAttempt += Number(other.selectedAttempt === arms.soft.selectedAttempt);
      pair.exactGains += Number(targets[control].state !== "match" && targets.soft.state === "match");
      pair.exactLosses += Number(targets[control].state === "match" && targets.soft.state !== "match");
      pair.firstEligibleGains += Number(!retains[control] && retains.soft);
      pair.firstEligibleLosses += Number(retains[control] && !retains.soft);
    }
    if (arms.soft.selectedAttempt !== arms.control.selectedAttempt) {
      assert.equal(selection.scheduledRelaxedAfter, 0);
    }
    const kinds = [
      ["newly-scheduled", selection.scheduledRelaxedAfter === 0],
      ["first-root-rescued", retains.soft && !retains.control],
      ["exact-target-gained", targets.soft.state === "match" && targets.control.state !== "match"],
      ["exact-target-lost", targets.soft.state !== "match" && targets.control.state === "match"],
      ["short-finished-word-added", arms.soft.word.length <= 3 && arms.control.word.length > 3],
      ["soft-fallback", selection.status === "fallback"],
    ].filter(([kind, applies]) => applies && !witnessRecords[kind]).map(([kind]) => kind);
    if (kinds.length) {
      const filename = row.draw + "-" + key + ".json";
      for (const kind of kinds) witnessRecords[kind] = filename;
      write(join(witnessesDir, filename), {
        profile: profileName, seed, draw: row.draw, key, kinds, arms, targets, firstSoundEligible: first, word,
      });
    }
  }
  const keyDigest = keyHash.digest("hex");
  assert.equal(keys.size, 10_000);
  assert.equal(keyDigest, archived.keyDigest);
  assert.equal(keyDigest, reference.keyDigests[profileName][seed]);
  assert.equal(firstSoundEligibleExists, archived.firstEligibleExists);
  for (const control of controls) {
    const stats = counts[control];
    const expected = archived.arms[control].all;
    for (const field of ["targetStates", ...lengthFields]) assert.deepEqual(stats[field], expected[field]);
    assert.equal(stats.spellings.size, expected.distinctSpellings);
    assert.equal(stats.rootSpellings.size, expected.distinctRootSpellings);
    assert.deepEqual([...stats.exactTypes].sort(), Object.keys(expected.targetHits)
      .filter(word => expected.targetHits[word].match > 0).sort());
    stats.attempts = expected.attempts;
    stats.attemptsByDraw = expected.executedAttempts;
    stats.fallbacks = expected.fallbacks;
    stats.scheduled = expected.acceptance.scheduled ?? 0;
    const pair = pairs[control];
    assert.equal((counts.soft.targetStates.match ?? 0) - (stats.targetStates.match ?? 0), pair.exactGains - pair.exactLosses);
    assert.equal(counts.soft.firstSoundEligibleRetained - stats.firstSoundEligibleRetained, pair.firstEligibleGains - pair.firstEligibleLosses);
  }
  assert(counts.soft.attempts <= counts.control.attempts);
  assert(counts.soft.fallbacks <= counts.control.fallbacks);
  const report = {
    profile: profileName, seed, options: profile.options, keyDigest, draws: keys.size,
    firstSoundEligibleExists, firstEligibleBeforeSoftSelection, traceToggleChecks, scheduledFromNewEntry,
    schedule, witnessRecords, arms: record(names, name => compact(counts[name])), pairs,
    types: record(names, name => ({
      exactTypes: [...counts[name].exactTypes],
      spellings: [...counts[name].spellings],
      rootSpellings: [...counts[name].rootSpellings],
    })),
    seconds: (performance.now() - started) / 1_000,
  };
  write(projectionPath(join(output, "streams"), profileName, seed), report);
  const stats = report.arms.soft;
  console.log(profileName, seed, "exact", stats.exactDraws, "wrong", stats.wrongDraws,
    "short", stats.atMostThreeLetters.finalLetters, "retained", stats.firstSoundEligibleRetained,
    "attempts", stats.attempts, "fallbacks", stats.fallbacks, "seconds", report.seconds.toFixed(1));
}
