import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";

const { values } = parseArgs({ options: {
  root: { type: "string", default: "./main" }, cmu: { type: "string" },
  out: { type: "string" }, draws: { type: "string" }, profile: { type: "string" },
  seed: { type: "string" },
} });
assert(values.cmu && values.out, "--cmu and --out are required");
const root = resolve(values.root);
const load = file => import(pathToFileURL(join(root, file)).href);
const api = await load("src/index.ts");
const { parseCmuRecords, VOWELS, selectCompatibleCmu } = await load("evaluation/corpus/cmu.ts");
const { loadCommonWordsFromDemoWorker } = await load("scripts/lib/common-word-coverage-core.mjs");
const protocol = JSON.parse(readFileSync(join(root, "evaluation/quality/protocol.json")));
const profiles = [
  ...protocol.profiles.filter(profile => profile.id !== "monosyllables-bare"),
  { ...protocol.profiles.find(profile => profile.id === "text-default"), id: "text-bare", options: { mode: "text", morphology: false } },
];
const sampleSize = values.draws === undefined ? protocol.wordsPerReplicate : Number(values.draws);
assert(Number.isSafeInteger(sampleSize) && sampleSize > 0);
const sha256 = value => createHash("sha256").update(value).digest("hex");
const raw = readFileSync(values.cmu);
const cmuDigest = "81917843c7f44ce2b094ac63873c2c7a4cf802040792c455ba3ca406891c3d22";
assert.equal(sha256(raw), cmuDigest);
const targetSpellings = loadCommonWordsFromDemoWorker(readFileSync(join(root, "demo/commonWordsWorker.js"), "utf8"));
assert.equal(new Set(targetSpellings).size, 100);

function normalizedCmu(phones) {
  const monosyllable = phones.filter(phone => phone.kind === "vowel").length === 1;
  return phones.map(phone => {
    if (phone.kind === "consonant") return phone.base;
    const vowel = phone.base === "AH" ? (phone.stress === 0 ? "AH-schwa" : "AH-strut")
      : phone.base === "ER" ? "ER-rhotic" : phone.base;
    return monosyllable ? vowel : vowel + phone.stress;
  }).join(" ");
}

const cmuRecords = parseCmuRecords(raw.toString("utf8"));
const targetReadings = Object.fromEntries(targetSpellings.map(spelling => [spelling, { first: null, variants: [] }]));
for (const entry of selectCompatibleCmu(cmuRecords).entries) {
  const target = Object.hasOwn(targetReadings, entry.spelling) && targetReadings[entry.spelling];
  if (target) target.first = normalizedCmu(entry.phones);
}
for (const record of cmuRecords) {
  if (record.kind !== "entry" || !record.headword) continue;
  const target = Object.hasOwn(targetReadings, record.headword) && targetReadings[record.headword];
  if (!target) continue;
  const phones = record.tokens.map(token => token.phone);
  if (phones.some(phone => !phone) || !phones.some(phone => phone.kind === "vowel")) continue;
  target.variants.push({ label: record.label, phones: phones.map(phone => phone.raw).join(" "), normalized: normalizedCmu(phones),
    stressless: phones.map(phone => phone.base).join(" ") });
}
assert(Object.values(targetReadings).every(target => target.first && target.variants.length && target.variants.some(item => item.normalized === target.first)));

const codeForSound = new Map(api.LEGACY_ENGLISH_IDENTITIES.map(phone => [phone.sound, phone.legacyArpabet]));
codeForSound.set("iː", "IY");
codeForSound.set("ɡ", "G");
function normalizedGenerated(syllables) {
  const monosyllable = syllables.length === 1;
  const tokens = [];
  for (const { onset, nucleus, coda, stress } of syllables) {
    const slotStress = stress === "ˈ" ? 1 : stress === "ˌ" ? 2 : 0;
    for (const [phones, isVowel] of [[onset, false], [nucleus, true], [coda, false]]) {
      for (const phone of phones) {
        const sound = phone.sound.replace(/ʰ$/u, "");
        let token = codeForSound.get(sound);
        if (!token || sound === "ɜ") return null;
        if (sound === "ə") token = "AH-schwa";
        if (sound === "ʌ") token = "AH-strut";
        if (sound === "ɚ") token = "ER-rhotic";
        tokens.push(!isVowel || monosyllable ? token : token + slotStress);
      }
    }
  }
  return tokens.join(" ");
}

