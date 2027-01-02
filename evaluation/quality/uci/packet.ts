/** Pairs the draws of two captures, scores both words of each pair, and sums up what changed. */
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { Cohort, Draw, Manifest } from "../model.js";
import { readDraws, readRun, type Run } from "../run-files.js";
import { loadReference, projectSurface } from "./reference.js";
import { renderPacket } from "./report.js";
import {
  fitScorer, RARE_PAIR_MAX_ROWS, SCORER_VERSION, TRIGRAM_SMOOTHING, type RarePair, type Score, type Scorer,
} from "./scorer.js";
import { ARMS, difference, median, percentiles, share, spread, type Arm, type ByArm, type Measure } from "./statistics.js";
import { traceChanges } from "./trace-difference.js";

const PROFILE = "lexicon-default";
const EXAMPLES_PER_SEED = 4;
const MOVERS_PER_DIRECTION = 5;
const RARE_PAIRS_LISTED = 10;

type Word = Draw["word"];
type Trace = NonNullable<Word["trace"]>;
interface ScoredSurface { kind: "scored"; phones: string[]; score: Score; rarePairs: RarePair[]; realPronunciation: boolean }
type Surface = ScoredSurface | { kind: "ineligible"; unmapped: string[] };
export interface ScoredWord {
  spelling: string;
  ipa: string;
  rootSyllables: number;
  selectedAttempt: number;
  realSpelling: boolean;
  surface: Surface;
}
interface PairKey { profile: string; seed: number; drawIndex: number; random: NonNullable<Trace["random"]> }
export interface DrawPair extends PairKey, ByArm<ScoredWord> {}

/** The traces of two draws that generated their words from the same random stream. */
export function pairTraces(before: Draw, after: Draw): { random: PairKey["random"]; traces: ByArm<Trace> } {
  const left = before.word.trace, right = after.word.trace;
  if (!left?.random || left.random.scheme !== right?.random?.scheme || left.random.key !== right.random.key) {
    throw new Error(`Paired RNG stream keys disagree or are missing for ${before.profile}/${before.seed}/${before.drawIndex}.`);
  }
  return { random: left.random, traces: { before: left, after: right } };
}

function scoreWord(word: Word, scorer: Scorer): ScoredWord {
  const { lexical, pronunciation, trace, written: { clean: spelling } } = word;
  if (!lexical || !trace?.selection) throw new Error("The capture records no lexical root or selected attempt.");
  const projection = projectSurface(word);
  return {
    spelling, ipa: pronunciation, rootSyllables: lexical.root.length, selectedAttempt: trace.selection.selectedAttempt,
    realSpelling: scorer.isSpelling(spelling),
    surface: projection.kind === "ineligible" ? projection : {
      kind: "scored", phones: projection.phones, score: scorer.score(projection.phones),
      rarePairs: scorer.rarePairs(projection.phones), realPronunciation: scorer.isPronunciation(projection.phones),
    },
  };
}

const BUCKETS = ["1", "2", "3", "4", "5+"] as const;
type Bucket = typeof BUCKETS[number];
export const rootBucket = (rootSyllables: number): Bucket => BUCKETS[Math.min(rootSyllables, BUCKETS.length) - 1];

const CHANGE_FIELDS = [
  "spelling", "ipa", "projectedPhones", "projectionEligibility", "rootSyllables", "selectedAttempt",
] as const;
export type ChangeField = typeof CHANGE_FIELDS[number];

export function changedFields({ before, after }: ByArm<ScoredWord>): ChangeField[] {
  const a = before.surface, b = after.surface;
  const isChanged: Record<ChangeField, boolean> = {
    spelling: before.spelling !== after.spelling,
    ipa: before.ipa !== after.ipa,
    projectedPhones: a.kind === "scored" && b.kind === "scored" && a.phones.join(" ") !== b.phones.join(" "),
    projectionEligibility: a.kind !== b.kind,
    rootSyllables: before.rootSyllables !== after.rootSyllables,
    selectedAttempt: before.selectedAttempt !== after.selectedAttempt,
  };
  return CHANGE_FIELDS.filter(field => isChanged[field]);
}

const isScored = (word: ScoredWord): word is ScoredWord & { surface: ScoredSurface } => word.surface.kind === "scored";

