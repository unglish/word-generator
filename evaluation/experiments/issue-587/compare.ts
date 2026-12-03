/** Paired, evaluation-only #587 study. Run from the repository root. */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { gzipSync } from "node:zlib";
import { parseArgs } from "node:util";
import { createSeededRng, englishConfig, generateWord } from "../../../src/index.js";
import { CMU_ROOT_SYLLABIFICATION_V1, configClusterLicense, inferSyllables, suppliedSyllables,
  type SyllableIndices } from "../../corpus/syllabified-reference.js";
import { cmuLegacyEnglishAdapter, type MappedPhone } from "../../corpus/variety-adapter.js";
import { createSpellingCueCounts, observeSpellingCues } from "./spelling-cues.js";
import { createWeightRepairStudy } from "./weight-repair.js";

const { values } = parseArgs({ options: { out: { type: "string" }, "words-per-seed": { type: "string" } } });
assert.ok(values.out, "Pass --out DIRECTORY");
const out = resolve(values.out);
mkdirSync(out, { recursive: true });
const protocol = JSON.parse(readFileSync(new URL("../../quality/protocol.json", import.meta.url), "utf8"));
const profile = protocol.profiles.find((p: { id: string }) => p.id === "lexicon-bare");
const wordsPerSeed = Number(values["words-per-seed"] ?? protocol.wordsPerReplicate);
assert.ok(Number.isSafeInteger(wordsPerSeed) && wordsPerSeed > 0);
const onsetBytes = readFileSync(new URL("./audited-onsets.json", import.meta.url));
const minimumThree = new Set<string>(JSON.parse(onsetBytes.toString()));
assert.equal(minimumThree.size, 65);
const license = configClusterLicense(englishConfig);
const inventories = { minimumThree, frozen: new Set<string>(), audited: new Set<string>(), configLicense: license };
const spelling = createSpellingCueCounts();
const effects = createWeightRepairStudy();

function counters() {
  return { words: 0, polysyllables: 0, changedWords: 0, boundaries: 0, changedBoundaries: 0,
    codaToOnset: 0, onsetToCoda: 0, noGuardedSplitWords: 0, rawEngineBoundaries: 0,
    rawEngineChangedBoundaries: 0, rawEngineChangedWords: 0, planVsRawSplitDifferences: 0 };
}
type Counts = ReturnType<typeof counters>;
type Hist = Record<string, number>;
function count(hist: Hist, key: string) { hist[key] = (hist[key] ?? 0) + 1; }
const perSeed: Record<string, Counts> = {};
const byCluster: Record<string, { boundaries: number; changed: number }> = {};
const moves: Hist = {};
const legality: Hist = {};
const guarded: Hist = {};
const byRootLength: Record<string, { words: number; changed: number }> = {};
const witnesses: Record<string, unknown> = {};
const traceCases = new Map<string, unknown>();
const fingerprints: Record<string, string> = {};