const schedule = api.englishConfig.syllableStructure.letterLengthRelaxedAfter;
assert.deepEqual(schedule, { 1: { 2: 5 } });
assert.equal(api.englishConfig.rootEngine, "joint-rime-onset");
assert.deepEqual(api.englishConfig.syllableStructure.letterLengthTargets[1], [2, 4, 6, 8]);
const offConfig = { ...api.englishConfig, syllableStructure: { ...api.englishConfig.syllableStructure, letterLengthRelaxedAfter: undefined } };
const { letterLengthRelaxedAfter: _, ...onRules } = api.englishConfig.syllableStructure;
const { letterLengthRelaxedAfter: __, ...offRules } = offConfig.syllableStructure;
assert.deepEqual(onRules, offRules);
const on = api.createGenerator(api.englishConfig);
const off = api.createGenerator(offConfig);

function fromKey(key) {
  const values = key.match(/.{8}/g).map(hex => parseInt(hex, 16) / 2 ** 32);
  let next = 0;
  return () => { assert(next < values.length, "The public generator consumed a third draw"); return values[next++]; };
}
const add = (object, key) => { object[key] = (object[key] ?? 0) + 1; };
function classify(word) {
  const spelling = word.written.clean;
  const target = Object.hasOwn(targetReadings, spelling) && targetReadings[spelling];
  if (!target) return { state: "off-list" };
  assert(word.lexical);
  const lexical = normalizedGenerated(word.lexical.syllables);
  const surface = normalizedGenerated(word.syllables);
  const observed = api.observeWordIdentity(word, { sourceProfile: "english-legacy-v1", layer: "surface" });
  const projection = api.projectLegacyArpabet(observed);
  const coarseSurface = projection.complete ? projection.items.map(item => item.token).join(" ") : null;
  return {
    state: lexical === null ? "unmapped" : target.variants.some(variant => variant.normalized === lexical) ? "match" : "wrong",
    first: lexical === target.first,
    lexical, surface,
    surfaceMatch: target.variants.some(variant => variant.normalized === surface),
    coarseSurfaceMatch: target.variants.some(variant => variant.stressless === coarseSurface),
  };
}