export function countChanges(pairs: readonly DrawPair[]) {
  const fields = pairs.map(changedFields);
  const count = (field: ChangeField) => fields.filter(changed => changed.includes(field)).length;
  return {
    draws: pairs.length, any: fields.filter(changed => changed.length).length,
    comparableProjections: pairs.filter(({ before, after }) => isScored(before) && isScored(after)).length,
    spelling: count("spelling"), ipa: count("ipa"),
    projectedPhones: count("projectedPhones"), projectionEligibility: count("projectionEligibility"),
    rootSyllables: count("rootSyllables"), selectedAttempt: count("selectedAttempt"),
  };
}

/** Count every pair of neighbouring sounds, in the draws that both arms can project. */
export function countSoundPairs(pairs: readonly DrawPair[]) {
  const counts = new Map<string, ByArm<number>>();
  const tokens = { before: 0, after: 0 };
  const comparable = pairs.filter(({ before, after }) => isScored(before) && isScored(after));
  for (const pair of comparable) {
    for (const arm of ARMS) {
      const { surface } = pair[arm];
      if (surface.kind !== "scored") continue;
      for (const [i, sound] of surface.phones.slice(1).entries()) {
        const symbols = `${surface.phones[i]} ${sound}`, count = counts.get(symbols) ?? { before: 0, after: 0 };
        count[arm]++;
        tokens[arm]++;
        counts.set(symbols, count);
      }
    }
  }
  return {
    comparableDraws: comparable.length, excludedDraws: pairs.length - comparable.length, tokens,
    pairs: [...counts].sort(([a], [b]) => a < b ? -1 : 1).map(([symbols, { before, after }]) => ({
      symbols, before, after, delta: after - before,
      beforeShare: share(before, tokens.before).rate, afterShare: share(after, tokens.after).rate,
    })),
  };
}

function summarizeArm(words: readonly ScoredWord[]) {
  const scored = words.filter(isScored).map(({ surface }) => surface);
  return {
    draws: words.length, ineligible: words.length - scored.length, noPeers: scored.filter(({ score }) => !score.peers).length,
    unigram: percentiles(scored.map(({ score }) => score.unigram.percentile)),
    bigram: percentiles(scored.map(({ score }) => score.bigram.percentile)),
    trigram: percentiles(scored.map(({ score }) => score.trigram.percentile)),
    rarePair: share(scored.filter(({ rarePairs }) => rarePairs.length).length, scored.length),
    realPronunciation: share(scored.filter(({ realPronunciation }) => realPronunciation).length, scored.length),
    realSpelling: share(words.filter(({ realSpelling }) => realSpelling).length, words.length),
  };
}
export type ArmSummary = ReturnType<typeof summarizeArm>;

/** The single numbers that the report compares. */
const measuresOf = ({ unigram, bigram, trigram, rarePair, realPronunciation, realSpelling }: ArmSummary) => ({
  unigramMedian: unigram.median, unigramBelow10: unigram.below10.rate,
  bigramMedian: bigram.median, bigramBelow10: bigram.below10.rate,
  trigramMedian: trigram.median, trigramBelow10: trigram.below10.rate,
  rarePair: rarePair.rate, realPronunciation: realPronunciation.rate, realSpelling: realSpelling.rate,
});
export type Measures = ReturnType<typeof measuresOf>;

/** Each arm is filtered on its own, because a change can move a draw to another root length. */
function compareArms(pairs: readonly DrawPair[], includes: (word: ScoredWord) => boolean = () => true) {
  const summarizeSide = (arm: Arm) => summarizeArm(pairs.map(pair => pair[arm]).filter(includes));
  return { before: summarizeSide("before"), after: summarizeSide("after") };
}
export type ArmComparison = ReturnType<typeof compareArms>;
export const measureOf = (name: keyof Measures, arm: ArmSummary): Measure => measuresOf(arm)[name];
export const changeIn = (name: keyof Measures, { before, after }: ArmComparison): Measure =>
  difference(measureOf(name, before), measureOf(name, after));

/** Draws that repeat an earlier draw. */
const duplicates = (forms: readonly string[]) => share(forms.length - new Set(forms).size, forms.length);

function percentileChange({ before, after }: ByArm<ScoredWord>, model: "unigram" | "bigram"): Measure {
  const percentileOf = (word: ScoredWord) => isScored(word) ? word.surface.score[model].percentile : null;
  return difference(percentileOf(before), percentileOf(after));
}