function slots(s: SyllableIndices) { return [...s.onset, ...s.nucleus, ...s.coda]; }
function render(phones: MappedPhone[], syllables: SyllableIndices[]) {
  return syllables.map(s => slots(s).map(i => phones[i].raw).join("")).join(".");
}
for (const seed of profile.seeds.development as number[]) {
  const rand = createSeededRng(seed);
  const fingerprint = createHash("sha256");
  const batch = perSeed[seed] = counters();
  for (let draw = 0; draw < wordsPerSeed; draw++) {
    const word = generateWord({ ...profile.options, rand, trace: true });
    assert.ok(word.lexical && word.trace);
    assert.equal(word.trace.engine, "joint-rime-onset");
    assert.ok(!word.trace.summary.morphologyApplied);
    const root = word.lexical.root;
    const input = { syllables: root };
    const supplied = suppliedSyllables(input).syllables;
    // The adapter preserves each source identity and index. Only the vowel/consonant kind
    // and consonant comparison code participate in the primary inference.
    const phones = cmuLegacyEnglishAdapter.mapGenerated(input);
    const inferred = inferSyllables(phones, "audited-min3", inventories);
    assert.equal(inferred.status, "inferred", "Unclassifiable root; report an unavailable stratum before using these totals");
    const derived = inferred.syllables;
    assert.deepEqual(derived.flatMap(slots), supplied.flatMap(slots));
    assert.deepEqual(derived.map(s => s.nucleus), supplied.map(s => s.nucleus));
    const observed = effects.observe(word, phones, supplied, derived);
    // Inspect the selected attempt one stage earlier. A plan specifies lengths and
    // the fitted sampler can draw a different length from the available table.
    const stage = word.trace.stages.find(s => s.name === "engineDraws");
    const plans = word.trace.syllablePlans;
    assert.ok(stage && plans);
    assert.equal(stage.after.length, supplied.length);
    assert.equal(plans.length, supplied.length);
    const wrap = (sound: string) => ({ sound });
    const rawInput = { syllables: stage.after.map(s => ({
      onset: s.onset.map(wrap), nucleus: s.nucleus.map(wrap), coda: s.coda.map(wrap),
    })) };
    const rawPhones = cmuLegacyEnglishAdapter.mapGenerated(rawInput);
    const rawSplits = inferSyllables(rawPhones, "audited-min3", inventories);
    assert.equal(rawSplits.status, "inferred");
    let rawMoved = false;
    for (const [i, boundary] of rawSplits.boundaries.entries()) {
      batch.rawEngineBoundaries++;
      if (boundary.chosenCodaSize !== stage.after[i].coda.length) {
        rawMoved = true;
        batch.rawEngineChangedBoundaries++;
      }
      if (stage.after[i].coda.length !== plans[i].codaLength ||
          stage.after[i + 1].onset.length !== plans[i + 1].onsetLength) batch.planVsRawSplitDifferences++;
    }
    if (rawMoved) batch.rawEngineChangedWords++;
    const n = supplied.length;
    const rootGroup = byRootLength[n] ??= { words: 0, changed: 0 };
    rootGroup.words++;
    batch.words++;
    if (n > 1) batch.polysyllables++;
    let changes = 0;
    let missing = false;
    for (const [left, b] of inferred.boundaries.entries()) {
      const from = supplied[left].coda.length;
      const to = b.chosenCodaSize;
      if (to === null) throw new Error("Audited split missing");
      const length = b.cluster.length;
      const cluster = b.cluster.map(i => phones[i]);
      const changed = from !== to;
      const clusterGroup = byCluster[length] ??= { boundaries: 0, changed: 0 };
      clusterGroup.boundaries++;
      batch.boundaries++;
      if (changed) {
        changes++;
        batch.changedBoundaries++;
        clusterGroup.changed++;
        if (from > to) batch.codaToOnset++; else batch.onsetToCoda++;
      }
      const observation = observed[left];
      const guardedSplit = b.splits.find(candidate => candidate.licensed && license({
        leftNucleus: phones[b.leftNucleus], rightNucleus: phones[b.rightNucleus], syllableCount: n,
        coda: cluster.slice(0, candidate.codaSize), onset: cluster.slice(candidate.codaSize),
      }))?.codaSize;
      if (guardedSplit === undefined) missing = true;
      assert.equal(guardedSplit === to, observation.derivedLegal);
      const group = changed ? "changed" : "unchanged";
      count(legality, [group, observation.suppliedLegal, observation.derivedLegal].join("/"));
      const guardResult = guardedSplit === undefined ? "no-split" : guardedSplit === to ? "same-as-audited" :
        guardedSplit === from ? "returns-to-supplied" : "third-split";
      count(guarded, group + "/" + guardResult);
      count(moves, [length, from, to].join("/"));
      const wanted = [group + (length === 0 ? "/hiatus" : length === 1 ? "/single" : "/cluster")];
      if (stage.after[left].coda.length !== plans[left].codaLength ||
          stage.after[left + 1].onset.length !== plans[left + 1].onsetLength) wanted.push("plan/raw-length-change");
      const adjacent: unknown[] = [];
      const cues = observeSpellingCues(spelling, word, left, from, to, cue => {
        adjacent.push(cue);
        wanted.push("adjacent/" + cue.visibleCue + (cue.dgPlusVowelE ? "-shared-e" : ""));
      });
      if (guardResult === "no-split") wanted.push("guard/no-split");
      if (changed) {
        wanted.push("direction/" + (from > to ? "to-onset" : "to-coda"));
        if (observation.suppliedWeight !== observation.derivedWeight) wanted.push("weight/" + observation.derivedWeight);
        if (observation.derivedRepairWouldEdit) wanted.push("repair/derived");
        if (guardResult !== "same-as-audited") wanted.push("guard/" + guardResult);
        for (const cue of cues) {
          if (cue.visibleCue) wanted.push("printed/" + cue.visibleCue);
          if (cue.singletonContext) wanted.push("context/" + cue.singletonContext);
        }
      }
      for (const key of wanted) {
        if (Object.hasOwn(witnesses, key)) continue;
        const ref = seed + "-" + draw;
        witnesses[key] = { seed, draw, left, spelling: word.written.clean, cluster: cluster.map(p => p.raw),
          supplied: render(phones, supplied), derived: render(phones, derived), from, to, guardedSplit: guardedSplit ?? null,
          observation, cues, adjacent };
        if (!traceCases.has(ref)) traceCases.set(ref, { seed, draw, written: word.written, lexical: word.lexical,
          pronunciation: word.pronunciation, trace: word.trace });
      }
    }
    if (changes) { batch.changedWords++; rootGroup.changed++; }
    if (missing) batch.noGuardedSplitWords++;
    fingerprint.update(JSON.stringify([word.written.clean, word.pronunciation, phones.map(p => [p.raw, p.stress]),
      supplied.map(s => s.coda.length), derived.map(s => s.coda.length), word.trace.selection]) + "\n");
  }
  fingerprints[seed] = fingerprint.digest("hex");
}
const totals = counters();
for (const batch of Object.values(perSeed)) {
  for (const key of Object.keys(totals) as (keyof Counts)[]) totals[key] += batch[key];
}
assert.equal(totals.words, wordsPerSeed * profile.seeds.development.length);
assert.equal(totals.codaToOnset + totals.onsetToCoda, totals.changedBoundaries);
assert.equal(Object.values(byCluster).reduce((n, v) => n + v.boundaries, 0), totals.boundaries);
assert.equal(Object.values(byRootLength).reduce((n, v) => n + v.changed, 0), totals.changedWords);
const input = { generator: "06c0becb2f9b72be939a542f5379353312fe0716", engine: englishConfig.rootEngine,
  profile: profile.id, seeds: profile.seeds.development, wordsPerSeed, rule: CMU_ROOT_SYLLABIFICATION_V1,
  onsetInventorySha256: createHash("sha256").update(onsetBytes).digest("hex") };
const result = { input, totals, perSeed, byRootLength, byCluster, moves, legality, guarded, effects: effects.totals, spelling, fingerprints };
function save(name: string, value: unknown) { writeFileSync(resolve(out, name), JSON.stringify(value, null, 2) + "\n"); }
save("results.json", result);
save("examples.json", witnesses);
writeFileSync(resolve(out, "witness-traces.jsonl.gz"), gzipSync([...traceCases.values()].map(v => JSON.stringify(v)).join("\n") + "\n"));
console.log(JSON.stringify(totals));
