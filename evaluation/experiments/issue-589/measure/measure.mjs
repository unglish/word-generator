import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { createWriteStream, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { once } from "node:events";
import { join, resolve } from "node:path";
import { finished } from "node:stream/promises";
import { fileURLToPath, pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import { createGzip } from "node:zlib";

const here = fileURLToPath(new URL(".", import.meta.url));
const reference = JSON.parse(readFileSync(join(here, "reference-562.json")));
const { values } = parseArgs({ options: {
  prototype: { type: "string" },
  baseline: { type: "string" },
  out: { type: "string", default: here },
  scratch: { type: "string" },
  profile: { type: "string" },
  seed: { type: "string" },
  draws: { type: "string", default: "10000" },
  list: { type: "boolean" },
  "audit-off": { type: "boolean" },
} });

if (values.list) {
  for (const profile of reference.profiles) {
    for (const seed of profile.seeds) console.log(profile.id, seed);
  }
  process.exit(0);
}

for (const key of ["prototype", "baseline", "scratch", "profile", "seed"]) {
  assert(values[key], "--" + key + " is required");
}
const profile = reference.profiles.find(candidate => candidate.id === values.profile);
const seed = Number(values.seed);
const draws = Number(values.draws);
assert(profile?.seeds.includes(seed), "Choose a designated #562 development profile and seed");
assert(Number.isSafeInteger(draws) && draws > 0 && draws <= 10_000);
assert.equal(Object.keys(reference.targets).length, 100);
assert.equal(Object.values(reference.targets).flatMap(target => target.variants).length, 150);

async function load(root, entry) {
  return import(pathToFileURL(resolve(root, entry)).href);
}

async function loadApi(root) {
  await load(root, "src/core/engines/sound-first.ts");
  return load(root, "src/index.ts");
}

const baseline = await loadApi(values.baseline);
const api = await loadApi(values.prototype);
const config = { ...api.englishConfig, rootEngine: "sound-first" };
const baselineConfig = { ...baseline.englishConfig, rootEngine: "sound-first" };
const baselineGen = baseline.createGenerator(baselineConfig);
const referenceOff = baseline.createGenerator({
  ...baselineConfig,
  syllableStructure: {
    ...baselineConfig.syllableStructure,
    letterLengthTargets: undefined,
    letterLengthRelaxedAfter: undefined,
  },
});
assert.equal(JSON.stringify(config), JSON.stringify(baselineConfig));
const generators = {
  control: api.createGenerator(config),
  noTarget: api.createGenerator({ ...config, experimentalWrittenTargeting: "off" }),
  respell: api.createGenerator({ ...config, experimentalWrittenTargeting: "respell" }),
};
const armNames = Object.keys(generators);
const { resolveLetterLengthBounds } = await load(values.prototype, "src/core/length-semantics.ts");
const letterBands = config.syllableStructure.letterLengthTargets;
const codeForSound = new Map(api.LEGACY_ENGLISH_IDENTITIES.map(phone => [phone.sound, phone.legacyArpabet]));
codeForSound.set("iː", "IY");
codeForSound.set("ɡ", "G");

const SIZE = 2 ** 32;
function keyPart(value) {
  return Math.floor(value * SIZE).toString(16).padStart(8, "0");
}

function generate(generator, hi, lo, key, trace = true) {
  let consumed = 0;
  const result = generator.generateWord({
    ...profile.options,
    rand: () => {
      assert(consumed < 2, "A generator consumed a third caller RNG value");
      return consumed++ === 0 ? hi : lo;
    },
    trace,
  });
  assert.equal(consumed, 2);
  if (trace) {
    assert.equal(result.trace.random.key, key);
    assert.equal(result.trace.engine, "sound-first");
  }
  return result;
}

function syllables(sounds) {
  const positions = ["onset", "nucleus", "coda"];
  return sounds.map(syllable => {
    const fields = positions.map(position => [
      position,
      syllable[position].map(phone => typeof phone === "string" ? phone : phone.sound),
    ]);
    return { ...Object.fromEntries(fields), ...(syllable.stress ? { stress: syllable.stress } : {}) };
  });
}

function realizedAffixes(realization) {
  if (!realization) return [];
  return ["prefix", "suffix"].flatMap(role => {
    const form = realization[role];
    if (!form) return [];
    return [{
      role,
      planned: form.planned.written,
      plannedPhones: form.planned.phonemes,
      written: form.resolved.written,
      phones: form.resolved.phonemes,
      allomorphIndex: form.allomorphIndex,
      emitted: realization.emittedParts?.find(part => part.role === role)?.text,
    }];
  });
}

function armProjection(word) {
  const { trace, lexical } = word;
  assert(lexical && trace.baseSpelling && trace.selection);
  const affixes = realizedAffixes(trace.morphology?.realization);
  assert.equal(affixes.length > 0, trace.summary.morphologyApplied);
  const root = {
    word: trace.baseSpelling.surface,
    syllables: syllables(lexical.root),
    scoreLetters: trace.selection.selected.letters,
  };
  return {
    word: word.written.clean,
    ipa: word.pronunciation,
    root,
    lexicalSyllables: syllables(lexical.syllables),
    rootSyllableStart: lexical.rootSyllableStart,
    surfaceSyllables: syllables(word.syllables),
    affixes,
    selectedAttempt: trace.selection.selectedAttempt,
    selectedSpelling: trace.writtenTargeting?.selectedSpelling ?? null,
  };
}

function attemptProjection(attempt) {
  return {
    index: attempt.index,
    outcome: attempt.outcome,
    proposalRoot: syllables(attempt.proposalRoot),
    root: syllables(attempt.root),
    assembled: syllables(attempt.assembled),
    affixes: realizedAffixes(attempt.affixes),
  };
}

// #562 normalization: lexical segments, schwa distinct from STRUT, and
// lexical stress on multisyllables. Preserve the same unsupported /ɜ/ case.
function normalizedReading(form) {
  const monosyllable = form.length === 1;
  const tokens = [];
  for (const { onset, nucleus, coda, stress } of form) {
    const slotStress = stress === "ˈ" ? 1 : stress === "ˌ" ? 2 : 0;
    for (const [phones, isVowel] of [[onset, false], [nucleus, true], [coda, false]]) {
      for (const phone of phones) {
        const sound = phone.replace(/ʰ$/u, "");
        let token = codeForSound.get(sound);
        if (!token || sound === "ɜ") return null;
        if (sound === "ə") token = "AH-schwa";
        if (sound === "ʌ") token = "AH-strut";
        if (sound === "ɚ") token = "ER-rhotic";
        tokens.push(isVowel && !monosyllable ? token + slotStress : token);
      }
    }
  }
  return tokens.join(" ");
}

function targetHit(arm) {
  const target = Object.hasOwn(reference.targets, arm.word) && reference.targets[arm.word];
  if (!target) return { state: "off-list" };
  const reading = normalizedReading(arm.lexicalSyllables);
  return {
    state: reading === null ? "unmapped" : target.variants.some(variant => variant.normalized === reading) ? "match" : "wrong",
    reading,
    first: reading === target.first,
    surface: target.variants.some(variant => variant.normalized === normalizedReading(arm.surfaceSyllables)),
  };
}

const add = (object, property, count = 1) => { object[property] = (object[property] ?? 0) + count; };
const sum = numbers => numbers.reduce((total, number) => total + number, 0);
const stable = JSON.stringify;
const same = (a, b) => stable(a) === stable(b);

function affixIdentity(affixes) {
  return affixes.map(({ emitted, ...affix }) => affix);
}

function armStats() {
  return {
    draws: 0, attempts: 0, executedAttempts: {}, selectedAttempts: {}, writerCalls: 0, writerCallsByDraw: {}, writerCallsByPhase: {},
    writerVetoes: 0, drawsWithWriterVeto: 0, soundRejections: 0, soundRejectionsByPolicy: {},
    spellingRetries: 0, selectedSpellingRetries: 0, drawsWithSpellingRetries: 0,
    fallbacks: 0, acceptance: {}, affixCounts: {}, rootLetters: {}, scoredRootLetters: {},
    rootLengthBands: {}, scoredLengthBands: {}, finalLetters: {}, rootMonosyllableLetters: {}, finalMonosyllableLetters: {},
    targetStates: {}, targetHits: {},
    spellings: new Set(), rootSpellings: new Set(),
  };
}

function writerEvidence(word) {
  const { selection, writtenTargeting } = word.trace;
  if (!writtenTargeting) {
    const writerCalls = sum(selection.proposedLengths.map(lengths => lengths.count));
    return { writerCalls, retries: 0, selectedRetry: false, writerVetoes: 0, soundRejections: null };
  }

  const { attempts, writerVetoes, soundRejections, writerCalls, selectedSpelling } = writtenTargeting;
  assert.equal(attempts.length, selection.attemptsExecuted);
  assert.equal(attempts.filter(attempt => attempt.outcome === "writer-veto").length, writerVetoes);
  assert.equal(attempts.filter(attempt => attempt.outcome === "sound-rejection").length, soundRejections);
  const byPhase = {};
  let retries = 0;
  let selectedRetry = false;
  for (const attempt of attempts) {
    retries += Math.max(attempt.candidates.length - 1, 0);
    for (const candidate of attempt.candidates) add(byPhase, candidate.phase);
    if (attempt.index === selection.selectedAttempt) {
      const selected = attempt.candidates.find(candidate => candidate.index === selectedSpelling);
      assert(selected);
      selectedRetry = selected.index > 0;
    }
  }
  assert.equal(sum(Object.values(byPhase)), writerCalls);
  return { writerCalls, retries, selectedRetry, writerVetoes, soundRejections, byPhase };
}

function lengthBand(letterCount, rootSyllableCount) {
  const [min, peakMin, peakMax, max] = resolveLetterLengthBounds(letterBands, rootSyllableCount);
  if (letterCount < min) return "below";
  if (letterCount > max) return "above";
  return letterCount >= peakMin && letterCount <= peakMax ? "peak" : "within";
}

function countArm(stats, word, arm, target, writer) {
  const selected = word.trace.selection;
  stats.draws++;
  stats.attempts += selected.attemptsExecuted;
  add(stats.executedAttempts, selected.attemptsExecuted);
  add(stats.selectedAttempts, selected.selectedAttempt);
  stats.writerCalls += writer.writerCalls;
  add(stats.writerCallsByDraw, writer.writerCalls);
  for (const [phase, calls] of Object.entries(writer.byPhase ?? { selection: writer.writerCalls })) {
    add(stats.writerCallsByPhase, phase, calls);
  }
  stats.writerVetoes += writer.writerVetoes;
  stats.drawsWithWriterVeto += Number(writer.writerVetoes > 0);
  if (writer.soundRejections !== null) {
    stats.soundRejections += writer.soundRejections;
    add(stats.soundRejectionsByPolicy, "explicit", writer.soundRejections);
  } else {
    add(stats.soundRejectionsByPolicy, "pruned", selected.attemptsExecuted - writer.writerCalls);
  }
  stats.spellingRetries += writer.retries;
  stats.selectedSpellingRetries += Number(writer.selectedRetry);
  stats.drawsWithSpellingRetries += Number(writer.retries > 0);
  stats.fallbacks += Number(selected.status === "fallback");
  const acceptance = selected.scheduledRelaxedAfter !== undefined ? "scheduled" : selected.acceptedBy ?? "fallback";
  add(stats.acceptance, acceptance);
  add(stats.affixCounts, arm.affixes.length);
  add(stats.rootLetters, arm.root.word.length);
  add(stats.scoredRootLetters, arm.root.scoreLetters);
  add(stats.rootLengthBands, lengthBand(arm.root.word.length, arm.root.syllables.length));
  add(stats.scoredLengthBands, lengthBand(arm.root.scoreLetters, arm.root.syllables.length));
  add(stats.finalLetters, arm.word.length);
  if (arm.root.syllables.length === 1) add(stats.rootMonosyllableLetters, arm.root.word.length);
  if (arm.surfaceSyllables.length === 1) add(stats.finalMonosyllableLetters, arm.word.length);
  stats.spellings.add(arm.word);
  stats.rootSpellings.add(arm.root.word);
  add(stats.targetStates, target.state);
  if (target.state === "off-list") return;
  const hit = stats.targetHits[arm.word] ??= { match: 0, wrong: 0, unmapped: 0, first: 0, surface: 0 };
  hit[target.state]++;
  hit.first += Number(target.first);
  hit.surface += Number(target.surface);
  if (target.state === "wrong") add(hit.wrongReadings ??= {}, target.reading);
}

function pairStats() {
  return {
    draws: 0, changedSelectedAttempt: 0, changedRoot: 0, changedRealizedAffixes: 0, changedLexicalWord: 0,
    changedRootSpelling: 0, changedSpelling: 0, changedIPA: 0, changedSpellingOrIPA: 0,
    rootAndAffixesHeldSpellingChanged: 0, sameIPAChangedSpelling: 0, changedAffixStatus: 0,
    targetTransitions: {}, rootLetterTransitions: {}, finalLetterTransitions: {},
  };
}

function countPair(stats, left, right, leftHit, rightHit) {
  const changedRoot = !same(left.root.syllables, right.root.syllables);
  const changedAffixes = !same(affixIdentity(left.affixes), affixIdentity(right.affixes));
  const changedSpelling = left.word !== right.word;
  const changedIPA = left.ipa !== right.ipa;
  stats.draws++;
  stats.changedSelectedAttempt += Number(left.selectedAttempt !== right.selectedAttempt);
  stats.changedRoot += Number(changedRoot);
  stats.changedRealizedAffixes += Number(changedAffixes);
  stats.changedLexicalWord += Number(!same(left.lexicalSyllables, right.lexicalSyllables));
  stats.changedRootSpelling += Number(left.root.word !== right.root.word);
  stats.changedSpelling += Number(changedSpelling);
  stats.changedIPA += Number(changedIPA);
  stats.changedSpellingOrIPA += Number(changedSpelling || changedIPA);
  stats.rootAndAffixesHeldSpellingChanged += Number(!changedRoot && !changedAffixes && changedSpelling);
  stats.sameIPAChangedSpelling += Number(!changedIPA && changedSpelling);
  stats.changedAffixStatus += Number(Boolean(left.affixes.length) !== Boolean(right.affixes.length));
  add(stats.targetTransitions, leftHit.state + " -> " + rightHit.state);
  add(stats.rootLetterTransitions, left.root.word.length + " -> " + right.root.word.length);
  add(stats.finalLetterTransitions, left.word.length + " -> " + right.word.length);
}

function witnessKinds(words, arms, hits, evidence, firstSoundEligible) {
  const { control, noTarget, respell } = arms;
  const kinds = [];
  if (words.control.trace.selection.scheduledRelaxedAfter !== undefined) {
    kinds.push("control-scheduled");
    if (control.word !== noTarget.word) kinds.push("control-scheduled-output-changed");
  }
  if (control.selectedAttempt !== noTarget.selectedAttempt) kinds.push("off-root-index-changed");
  if (noTarget.root.word.length < 2) kinds.push("off-sub-two-letter-root");
  if (respell.root.syllables.length && noTarget.root.word.length < 2 && respell.root.word.length >= 2) {
    kinds.push("respell-removes-sub-two-letter-root");
  }
  if (evidence.respell.selectedRetry) {
    kinds.push("respell-retry-selected");
    if (respell.selectedAttempt === firstSoundEligible?.index) kinds.push("respell-keeps-first-eligible");
    if (!same(respell.root.syllables, noTarget.root.syllables)) kinds.push("respell-selected-retry-lexical-change");
    else if (same(affixIdentity(respell.affixes), affixIdentity(noTarget.affixes)) && respell.word !== noTarget.word && respell.ipa === noTarget.ipa) {
      kinds.push("respell-only-spelling-changed");
    }
  }
  if (evidence.respell.writerVetoes) {
    kinds.push("writer-veto");
    if (respell.selectedAttempt !== noTarget.selectedAttempt) kinds.push("writer-veto-root-index-changed");
    if (respell.affixes.length) kinds.push("writer-veto-affixed");
  }
  if (words.respell.trace.selection.status === "fallback") kinds.push("respell-fallback");
  if (hits.respell.state === "match" && hits.control.state !== "match") kinds.push("respell-exact-gain");
  if (hits.respell.state !== "match" && hits.control.state === "match") kinds.push("respell-exact-loss");
  if (hits.noTarget.state === "match" && hits.control.state !== "match") kinds.push("off-exact-gain");
  if (hits.noTarget.state !== "match" && hits.control.state === "match") kinds.push("off-exact-loss");
  return kinds;
}

function bins(histogram) {
  return { 2: histogram[2] ?? 0, 3: histogram[3] ?? 0, "<=3": sum([0, 1, 2, 3].map(length => histogram[length] ?? 0)) };
}

function compactArm({ spellings, rootSpellings, ...stats }) {
  assert.equal(sum(Object.values(stats.finalLetters)), stats.draws);
  assert.equal(sum(Object.values(stats.rootLetters)), stats.draws);
  assert.equal(sum(Object.values(stats.targetStates)), stats.draws);
  assert.equal(sum(Object.values(stats.acceptance)), stats.draws);
  return {
    ...stats, distinctSpellings: spellings.size, distinctRootSpellings: rootSpellings.size,
    finalBins: bins(stats.finalLetters), finalMonosyllableBins: bins(stats.finalMonosyllableLetters),
    rootBins: bins(stats.rootLetters), rootMonosyllableBins: bins(stats.rootMonosyllableLetters),
  };
}

function offReferenceEvidence(word) {
  const { selectedAttempt, attemptsExecuted } = word.trace.selection;
  return { spelling: word.written.clean, ipa: word.pronunciation, selectedAttempt, attemptsExecuted };
}

if (values["audit-off"]) {
  const rand = api.createSeededRng(seed);
  const differences = {};
  const examples = [];
  for (let draw = 0; draw < draws; draw++) {
    const hi = rand();
    const lo = rand();
    const key = keyPart(hi) + keyPart(lo);
    const off = offReferenceEvidence(generate(generators.noTarget, hi, lo, key));
    const disabled = offReferenceEvidence(generate(referenceOff, hi, lo, key));
    if (same(off, disabled)) continue;
    for (const field of Object.keys(off)) {
      if (off[field] !== disabled[field]) add(differences, field);
    }
    if (examples.length < 10) examples.push({ draw, key, off, disabled });
  }
  const result = { profile: profile.id, seed, draws, differences, examples };
  mkdirSync(join(values.out, "controls"), { recursive: true });
  writeFileSync(join(values.out, "controls", profile.id + "-" + seed + ".json"), stable(result) + "\n");
  console.log(stable(result));
  process.exit(0);
}

const tallies = Object.fromEntries(armNames.map(arm => [arm, { all: armStats(), bare: armStats(), affixed: armStats() }]));
const comparisons = [["control", "noTarget"], ["control", "respell"], ["noTarget", "respell"]];
const paired = Object.fromEntries(comparisons.map(pair => [pair.join(" -> "), pairStats()]));
const fileBase = profile.id + "-" + seed;
const keyHash = createHash("sha256");
const controlHash = createHash("sha256");
const keys = new Set();
const witnesses = {};
const witnessesDir = resolve(values.scratch, fileBase);
mkdirSync(witnessesDir, { recursive: true });
mkdirSync(join(values.out, "projections"), { recursive: true });
mkdirSync(join(values.out, "streams"), { recursive: true });
const projectionPath = join(values.out, "projections", fileBase + ".jsonl.gz");
const partialPath = projectionPath + ".partial";
const gzip = createGzip({ level: 4 });
const output = gzip.pipe(createWriteStream(partialPath));

const rand = api.createSeededRng(seed);
const baselineRand = baseline.createSeededRng(seed);
let traceToggles = 0;
let firstEligibleExists = 0;
const started = performance.now();
for (let draw = 0; draw < draws; draw++) {
  const hi = rand();
  const lo = rand();
  const key = keyPart(hi) + keyPart(lo);
  assert.equal(key, keyPart(baselineRand()) + keyPart(baselineRand()));
  assert(!keys.has(key), "Duplicate word key");
  keys.add(key);
  keyHash.update(key + "\n");

  const words = Object.fromEntries(armNames.map(name => [name, generate(generators[name], hi, lo, key)]));
  const priorControl = generate(baselineGen, hi, lo, key);
  const control = stable(words.control);
  assert(control === stable(priorControl), profile.id + " " + seed + " draw " + draw + " changed shipped-control trace");
  controlHash.update(control + "\n");

  // Spread trace independence checks across the stream and hit every arm.
  if (draw < 20 || draw % 257 === 0) {
    for (const name of armNames) {
      const { trace, ...traced } = words[name];
      assert.deepEqual(generate(generators[name], hi, lo, key, false), traced);
      traceToggles++;
    }
  }

  for (const name of ["noTarget", "respell"]) {
    const { trace } = words[name];
    assert(trace.writtenTargeting, "Expected patched public WordTrace.writtenTargeting");
    assert.equal(trace.syllableCount, words.control.trace.syllableCount);
    assert.equal(trace.targetPhonemeCount, words.control.trace.targetPhonemeCount);
    for (const field of ["template", "prefix", "suffix", "syllableReduction"]) {
      assert.equal(trace.morphology?.[field], words.control.trace.morphology?.[field]);
    }
  }

  const noTargetAttempts = words.noTarget.trace.writtenTargeting.attempts;
  const respellAttempts = words.respell.trace.writtenTargeting.attempts;
  const firstProposal = attemptProjection(noTargetAttempts[0]);
  const respellProposal = attemptProjection(respellAttempts[0]);
  for (const field of ["proposalRoot", "root", "assembled", "affixes"]) {
    assert.deepEqual(firstProposal[field], respellProposal[field]);
  }
  const firstEligible = noTargetAttempts.find(attempt => attempt.outcome !== "sound-rejection");
  const firstSoundEligible = firstEligible ? attemptProjection(firstEligible) : null;
  firstEligibleExists += Number(firstSoundEligible !== null);

  const arms = Object.fromEntries(armNames.map(name => [name, armProjection(words[name])]));
  const hits = Object.fromEntries(armNames.map(name => [name, targetHit(arms[name])]));
  const evidence = Object.fromEntries(armNames.map(name => [name, writerEvidence(words[name])]));
  for (const name of armNames) {
    const args = [words[name], arms[name], hits[name], evidence[name]];
    countArm(tallies[name].all, ...args);
    countArm(tallies[name][arms[name].affixes.length ? "affixed" : "bare"], ...args);
  }
  for (const [left, right] of comparisons) {
    countPair(paired[[left, right].join(" -> ")], arms[left], arms[right], hits[left], hits[right]);
  }

  const row = {
    profile: profile.id, mode: profile.options.mode, morphology: profile.options.morphology,
    seed, draw, key, arms, firstProposal, firstSoundEligible,
  };
  if (!gzip.write(stable(row) + "\n")) await once(gzip, "drain");

  const newKinds = witnessKinds(words, arms, hits, evidence, firstSoundEligible).filter(kind => !witnesses[kind]);
  if (newKinds.length > 0) {
    const file = draw + "-" + key + ".json";
    writeFileSync(join(witnessesDir, file), stable({ ...row, kinds: newKinds, words, hits }) + "\n");
    for (const kind of newKinds) witnesses[kind] = { draw, key, file, arms, hits };
  }
}
gzip.end();
await finished(output);
renameSync(partialPath, projectionPath);

const keyDigest = keyHash.digest("hex");
if (draws === 10_000) assert.equal(keyDigest, reference.keyDigests[profile.id][seed]);
const report = {
  profile: profile.id, options: profile.options, seed, draws,
  keyDigest, controlDigest: controlHash.digest("hex"),
  fullWordControlEqual: draws, traceToggles, firstEligibleExists,
  runtime: process.version, seconds: Number(((performance.now() - started) / 1000).toFixed(2)),
  arms: Object.fromEntries(armNames.map(name => [
    name, Object.fromEntries(Object.entries(tallies[name]).map(([part, stats]) => [part, compactArm(stats)])),
  ])),
  paired, witnesses,
};
const streamPath = join(values.out, "streams", fileBase + ".json");
writeFileSync(streamPath + ".partial", stable(report) + "\n");
renameSync(streamPath + ".partial", streamPath);
console.log(profile.id, seed, draws, report.seconds + "s");