function summarizeSample(pairs: readonly DrawPair[]) {
  const paired = (model: "unigram" | "bigram") => {
    const changes = pairs.map(pair => percentileChange(pair, model)).filter(change => change !== null);
    return { pairs: changes.length, medianChange: median(changes) };
  };
  return {
    overall: compareArms(pairs),
    byRoot: BUCKETS.map(bucket => ({ bucket, ...compareArms(pairs, word => rootBucket(word.rootSyllables) === bucket) })),
    paired: { unigram: paired("unigram"), bigram: paired("bigram") },
    changes: countChanges(pairs),
  };
}

export function summarize(pairs: readonly DrawPair[], seeds: readonly number[]) {
  const bySeed = seeds.map(seed => {
    const sample = pairs.filter(pair => pair.seed === seed);
    const duplicatesIn = (arm: Arm) => ({
      duplicateSpelling: duplicates(sample.map(pair => pair[arm].spelling)),
      duplicateIpa: duplicates(sample.map(pair => pair[arm].ipa)),
    });
    return { seed, ...summarizeSample(sample), duplicates: { before: duplicatesIn("before"), after: duplicatesIn("after") } };
  });
  return {
    pooled: {
      ...summarizeSample(pairs),
      changesByRoot: BUCKETS.map(bucket =>
        ({ bucket, ...countChanges(pairs.filter(({ before }) => rootBucket(before.rootSyllables) === bucket)) })),
    },
    bySeed,
  };
}
export type Summaries = ReturnType<typeof summarize>;

/** How one measure spreads over the seeds: in each arm, and in the change between them. */
export const spreadOver = (seeds: Summaries["bySeed"], read: (seed: Summaries["bySeed"][number], arm: Arm) => Measure) => ({
  before: spread(seeds.map(seed => read(seed, "before"))), after: spread(seeds.map(seed => read(seed, "after"))),
  change: spread(seeds.map(seed => difference(read(seed, "before"), read(seed, "after")))),
});

/** Rare pairs, and the draws in each arm that contain them. */
function countRarePairs(pairs: readonly DrawPair[]) {
  const counts = new Map<string, RarePair & ByArm<number>>();
  for (const pair of pairs) {
    for (const arm of ARMS) {
      const { surface } = pair[arm];
      if (surface.kind !== "scored") continue;
      for (const [key, rare] of new Map(surface.rarePairs.map(item => [item.symbols.join(" "), item]))) {
        const count = counts.get(key) ?? { ...rare, before: 0, after: 0 };
        count[arm]++;
        counts.set(key, count);
      }
    }
  }
  const all = [...counts].sort(([a], [b]) => a < b ? -1 : 1).map(([, count]) => count);
  const top = (arm: Arm) => all.filter(count => count[arm]).sort((a, b) => b[arm] - a[arm]).slice(0, RARE_PAIRS_LISTED);
  return { distinct: all.length, top: { before: top("before"), after: top("after") }, pairs: all };
}

interface Candidate { pair: DrawPair; change: number; traces: ByArm<Trace> }

/** Add a candidate to the largest changes so far. On a tie, the earlier draw stays first. */
export function keepLargest<T extends { change: number }>(largest: T[], candidate: T): void {
  largest.push(candidate);
  largest.sort((a, b) => Math.abs(b.change) - Math.abs(a.change)).splice(MOVERS_PER_DIRECTION);
}

/** Why a word's pair percentile moved: the counts behind each score, and the pairs that changed. */
function explainMover({ pair, change, traces }: Candidate, scorer: Scorer) {
  const phones = (arm: Arm) => { const { surface } = pair[arm]; return surface.kind === "scored" ? surface.phones : []; };
  const a = scorer.referenceBigrams(phones("before")), b = scorer.referenceBigrams(phones("after"));
  return {
    ...pair, change, traces, trace: traceChanges(traces.before, traces.after),
    contributions: { before: scorer.explain(phones("before")), after: scorer.explain(phones("after")) },
    changedReferencePairs: Array.from({ length: Math.max(a.length, b.length) }, (_, position) =>
      ({ position, before: a.at(position) ?? null, after: b.at(position) ?? null }))
      .filter(({ before, after }) => before?.symbols.join(" ") !== after?.symbols.join(" ")),
  };
}

export interface PacketInput { before: string; after: string; cohort: Cohort }