function newTotals() {
  return {
    draws: 0, rootMonosyllables: 0, finishedMonosyllables: 0, scheduled: 0,
    acceptance: {}, rootLetterLengths: {}, finalLetterLengths: {}, finalMonosyllableLetterLengths: {},
    scheduledFinalLetterLengths: {}, scheduledSelectedAttempts: {},
    attemptsExecuted: 0, targetHits: {}, targetStates: {},
  };
}
function addWord(stats, word, target) {
  const { selection: s } = word.trace;
  const spelling = word.written.clean;
  stats.draws++;
  stats.attemptsExecuted += s.attemptsExecuted;
  add(stats.acceptance, s.acceptedBy ?? "fallback");
  if (s.selected.syllables === 1) stats.rootMonosyllables++;
  add(stats.rootLetterLengths, s.selected.letters);
  add(stats.finalLetterLengths, spelling.length);
  if (word.syllables.length === 1) {
    stats.finishedMonosyllables++;
    add(stats.finalMonosyllableLetterLengths, spelling.length);
  }
  if (s.scheduledRelaxedAfter !== undefined) {
    stats.scheduled++;
    add(stats.scheduledFinalLetterLengths, spelling.length);
    add(stats.scheduledSelectedAttempts, s.selectedAttempt);
  }
  add(stats.targetStates, target.state);
  if (target.state === "off-list") return;
  const entry = stats.targetHits[spelling] ??= { spelling: 0, match: 0, wrong: 0, unmapped: 0, first: 0, surface: 0, coarseSurface: 0, wrongReadings: {} };
  entry.spelling++;
  entry[target.state]++;
  entry.first += Number(target.first);
  entry.surface += Number(target.surfaceMatch);
  entry.coarseSurface += Number(target.coarseSurfaceMatch);
  if (target.state === "wrong") add(entry.wrongReadings, target.lexical);
}
function newPairTotals() {
  return { keys: 0, differentAttempt: 0, differentOutput: 0, differentSpelling: 0, differentIpa: 0,
    shorter: 0, sameLength: 0, longer: 0, lengthTransitions: {}, targetTransitions: {}, moversBySpelling: {} };
}
function addPair(stats, a, b, targetA, targetB) {
  stats.keys++;
  stats.differentAttempt += Number(a.trace.selection.selectedAttempt !== b.trace.selection.selectedAttempt);
  const spell = a.written.clean !== b.written.clean;
  const ipa = a.pronunciation !== b.pronunciation;
  if (!spell && !ipa) return;
  stats.differentOutput++;
  stats.differentSpelling += Number(spell);
  stats.differentIpa += Number(ipa);
  const lengthA = a.written.clean.length;
  const lengthB = b.written.clean.length;
  stats[lengthA < lengthB ? "shorter" : lengthA > lengthB ? "longer" : "sameLength"]++;
  add(stats.lengthTransitions, lengthB + " -> " + lengthA);
  add(stats.targetTransitions, targetB.state + " -> " + targetA.state);
  for (const [arm, word, target] of [["on", a, targetA], ["off", b, targetB]]) {
    if (target.state !== "off-list") add(stats.moversBySpelling, word.written.clean + "/" + arm + "/" + target.state);
  }
}

function affix(word) {
  const realization = word.trace.morphology?.realization;
  const affixed = Boolean(realization?.prefix || realization?.suffix);
  assert.equal(affixed, word.trace.summary.morphologyApplied);
  return affixed ? "affixed" : "bare";
}