/** The seeds that both captures drew their default words from. */
export function sharedSeeds(before: Manifest, after: Manifest, cohort: Cohort): number[] {
  if (before.cohort !== cohort || after.cohort !== cohort || before.protocolDigest !== after.protocolDigest) {
    throw new Error(`UCI captures must share one ${cohort} protocol.`);
  }
  const profile = before.protocol.profiles.find(({ id }) => id === PROFILE);
  if (!profile) throw new Error(`The captures have no ${PROFILE} profile.`);
  return profile.seeds[cohort];
}

export async function buildPacket({ before: beforeRun, after: afterRun, cohort }: PacketInput) {
  const runs: ByArm<Run> = { before: await readRun(beforeRun), after: await readRun(afterRun) };
  const { protocol } = runs.before.manifest;
  const seeds = sharedSeeds(runs.before.manifest, runs.after.manifest, cohort);
  const { rows, spellings, descriptorSha256 } = await loadReference();
  const scorer = fitScorer(rows, spellings);

  const pairs: DrawPair[] = [];
  const changed: (PairKey & { rowIndex: number; fields: ChangeField[]; trace: ReturnType<typeof traceChanges> })[] = [];
  const movers = BUCKETS.map(bucket => ({ bucket, higher: [] as Candidate[], lower: [] as Candidate[] }));
  const engines: ByArm<string | undefined> = { before: undefined, after: undefined };
  for (const seed of seeds) {
    const afterDraws = readDraws(afterRun, runs.after.manifest, PROFILE, seed);
    for await (const left of readDraws(beforeRun, runs.before.manifest, PROFILE, seed)) {
      const { value: right } = await afterDraws.next();
      const { random, traces } = pairTraces(left, right);
      for (const arm of ARMS) engines[arm] ??= traces[arm].engine;
      const key = { profile: PROFILE, seed, drawIndex: left.drawIndex, random };
      const pair: DrawPair = { ...key, before: scoreWord(left.word, scorer), after: scoreWord(right.word, scorer) };
      const fields = changedFields(pair);
      if (fields.length) changed.push({ ...key, rowIndex: pairs.length, fields, trace: traceChanges(traces.before, traces.after) });
      pairs.push(pair);
      const change = percentileChange(pair, "bigram");
      if (!change) continue;
      const { higher, lower } = movers[BUCKETS.indexOf(rootBucket(pair.before.rootSyllables))];
      keepLargest(change > 0 ? higher : lower, { pair, change, traces });
    }
  }
  const explained = (candidates: readonly Candidate[]) => candidates.map(candidate => explainMover(candidate, scorer));
  return {
    schemaVersion: 4,
    schedule: { profile: PROFILE, cohort, seeds, drawsPerSeed: protocol.wordsPerReplicate },
    captures: {
      before: { manifest: runs.before.manifest, rootEngine: engines.before ?? null },
      after: { manifest: runs.after.manifest, rootEngine: engines.after ?? null },
    },
    metric: {
      scorer: SCORER_VERSION, referenceSha256: descriptorSha256,
      trigram: { smoothing: TRIGRAM_SMOOTHING, vocabulary: scorer.vocabulary },
      rarePair: { maxReferenceRows: RARE_PAIR_MAX_ROWS, reference: share(scorer.referenceRarePairs, rows.length) },
    },
    summaries: summarize(pairs, seeds), rarePairs: countRarePairs(pairs), generatedPairs: countSoundPairs(pairs),
    examples: pairs.filter(({ drawIndex }) => drawIndex < EXAMPLES_PER_SEED)
      .map(pair => ({ ...pair, change: percentileChange(pair, "bigram") })),
    changedDraws: changed,
    movers: movers.map(({ bucket, higher, lower }) => ({ bucket, higher: explained(higher), lower: explained(lower) })),
    draws: pairs,
  };
}
export type Packet = Awaited<ReturnType<typeof buildPacket>>;

/** Write `packet.json` and `packet.md` into a new directory. */
export async function writePacket(input: PacketInput, out: string) {
  const packet = await buildPacket(input);
  await mkdir(out);
  await writeFile(join(out, "packet.json"), `${JSON.stringify(packet)}\n`);
  await writeFile(join(out, "packet.md"), renderPacket(packet));
  const { overall, changes } = packet.summaries.pooled;
  return { ...overall, changes };
}