function stream(profile, seed) {
  const rng = api.createSeededRng(seed);
  const armMap = { shared: "on", "lexicon-only": profile.options.mode === "lexicon" ? "on" : "off", disabled: "off" };
  const tallies = Object.fromEntries(["on", "off"].map(arm =>
    [arm, Object.fromEntries(["all", "bare", "affixed"].map(part => [part, newTotals()]))]));
  const pairs = Object.fromEntries(["all", "bare", "affixed"].map(part => [part, newPairTotals()]));
  const controlHash = createHash("sha256");
  const keyHash = createHash("sha256");
  const keys = new Set();
  const witnesses = {};
  const controls = { ordinary: 0, scheduled: 0 };
  let callsPerWord = 0;
  const rand = () => { callsPerWord++; return rng(); };
  for (let drawIndex = 0; drawIndex < sampleSize; drawIndex++) {
    callsPerWord = 0;
    const options = { ...profile.options, rand, trace: true };
    const a = api.generateWord(options);
    assert.equal(callsPerWord, 2);
    const key = a.trace.random.key;
    assert(!keys.has(key), "Duplicate word key in one stream");
    keys.add(key);
    keyHash.update(key + "\n");
    const b = off.generateWord({ ...options, rand: fromKey(key) });
    assert.equal(b.trace.random.key, key);
    const s = a.trace.selection;
    const t = b.trace.selection;
    const scheduled = s.scheduledRelaxedAfter !== undefined;
    assert.equal(t.scheduledRelaxedAfter, undefined);
    assert.equal(a.trace.engine, "joint-rime-onset");
    assert.equal(b.trace.engine, "joint-rime-onset");
    assert.equal(a.trace.syllableCount, b.trace.syllableCount);
    assert.equal(a.trace.targetPhonemeCount, b.trace.targetPhonemeCount);
    const part = affix(a);
    assert.equal(part, affix(b));
    if (scheduled) {
      assert.equal(s.scheduledRelaxedAfter, 5);
      assert.equal(s.status, "accepted");
      assert.equal(s.acceptedBy, "relaxed");
      assert.equal(s.selected.syllables, 1);
      assert.equal(s.selected.letters, 2);
      assert(s.selectedAttempt >= 5);
      assert(s.selected.score.letterPenalty > s.criteria.relaxedLetterPenalty);
      assert.equal(s.selected.score.phonemeDistance, 0);
      assert(t.attemptsExecuted >= s.attemptsExecuted);
    }
    if (drawIndex < 24 || scheduled && controls.scheduled < 2) {
      const copies = {
        on: () => on.generateWord({ ...options, rand: fromKey(key) }),
        off: () => off.generateWord({ ...options, rand: fromKey(key) }),
      };
      const expected = { on: a, off: b }[armMap["lexicon-only"]];
      const copied = copies[armMap["lexicon-only"]]();
      assert.deepEqual(copied, expected);
      controlHash.update(JSON.stringify(copied) + "\n");
      controls[scheduled ? "scheduled" : "ordinary"]++;
    }
    const targetA = classify(a);
    const targetB = classify(b);
    for (const subgroup of ["all", part]) {
      addWord(tallies.on[subgroup], a, targetA);
      addWord(tallies.off[subgroup], b, targetB);
      addPair(pairs[subgroup], a, b, targetA, targetB);
    }
    const changed = a.written.clean !== b.written.clean || a.pronunciation !== b.pronunciation;
    if (!scheduled) {
      assert(!changed, "Output changed without a scheduled selection");
      assert.equal(s.selectedAttempt, t.selectedAttempt);
      assert.equal(s.attemptsExecuted, t.attemptsExecuted);
    }
    if (!changed) continue;
    const witness = kind => {
      witnesses[part + "/" + kind] ??= { drawIndex, key, on: { target: targetA, word: a }, off: { target: targetB, word: b } };
    };
    witness("any-change");
    if (targetA.state === "match" && targetB.state !== "match") witness("exact-gain");
    if (targetA.state === "wrong") witness("on-wrong");
    if (targetB.state === "match" && targetA.state !== "match") witness("exact-loss");
    if (targetB.state === "wrong") witness("off-wrong");
    if (a.written.clean.length > 3) witness("on-longer-than-3-letters");
  }
  const { mode, morphology } = profile.options;
  console.log([profile.id, seed, sampleSize, tallies.on.all.scheduled, pairs.all.differentOutput, tallies.on.all.targetStates.match ?? 0, tallies.off.all.targetStates.match ?? 0].join("\t"));
  return { profile: profile.id, options: { mode, morphology }, seed, sampleSize, armMap,
    keyDigest: keyHash.digest("hex"), controls, controlDigest: controlHash.digest("hex"), tallies, pairs, witnesses };
}

mkdirSync(values.out, { recursive: true });
const metadata = { commit: "413d69c3f0764da4ed902553be8bff8316aa3944", runtime: process.versions, sampleSize, cmuDigest, targetReadings, profiles: profiles.map(p => ({ id: p.id, options: p.options, seeds: p.seeds.development })) };
const selected = profiles.filter(profile => !values.profile || profile.id === values.profile);
assert(selected.length);
for (const profile of selected) {
  const seeds = profile.seeds.development.filter(seed => !values.seed || seed === Number(values.seed));
  assert(seeds.length, "Only the designated development seeds are permitted");
  for (const seed of seeds) {
    const report = stream(profile, seed);
    writeFileSync(join(values.out, `${profile.id}-${seed}.json`), JSON.stringify({ metadata, ...report }) + "\n", { flag: "wx" });
  }
}
