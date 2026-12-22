/**
 * Shared helpers for #555 E3 fitted root engines.
 */
import type { MedialCodaDrop } from "../../config/language.js";
import { matchesCoda } from "../junction.js";
import { coinFlip } from "../../utils/getWeightedOption.js";
import { prepareRootFinalCodas } from "../root-final-codas.js";
import { matchingCodaPenalty, weightMatchingCoda } from "../root-repetition.js";
import type { RootShapeWeights } from "../shape-planner.js";
import { fittedClusterAccept } from "./fitted-cluster-legality.js";
import type { ClusterContext, Phoneme, Syllable, SyllableShapePlan } from "../../types.js";
import { adjustBoundary, type BoundaryDropPolicy } from "../segment-boundaries.js";
import { runRootRepairs } from "../repair.js";
import { applyStress } from "../pronounce.js";
import type { NucleusWeights, PlannedStress } from "../fitted-stress.js";
import { codaLengthIndex } from "../fitted-stress-data.js";
import { clearBannedSecondaryStress } from "../stress-repair.js";
import {
  alternateUnstressedRootNuclei,
  repairRootNuclei,
  repairStressedNuclei,
} from "../nucleus-repair.js";
import {
  engineWordContext,
  type RootBuildInput,
  type RootRules,
  type RootRulesConfig,
} from "../root-engine.js";
import { noDraws } from "../stage-streams.js";
import { traceStage } from "../trace.js";
import type { RNG } from "../../utils/random.js";
import {
  excludedAfterOnset,
  isNucleusCompatibleWithCoda,
  isNucleusCompatibleWithOnset,
} from "../rime-compatibility.js";
import {
  hardAllowanceSetFor,
  hardBanSetFor,
  isHardBannedCluster,
} from "../phonotactic-tables.js";
import type { FinalRimes } from "./final-rimes.js";
import { PRIOR_ONSET_SYLLABLES, buildOnsetVowelFactors } from "./onset-vowels.js";
import { buildSecondVowelFactors } from "./vowel-pairs.js";
import {
  fittedPosition,
  onsetTablePos,
  rimeTablePos,
  type FittedEngineTables,
  type FittedPos,
  type FittedStressLetter,
  type FittedWeightedOutcome,
} from "./fitted-data.js";
import {
  blendPhoneCounts, createClusterResolver, createClusterSampler, prepareDistribution, redistributeWeights, sampleDistribution,
  type WeightedDistribution,
} from "./fitted-sampling.js";

/** Root rules and edge distributions shared by the fitted English samplers. */
export interface FittedEdgeConfig extends RootRulesConfig {
  /** Fitted onset, onset→nucleus and joint-rime distributions. */
  model: FittedEngineTables;
  /** Weights for the shared shape planner. */
  shape: RootShapeWeights;
  /**
   * Audited root-final coda counts, keyed by comma-joined sounds.
   * When supplied, draw final codas from these counts.
   */
  rootFinalCodas?: Readonly<Record<string, number>>;
  /** Whether /j/ or /w/ may open a syllable after an open syllable. */
  glideAfterOpenSyllable: boolean;
  /** Onsets that may bridge a vowel hiatus, with weights. */
  hiatusBridges: readonly (readonly [string, number])[];
}

type CodaChoices = [Phoneme[], number][];
type RimesByNucleus = Map<string, CodaChoices>;

const MIN_CLOSURE_MULTIPLIER = 1e-4;

function buildRimesByNucleus(
  rows: readonly FittedWeightedOutcome[],
  audit: ReturnType<typeof prepareRootFinalCodas> | undefined,
  legalCluster: (phones: readonly Phoneme[]) => boolean,
  resolveCoda: (key: string) => Phoneme[] | undefined,
): RimesByNucleus {
  const byNucleus: RimesByNucleus = new Map();
  for (const row of rows) {
    const [nucleus, ...tail] = row.outcome.split(" ");
    const coda = tail.length && audit
      ? audit.get(nucleus)?.get(tail.length)
        ?.find(([listed]) => listed.every((phone, i) => phone.sound === tail[i]))?.[0]
      : resolveCoda(tail.join(" "));
    if (!coda || (!audit && !legalCluster(coda))) continue;
    const entries = byNucleus.get(nucleus) ?? [];
    entries.push([coda, row.weight]);
    byNucleus.set(nucleus, entries);
  }
  return byNucleus;
}

function firstNonEmptyChoices(sources: readonly (() => CodaChoices)[]): CodaChoices {
  for (const build of sources) {
    const found = build();
    if (found.length) return found;
  }
  return [];
}

/** Smooth the observed CəC endings with 32 observations at the original legal rime weights. */
function weightSchwaCodas(choices: CodaChoices, counts: ReadonlyMap<string, number>): CodaChoices {
  // A length fallback may have supplied other shapes. Leave that distribution alone.
  if (choices.length < 2 || choices.some(([coda]) => coda.length !== 1)) return choices;
  const base = choices.map(([, weight]) => weight);
  const weights = blendPhoneCounts(base, choices.map(([coda]) => counts.get(coda[0].sound) ?? 0));
  return weights === base ? choices : choices.map(([coda], i) => [coda, weights[i]]);
}

/** Resolve table outcomes once, using the configured inventory and audited final codas. */
export function prepareRimes(
  rules: RootRules,
  config: Pick<FittedEdgeConfig, "model" | "rootFinalCodas">,
  pos: FittedPos,
  stress?: FittedStressLetter,
) {
  const tables = rules.tables;
  const final = pos === "final" || pos === "mono";
  const counts = final && config.rootFinalCodas;
  const audit = counts ? prepareRootFinalCodas(tables, counts) : undefined;
  const legalCluster = fittedClusterAccept(tables, "coda", final);
  const resolveCoda = createClusterResolver(tables.positionPhonemes.coda);

  const primaryRows = stress ? pickRimeRowsStress(config.model, pos, stress) : pickRimeRows(config.model, pos);
  const byNucleus = buildRimesByNucleus(primaryRows, audit, legalCluster, resolveCoda);
  const posRows = pickRimeRows(config.model, pos);
  const posByNucleus = stress && primaryRows !== posRows
    ? buildRimesByNucleus(posRows, audit, legalCluster, resolveCoda)
    : undefined;
  const primaryStressRows = stress === "S" ? config.model.rimeByPosStress?.[`${pos}:P`] : undefined;
  const primaryStressByNucleus = primaryStressRows && primaryStressRows !== primaryRows
    ? buildRimesByNucleus(primaryStressRows, audit, legalCluster, resolveCoda)
    : undefined;
  const schwaCodas = pos === "final" && stress === "U"
    ? rules.stress.fitted.finalSchwaCodas
    : undefined;

  const hardOk = clusterHardBanAccept(rules, "coda", final);
  const rimeRules = rules.nucleusRepair.rimes;
  const repetition = rules.rootRepetition;
  const preserve = repetition?.preserveCodaInitials;
  const preserved = preserve && new Set(preserve);
  const distributions = new Map<string, WeightedDistribution<CodaChoices[number]> | "empty">();
  const weightOf = ([, weight]: CodaChoices[number]) => weight;

  function draw(
    onset: readonly Phoneme[],
    nucleus: readonly Phoneme[],
    length: number,
    rand: RNG,
  ): Phoneme[] {
    const vowel = nucleus[0]?.sound ?? "";
    const onsetTail = onset.at(-1)?.sound ?? "";
    // A cluster ending in the same phone must never share a singleton's CəC weights.
    const single = onset.length === 1 && nucleus.length === 1 && vowel === "ə" && length === 1;
    const key = `${vowel}/${length}/${onsetTail}/${single}`;
    let entry = distributions.get(key);
    if (!entry) {
      const banned = excludedAfterOnset(onset, "coda", rimeRules.onsetRime);
      const accept = (phones: readonly Phoneme[]): boolean => {
        if (banned && phones.some((p) => banned.has(p.sound))) return false;
        if (!hardOk(phones)) return false;
        if (!vowel) return phones.length === 0;
        return isNucleusCompatibleWithCoda(vowel, phones, rimeRules.nucleusCoda);
      };
      const fitted = byNucleus.get(vowel) ?? [];
      const stressP = primaryStressByNucleus?.get(vowel) ?? [];
      const posFallback = posByNucleus?.get(vowel) ?? [];
      let choices = fitted.filter(([coda]) => coda.length === length && accept(coda));
      if (!choices.length && length === 0 && accept([])) {
        distributions.set(key, "empty");
        return [];
      }
      if (!choices.length) {
        choices = firstNonEmptyChoices([
          () => stressP.filter(([coda]) => coda.length === length && accept(coda)),
          () => posFallback.filter(([coda]) => coda.length === length && accept(coda)),
          // #621: try non-empty fitted rimes for the same vowel before vowel-blind audit codas.
          () => (length > 0 ? fitted.filter(([coda]) => coda.length > 0 && accept(coda)) : []),
          () => (length > 0 ? stressP.filter(([coda]) => coda.length > 0 && accept(coda)) : []),
          () => (length > 0 ? posFallback.filter(([coda]) => coda.length > 0 && accept(coda)) : []),
          () => {
            if (!audit) return [];
            // A custom corpus can license codas absent from the fitted training table.
            const listed = audit.get(vowel);
            return (listed?.get(length) ?? listed?.get(1) ?? []).filter(([coda]) => accept(coda));
          },
          () => fitted.filter(([coda]) => accept(coda)),
          () => posFallback.filter(([coda]) => accept(coda)),
        ]);
      }
      if (!choices.length) {
        if (accept([])) {
          distributions.set(key, "empty");
          return [];
        }
        throw new Error("Fitted engine: no coda satisfies variety constraints.");
      }
      const counts = single ? schwaCodas?.get(onsetTail) : undefined;
      const adjusted = counts ? weightSchwaCodas(choices, counts) : choices;
      const penalty = matchingCodaPenalty(repetition, onset);
      const penalize = (rows: CodaChoices) => penalty
        ? weightMatchingCoda(rows, coda => coda[0]?.sound ?? "", penalty, preserved)
        : rows;
      // Compare the probabilities actually drawn, including the repetition penalty on both sides.
      const base = penalize(choices);
      const intervals = adjusted === choices ? base : redistributeWeights(base, penalize(adjusted).map(weightOf));
      entry = prepareDistribution(intervals, weightOf);
      distributions.set(key, entry);
    }
    return entry === "empty" ? [] : sampleDistribution(entry, rand)[0].slice();
  }

  return { byNucleus, audit, draw };
}

/** E2 full-reference class-backoff α for vowelNext / previousVowel. */
export const FITTED_CLASS_BACKOFF_ALPHA = 64;

/** Root rules plus the fitted engines' boundary drop chances. */
export interface FittedRules extends RootRules {
  boundaryDrops: BoundaryDropPolicy;
  medialCodaDrops?: readonly MedialCodaDrop[];
}

/** Phonemes by sound whose features define a fitted model's natural classes. */
export type PhonemeClassMap = ReadonlyMap<string, Phoneme>;

/** Natural class used for onset→nucleus backoff (mirrors E2 X4). */
export function naturalClass(sound: string, classes: PhonemeClassMap): string {
  if (sound === "#") return "edge";
  const phone = classes.get(sound);
  if (!phone) return `unknown:${sound}`;
  if (
    phone.mannerOfArticulation === "highVowel" ||
    phone.mannerOfArticulation === "midVowel" ||
    phone.mannerOfArticulation === "lowVowel"
  ) {
    if (sound === "ɚ") return "vowel:rhotic";
    if (sound === "ə") return "vowel:schwa";
    if (phone.tense === false && ["ɪ", "ɛ", "æ", "ʌ", "ʊ", "ɜ"].includes(sound)) {
      return "vowel:checked";
    }
    return "vowel:free";
  }
  return `consonant:${phone.mannerOfArticulation}`;
}

/** Shared variety hard-ban filter for a fully drawn onset or coda cluster. */
function clusterHardBanAccept(
  rules: RootRules,
  position: "onset" | "coda",
  isEndOfWord: boolean,
): (phones: readonly Phoneme[]) => boolean {
  const hard = rules.tables.hardBannedClusters;
  const bans =
    hardBanSetFor(hard, position, isEndOfWord) ??
    (position === "coda" && isEndOfWord ? rules.tables.bannedWordFinalCodas : undefined);
  const allowances = hardAllowanceSetFor(hard, position, isEndOfWord);
  return (phones) =>
    !isHardBannedCluster(
      phones.map((p) => p.sound),
      bans,
      allowances,
    );
}

/** Apply whole-cluster bans as well as the progressive fitted cluster checks. */
export function fittedClusterAllowed(rules: RootRules, position: "onset" | "coda", atEdge: boolean) {
  const hardAllowed = clusterHardBanAccept(rules, position, position === "coda" && atEdge);
  const shapeAllowed = fittedClusterAccept(rules.tables, position, atEdge);
  return (phones: readonly Phoneme[]) => hardAllowed(phones) && shapeAllowed(phones);
}

/**
 * Filter joint rime outcomes (nucleus + coda) against onset bans and shared
 * variety coda hard bans (final-only when `isEndOfWord`).
 */
export function rimeAccept(
  rules: RootRules,
  onset: readonly Phoneme[],
  isEndOfWord: boolean,
): (nucleus: Phoneme[], coda: Phoneme[]) => boolean {
  const bannedCoda = excludedAfterOnset(onset, "coda", rules.nucleusRepair.rimes.onsetRime);
  const hardOk = clusterHardBanAccept(rules, "coda", isEndOfWord);
  return (nucleus, coda) => {
    const nucleusSound = nucleus[0]?.sound;
    if (!nucleusSound) return false;
    if (!isNucleusCompatibleWithOnset(nucleusSound, onset, rules.nucleusRepair.rimes.onsetRime)) {
      return false;
    }
    if (bannedCoda && coda.some((p) => bannedCoda.has(p.sound))) return false;
    if (!hardOk(coda)) return false;
    return isNucleusCompatibleWithCoda(nucleusSound, coda, rules.nucleusRepair.rimes.nucleusCoda);
  };
}

export function pickOnsetRows(
  tables: FittedEngineTables,
  pos: FittedPos,
  prevPhone: string | undefined,
): FittedWeightedOutcome[] {
  if (prevPhone !== undefined) {
    const key = `${pos}|${prevPhone}`;
    const conditional = tables.onsetByPrev[key];
    if (conditional?.length) return conditional;
    // Fall back to position-only when the previous phone is unseen.
  }
  const direct = tables.onsetByPos[pos];
  return direct?.length ? direct : tables.onsetByPos[onsetTablePos(pos)];
}

function pickRimeRows(tables: FittedEngineTables, pos: FittedPos): FittedWeightedOutcome[] {
  const direct = tables.rimeByPos[pos];
  return direct?.length ? direct : tables.rimeByPos[rimeTablePos(pos)];
}

function pickRimeRowsStress(
  tables: FittedEngineTables,
  pos: FittedPos,
  stress: FittedStressLetter,
): FittedWeightedOutcome[] {
  const exact = tables.rimeByPosStress?.[`${pos}:${stress}`];
  if (exact?.length) return exact;
  if (stress === "S") {
    const primary = tables.rimeByPosStress?.[`${pos}:P`];
    if (primary?.length) return primary;
  }
  return pickRimeRows(tables, pos);
}

function rowTotal(rows: readonly FittedWeightedOutcome[] | undefined): number {
  if (!rows?.length) return 0;
  return rows.reduce((sum, row) => sum + row.weight, 0);
}

function countsOf(rows: readonly FittedWeightedOutcome[] | undefined): Map<string, number> {
  const map = new Map<string, number>();
  if (!rows) return map;
  for (const row of rows) map.set(row.outcome, (map.get(row.outcome) ?? 0) + row.weight);
  return map;
}

function logAdd(left: number, right: number): number {
  const maximum = Math.max(left, right);
  if (!Number.isFinite(maximum)) return -Infinity;
  return maximum + Math.log(Math.exp(left - maximum) + Math.exp(right - maximum));
}

/**
 * X4 class-backoff predictive weights (mirrors evaluation/corpus/fit-estimate
 * estimateClassBackoff / scoreBackoff). Always blends exact → class → position
 * with add-α at the base — sparse and unseen contexts stay finite without a
 * hard observation-count gate.
 */
export function materializeClassBackoffWeights(
  exact: readonly FittedWeightedOutcome[] | undefined,
  classRows: readonly FittedWeightedOutcome[] | undefined,
  positionRows: readonly FittedWeightedOutcome[] | undefined,
  alpha: number = FITTED_CLASS_BACKOFF_ALPHA,
): FittedWeightedOutcome[] {
  const exactCounts = countsOf(exact);
  const classCounts = countsOf(classRows);
  const positionCounts = countsOf(positionRows);
  const vocabulary = new Set<string>([
    ...exactCounts.keys(),
    ...classCounts.keys(),
    ...positionCounts.keys(),
  ]);
  if (vocabulary.size === 0) return [];
  const vocabSize = vocabulary.size;
  const exactTotal = rowTotal(exact);
  const classTotal = rowTotal(classRows);
  const positionTotal = rowTotal(positionRows);

  const weights: FittedWeightedOutcome[] = [];
  for (const outcome of vocabulary) {
    let logProbability = Math.log(
      ((positionCounts.get(outcome) ?? 0) + alpha) / (positionTotal + alpha * vocabSize),
    );
    for (const [counts, total] of [
      [classCounts, classTotal],
      [exactCounts, exactTotal],
    ] as const) {
      const count = counts.get(outcome) ?? 0;
      logProbability =
        logAdd(count > 0 ? Math.log(count) : -Infinity, Math.log(alpha) + logProbability) -
        Math.log(total + alpha);
    }
    const probability = Number.isFinite(logProbability) ? Math.exp(logProbability) : 0;
    if (probability > 0) weights.push({ outcome, weight: probability });
  }
  return weights.sort((a, b) => b.weight - a.weight || a.outcome.localeCompare(b.outcome));
}

/**
 * Per-tables caches for position marginals used by X4 class-backoff. Scoped to
 * the fitted table object so probabilities stay identical while avoiding
 * rescanning every onset/vowel context on each draw.
 */
const nucleusOnsetPositionMarginalCache = new WeakMap<
  FittedEngineTables,
  Map<string, FittedWeightedOutcome[]>
>();

function mergeRowsByPrefix(
  record: Readonly<Record<string, FittedWeightedOutcome[]>> | undefined,
  prefix: string,
): FittedWeightedOutcome[] {
  if (!record) return [];
  const merged = new Map<string, number>();
  for (const [key, rows] of Object.entries(record)) {
    if (!key.startsWith(prefix)) continue;
    for (const row of rows) {
      merged.set(row.outcome, (merged.get(row.outcome) ?? 0) + row.weight);
    }
  }
  return [...merged.entries()]
    .map(([outcome, weight]) => ({ outcome, weight }))
    .sort((a, b) => b.weight - a.weight || a.outcome.localeCompare(b.outcome));
}

function cachedMarginal(
  tables: FittedEngineTables,
  cacheKey: string,
  build: () => FittedWeightedOutcome[],
): FittedWeightedOutcome[] {
  let byKey = nucleusOnsetPositionMarginalCache.get(tables);
  if (!byKey) {
    byKey = new Map();
    nucleusOnsetPositionMarginalCache.set(tables, byKey);
  }
  let rows = byKey.get(cacheKey);
  if (!rows) {
    rows = build();
    byKey.set(cacheKey, rows);
  }
  return rows;
}

/**
 * Position marginal for onset→nucleus class-backoff: sum of every
 * `pos|*` exact context (matches fit-estimate `_position` aggregation).
 */
function nucleusOnsetPositionMarginal(
  tables: FittedEngineTables,
  pos: FittedPos,
): FittedWeightedOutcome[] {
  return cachedMarginal(tables, pos, () => mergeRowsByPrefix(tables.nucleusByOnset, `${pos}|`));
}

type StressNucleusSource =
  | { readonly kind: "stress"; readonly key: string; readonly marginal: FittedWeightedOutcome[] }
  | { readonly kind: "position"; readonly marginal: FittedWeightedOutcome[] };

export interface StressMarginalProbabilities {
  readonly rawByVowel: ReadonlyMap<string, number>;
  readonly smoothedByVowel: ReadonlyMap<string, number>;
  readonly floor: number;
}

const stressNucleusSourceCache = new WeakMap<
  FittedEngineTables,
  Map<string, StressNucleusSource>
>();

/**
 * Resolve the conditioning source for a `(pos, stress)` bucket: exact
 * `(pos, stress)` stress-keyed rows, `(pos, P)` fallback for secondary stress
 * when populated, or position-wide `pickNucleusRows` when neither exists.
 */
function resolveStressNucleusSource(
  tables: FittedEngineTables,
  pos: FittedPos,
  stress: FittedStressLetter,
): StressNucleusSource {
  const cacheKey = `${pos}:${stress}`;
  let byKey = stressNucleusSourceCache.get(tables);
  if (!byKey) {
    byKey = new Map();
    stressNucleusSourceCache.set(tables, byKey);
  }
  const hit = byKey.get(cacheKey);
  if (hit) return hit;

  let resolved: StressNucleusSource | undefined;
  const direct = mergeRowsByPrefix(tables.nucleusByOnsetStress, `${cacheKey}|`);
  if (direct.length) {
    resolved = { kind: "stress", key: cacheKey, marginal: direct };
  } else if (stress === "S") {
    const primaryKey = `${pos}:P`;
    const primary = mergeRowsByPrefix(tables.nucleusByOnsetStress, `${primaryKey}|`);
    if (primary.length) {
      resolved = { kind: "stress", key: primaryKey, marginal: primary };
    }
  }
  if (!resolved) {
    resolved = { kind: "position", marginal: nucleusOnsetPositionMarginal(tables, pos) };
  }
  byKey.set(cacheKey, resolved);
  return resolved;
}

/**
 * Onset-conditioned nucleus rows from X4 class-backoff fitted probabilities.
 */
export function pickNucleusRows(
  tables: FittedEngineTables,
  pos: FittedPos,
  onsetLast: string,
  classes: PhonemeClassMap,
): FittedWeightedOutcome[] {
  return materializeClassBackoffWeights(
    tables.nucleusByOnset[`${pos}|${onsetLast}`],
    tables.nucleusByOnsetClass[`${pos}|${naturalClass(onsetLast, classes)}`],
    nucleusOnsetPositionMarginal(tables, pos),
  );
}

/**
 * Stress-keyed onset-conditioned nucleus rows from X4 class-backoff fitted probabilities,
 * falling back per `(pos, stress)` bucket to `pickNucleusRows` so onset conditioning holds.
 */
export function pickNucleusRowsStress(
  tables: FittedEngineTables,
  pos: FittedPos,
  stress: FittedStressLetter,
  onsetLast: string,
  classes: PhonemeClassMap,
): FittedWeightedOutcome[] {
  const source = resolveStressNucleusSource(tables, pos, stress);
  if (source.kind === "position") {
    return pickNucleusRows(tables, pos, onsetLast, classes);
  }
  return materializeClassBackoffWeights(
    tables.nucleusByOnsetStress?.[`${source.key}|${onsetLast}`],
    tables.nucleusByOnsetClassStress?.[`${source.key}|${naturalClass(onsetLast, classes)}`],
    source.marginal,
  );
}

/**
 * Weight assigned to the add-α smoothed position marginal after interpolating
 * through class and exact onset contexts in `materializeClassBackoffWeights`.
 */
export function backoffPositionWeight(
  exactTotal: number,
  classTotal: number,
  alpha: number = FITTED_CLASS_BACKOFF_ALPHA,
): number {
  return (alpha / (classTotal + alpha)) * (alpha / (exactTotal + alpha));
}

/**
 * Compute raw and add-α smoothed marginal probabilities for a position/stress
 * marginal row list so denominators can match `materializeClassBackoffWeights`
 * at each onset's backoff depth.
 */
export function buildStressMarginalProbabilities(
  rows: readonly FittedWeightedOutcome[],
): StressMarginalProbabilities {
  const counts = countsOf(rows);
  const total = rowTotal(rows);
  const vocabSize = Math.max(counts.size, 1);
  const denom = total + FITTED_CLASS_BACKOFF_ALPHA * vocabSize;
  const rawByVowel = new Map<string, number>();
  const smoothedByVowel = new Map<string, number>();
  for (const [outcome, count] of counts) {
    rawByVowel.set(outcome, total > 0 ? count / total : 0);
    smoothedByVowel.set(outcome, (count + FITTED_CLASS_BACKOFF_ALPHA) / denom);
  }
  return { rawByVowel, smoothedByVowel, floor: FITTED_CLASS_BACKOFF_ALPHA / denom };
}

/**
 * Reweight stress-keyed onset→nucleus backoff rows toward `targetProbabilities`
 * without double-counting stress, using each onset's exact backoff-depth
 * marginal `(1 - λ) * P_raw + λ * P_add64` and promoting supported
 * positive-probability vowels absent from the stress-keyed vocabulary when
 * `supportedNuclei` is provided.
 */
export function reweightStressNucleusRows(
  plainRows: readonly FittedWeightedOutcome[],
  targetProbabilities: ReadonlyMap<string, number>,
  marginals: StressMarginalProbabilities,
  positionWeight: number,
  supportedNuclei?: ReadonlySet<string>,
): FittedWeightedOutcome[] {
  const marginalFor = (outcome: string): number =>
    (1 - positionWeight) * (marginals.rawByVowel.get(outcome) ?? 0)
    + positionWeight * (marginals.smoothedByVowel.get(outcome) ?? marginals.floor);
  const present = new Set<string>();
  const reweighted: FittedWeightedOutcome[] = [];
  for (const row of plainRows) {
    present.add(row.outcome);
    const targetProb = targetProbabilities.get(row.outcome);
    if (targetProb === undefined) {
      reweighted.push(row);
      continue;
    }
    const base = marginalFor(row.outcome) || marginals.floor;
    const mult = targetProb <= 0
      ? MIN_CLOSURE_MULTIPLIER
      : Math.max(targetProb / base, MIN_CLOSURE_MULTIPLIER);
    reweighted.push({ ...row, weight: row.weight * mult });
  }
  if (supportedNuclei && supportedNuclei.size > 0) {
    for (const [vowel, targetProb] of targetProbabilities) {
      if (!(targetProb > 0) || present.has(vowel) || !supportedNuclei.has(vowel)) continue;
      const base = positionWeight > 0 ? positionWeight * marginals.floor : marginals.floor;
      const mult = Math.max(targetProb / base, MIN_CLOSURE_MULTIPLIER);
      reweighted.push({ outcome: vowel, weight: base * mult });
    }
  }
  return reweighted.sort((a, b) => b.weight - a.weight || a.outcome.localeCompare(b.outcome));
}

/**
 * Derive `[openTargets, closedTargets]` holding `P(vowel | mono:P, closure)`
 * from `rimeByPosStress["mono:P"]` once per generator for closure-conditioned
 * monosyllable nucleus draws.
 */
export function buildMonoClosureTargets(
  rows: readonly FittedWeightedOutcome[] | undefined,
): readonly [ReadonlyMap<string, number>, ReadonlyMap<string, number>] | undefined {
  if (!rows?.length) return undefined;
  const open = new Map<string, number>();
  const closed = new Map<string, number>();
  const vowels = new Set<string>();
  let totalOpen = 0;
  let totalClosed = 0;
  for (const { outcome, weight } of rows) {
    const space = outcome.indexOf(" ");
    const isClosed = space !== -1;
    const vowel = isClosed ? outcome.slice(0, space) : outcome;
    vowels.add(vowel);
    if (isClosed) {
      closed.set(vowel, (closed.get(vowel) ?? 0) + weight);
      totalClosed += weight;
    } else {
      open.set(vowel, (open.get(vowel) ?? 0) + weight);
      totalOpen += weight;
    }
  }
  if (!(totalOpen > 0 && totalClosed > 0)) return undefined;
  const targetsFor = (bucket: Map<string, number>, bucketTotal: number): Map<string, number> => {
    const targets = new Map<string, number>();
    for (const vowel of vowels) {
      targets.set(vowel, (bucket.get(vowel) ?? 0) / bucketTotal);
    }
    return targets;
  };
  return [targetsFor(open, totalOpen), targetsFor(closed, totalClosed)];
}

/** Smooth each vowel's coda lengths with one syllable at the bucket's overall shares. */
const PRIOR_CODA_LENGTH_SYLLABLES = 1;

/**
 * How much more often each vowel's closed syllables have a one-phone coda
 * (`[0]`) or a longer one (`[1]`) than all closed syllables in `rows` do:
 *
 *   factor = P(coda length | vowel, closed) / P(coda length | closed)
 *
 * By Bayes this equals P(vowel | coda length) / P(vowel | closed), so it turns
 * a vowel draw that knows only the closure into one that knows the length.
 */
export function buildCodaLengthFactors(
  rows: readonly FittedWeightedOutcome[],
): readonly [single: ReadonlyMap<string, number>, cluster: ReadonlyMap<string, number>] {
  const totals = [0, 0];
  const byVowel = new Map<string, [number, number]>();
  for (const { outcome, weight } of rows) {
    const [vowel, ...coda] = outcome.split(" ");
    if (!coda.length) continue;
    const bucket = codaLengthIndex(coda.length) - 1;
    const counts = byVowel.get(vowel) ?? [0, 0];
    counts[bucket] += weight;
    totals[bucket] += weight;
    byVowel.set(vowel, counts);
  }
  const all = totals[0] + totals[1];
  const factorsFor = (bucket: 0 | 1): ReadonlyMap<string, number> => {
    const share = totals[bucket] / all;
    if (!(share > 0)) return new Map();
    return new Map([...byVowel].map(([vowel, counts]) => {
      const seen = counts[0] + counts[1];
      const smoothed = (counts[bucket] + PRIOR_CODA_LENGTH_SYLLABLES * share) / (seen + PRIOR_CODA_LENGTH_SYLLABLES);
      return [vowel, smoothed / share];
    }));
  };
  return [factorsFor(0), factorsFor(1)];
}

/**
 * Build an inventory-specific sampler for the fixed onset-conditioned backoff
 * rows. When stress-keyed tables are present for a `(pos, stress)` bucket and
 * `stress` or monosyllable closure is supplied, draws use stress-keyed
 * onset→nucleus tables multiplied by closure-given-stress ratios using each
 * onset's exact backoff-depth marginal so closure and stress are not
 * double-counted; missing buckets fall back per bucket to position-wide onset
 * conditioning. A closed syllable's stress-keyed draw is then conditioned on
 * its planned coda length ({@link buildCodaLengthFactors}), and a root-final one
 * on the root's length when `finalRimes` is supplied. `previousVowel` is the
 * vowel straight before this syllable's, when nothing separates them. With an
 * onset, the draw is corrected for all of it ({@link buildOnsetVowelFactors}).
 */
export function createNucleusSampler(model: FittedEngineTables, rules: RootRules) {
  const { phonemeBySound, positionPhonemes } = rules.tables;
  const sample = createClusterSampler(positionPhonemes.nucleus);
  const supportedNuclei = new Set(positionPhonemes.nucleus.map(p => p.sound));
  const monoTargets = buildMonoClosureTargets(model.rimeByPosStress?.["mono:P"]);
  const marginalProbabilities = new Map<string, StressMarginalProbabilities>();
  const getMarginals = (sourceKey: string, rows: readonly FittedWeightedOutcome[]): StressMarginalProbabilities => {
    let entry = marginalProbabilities.get(sourceKey);
    if (!entry) {
      entry = buildStressMarginalProbabilities(rows);
      marginalProbabilities.set(sourceKey, entry);
    }
    return entry;
  };
  const onsetBackoffWeight = (sourceKey: string, onsetLast: string): number => {
    const exactTotal = rowTotal(model.nucleusByOnsetStress?.[`${sourceKey}|${onsetLast}`]);
    const classTotal = rowTotal(
      model.nucleusByOnsetClassStress?.[`${sourceKey}|${naturalClass(onsetLast, phonemeBySound)}`],
    );
    return backoffPositionWeight(exactTotal, classTotal);
  };
  const onsetRimeBans = rules.nucleusRepair.rimes.onsetRime;
  const acceptByOnsetLast = new Map<string | undefined, (phones: readonly Phoneme[]) => boolean>();
  const getAccept = (onsetLast: string | undefined, onset: readonly Phoneme[]) => {
    let accept = acceptByOnsetLast.get(onsetLast);
    if (!accept) {
      const banned = excludedAfterOnset(onset, "nucleus", onsetRimeBans);
      accept = (phones: readonly Phoneme[]) => {
        const sound = phones[0]?.sound;
        if (!sound) return false;
        return !banned?.has(sound);
      };
      acceptByOnsetLast.set(onsetLast, accept);
    }
    return accept;
  };
  const posIds: Record<FittedPos, number> = { mono: 0, init: 1, medial: 2, final: 3 };
  const stressIds: Record<FittedStressLetter, number> = { P: 0, S: 1, U: 2 };
  const sourceCache = new Array<StressNucleusSource | undefined>(12);
  const getStressSource = (pos: FittedPos, stress: FittedStressLetter): StressNucleusSource => {
    const slot = posIds[pos] * 3 + stressIds[stress];
    let source = sourceCache[slot];
    if (!source) {
      source = resolveStressNucleusSource(model, pos, stress);
      sourceCache[slot] = source;
    }
    return source;
  };
  const codaLengthFactors = new Map<string, ReturnType<typeof buildCodaLengthFactors>>();
  const getCodaLengthFactors = (pos: FittedPos, stress: FittedStressLetter) => {
    const key = `${pos}:${stress}`;
    let factors = codaLengthFactors.get(key);
    if (!factors) {
      factors = buildCodaLengthFactors(pickRimeRowsStress(model, pos, stress));
      codaLengthFactors.set(key, factors);
    }
    return factors;
  };
  const secondVowelFactors = model.vowelPairs && buildSecondVowelFactors(model.vowelPairs);
  const onsetVowelFactors = new Map<string, ReadonlyMap<string, number> | undefined>();
  const getOnsetVowelFactors = (pos: FittedPos, onset: readonly Phoneme[], onsetLast: string) => {
    if (!model.onsetVowels) return undefined;
    const sounds = onset.map(phone => phone.sound).join(" ");
    const prior = PRIOR_ONSET_SYLLABLES[pos === "mono" ? "mono" : "longer"];
    const key = `${prior}|${sounds}`;
    if (!onsetVowelFactors.has(key)) {
      onsetVowelFactors.set(key, buildOnsetVowelFactors(model.onsetVowels, sounds, prior, (place, stress) =>
        pickNucleusRowsStress(model, place, stress, onsetLast, phonemeBySound)));
    }
    return onsetVowelFactors.get(key);
  };
  const prepared = new Map<string, FittedWeightedOutcome[]>();
  const cached = (key: string, build: () => FittedWeightedOutcome[]): FittedWeightedOutcome[] => {
    let rows = prepared.get(key);
    if (!rows) {
      rows = build();
      prepared.set(key, rows);
    }
    return rows;
  };
  const scaledRows = new WeakMap<readonly FittedWeightedOutcome[], Map<ReadonlyMap<string, number>, FittedWeightedOutcome[]>>();
  const scaled = (rows: readonly FittedWeightedOutcome[], factors: ReadonlyMap<string, number>) => {
    let byFactors = scaledRows.get(rows);
    if (!byFactors) scaledRows.set(rows, byFactors = new Map());
    let result = byFactors.get(factors);
    if (!result) {
      result = rows.map(row => ({ ...row, weight: row.weight * (factors.get(row.outcome) ?? 1) }));
      byFactors.set(factors, result);
    }
    return result;
  };
  return (pos: FittedPos, onset: readonly Phoneme[], rand: RNG,
    penalty?: ClusterContext["repetitionPenalty"], stress?: NucleusWeights, codaLength?: number,
    finalRimes?: FinalRimes, previousVowel?: string): Phoneme[] => {
    const onsetLast = onset.at(-1)?.sound ?? "#";
    const closed = codaLength === undefined ? undefined : codaLength > 0;
    const monoSource = pos === "mono" && closed !== undefined
      ? getStressSource("mono", "P")
      : undefined;
    const stressSource = monoSource === undefined && stress
      ? getStressSource(pos, stress.level)
      : undefined;

    let rows: FittedWeightedOutcome[];
    if (pos === "mono" && closed !== undefined && monoSource?.kind === "stress") {
      const plainKey = `${monoSource.key}|${onsetLast}`;
      const plainRows = cached(plainKey, () => pickNucleusRowsStress(model, "mono", "P", onsetLast, phonemeBySound));
      const targets = monoTargets?.[closed ? 1 : 0];
      rows = targets
        ? cached(`${plainKey}|${closed ? "closed" : "open"}`, () => reweightStressNucleusRows(
          plainRows,
          targets,
          getMarginals(monoSource.key, monoSource.marginal),
          onsetBackoffWeight(monoSource.key, onsetLast),
        ))
        : plainRows;
    } else if (stress && stressSource?.kind === "stress") {
      const plainKey = `${stressSource.key}|${onsetLast}`;
      const plainRows = cached(plainKey, () =>
        pickNucleusRowsStress(model, pos, stress.level, onsetLast, phonemeBySound));
      rows = stress.byNucleusProbability.size > 0
        ? cached(`${plainKey}|${stress.key}`, () => reweightStressNucleusRows(
          plainRows,
          stress.byNucleusProbability,
          getMarginals(stressSource.key, stressSource.marginal),
          onsetBackoffWeight(stressSource.key, onsetLast),
          supportedNuclei,
        ))
        : plainRows;
    } else {
      const plainKey = `${pos}|${onsetLast}`;
      const plainRows = cached(plainKey, () => pickNucleusRows(model, pos, onsetLast, phonemeBySound));
      rows = stress
        ? cached(`${plainKey}|${stress.key}`, () => plainRows.map(row =>
          ({ ...row, weight: row.weight * (stress.byNucleus.get(row.outcome) ?? 1) })))
        : plainRows;
    }
    const source = monoSource ?? stressSource;
    if (source?.kind === "stress" && codaLength !== undefined && (codaLength || finalRimes)) {
      const bucket = codaLengthIndex(codaLength);
      const closureRows = rows;
      const rootLength = finalRimes?.length ?? "";
      rows = cached(`${source.key}|${onsetLast}|${stress?.key ?? "mono"}|coda ${bucket}|${rootLength}`, () => {
        const level = stress?.level ?? "P";
        const byCoda = bucket ? getCodaLengthFactors(pos, level)[bucket - 1] : undefined;
        const byRoot = finalRimes?.vowelFactors(level, codaLength);
        return closureRows.map(row => ({
          ...row, weight: row.weight * (byCoda?.get(row.outcome) ?? 1) * (byRoot?.get(row.outcome) ?? 1),
        }));
      });
    }
    const factors = onset.length
      ? getOnsetVowelFactors(pos, onset, onsetLast)
      : previousVowel === undefined ? undefined : secondVowelFactors?.get(previousVowel);
    if (factors) rows = scaled(rows, factors);
    if (penalty) {
      rows = rows.map(row =>
        row.outcome === penalty.sound ? { ...row, weight: row.weight * penalty.multiplier } : row);
    }
    return sample(rows, rand, 1, getAccept(onset.at(-1)?.sound, onset));
  };
}

export function lastPhoneSound(syllable: Syllable): string {
  const coda = syllable.coda.at(-1);
  if (coda) return coda.sound;
  return syllable.nucleus.at(-1)?.sound ?? "#";
}

export function finishLexicalRoot(
  word: { syllables: Syllable[]; pronunciation: string; written: { clean: string; hyphenated: string } },
  plans: readonly SyllableShapePlan[] | undefined,
  input: RootBuildInput,
  rules: RootRules,
  engineLabel: string,
  planned?: PlannedStress,
): Syllable[] {
  const t = input.trace;
  runRootRepairs(word, rules.repairs, rules.tables, t);
  const context = engineWordContext(
    word.syllables,
    input,
    plans,
    noDraws(`${engineLabel} drew outside stress stages.`),
    rules.rootRepetition,
  );
  context.word = word;
  context.rand = input.streams("assign_stress");
  traceStage(t, "applyStress", word, () => applyStress(context, rules.stress, planned));
  context.rand = input.streams("post_stress_repair");
  traceStage(t, "repairStressedNuclei", word, () =>
    repairStressedNuclei(context, rules.nucleusRepair),
  );
  traceStage(t, "repairNucleusWordPositions", word, () => {
    repairRootNuclei(context, rules.nucleusRepair);
    clearBannedSecondaryStress(context, rules.stress.nucleus);
  });
  const alternations = rules.unstressedRootNuclei;
  if (alternations && word.syllables.length > 1) {
    traceStage(t, "alternateUnstressedRootNuclei", word, () =>
      alternateUnstressedRootNuclei(context, rules.nucleusRepair, alternations, input.affixes),
    );
  }
  return word.syllables;
}

function trimMedialCoda(
  rules: FittedRules, left: Syllable, right: Syllable, input: RootBuildInput, index: number,
): void {
  if (left.coda.length < 2 || !right.onset.length) return;
  const drop = rules.medialCodaDrops?.find(rule =>
    rule.onsetInitial === right.onset[0].sound && matchesCoda(left.coda, rule.coda));
  if (!drop?.probability) return;
  const following = [...right.onset, ...right.nucleus, ...right.coda];
  if (drop.keepBefore.some(sounds => matchesCoda(following, sounds))) return;
  const shorter = left.coda.slice(0, -1);
  if (!fittedClusterAllowed(rules, "coda", false)(shorter)
    || !rimeAccept(rules, left.onset, false)(left.nucleus, shorter)) return;
  if (!coinFlip(input.streams("adjust_boundary"), drop.probability)) return;
  input.trace?.recordStructural({
    event: "junctionBoundaryDrop", probability: drop.probability,
    dropped: left.coda.at(-1)!.sound, preDropCoda: left.coda.map(p => p.sound),
    remainingCoda: shorter.map(p => p.sound), onset: right.onset.map(p => p.sound),
    leftSyllableIndex: index - 1, rightSyllableIndex: index,
  });
  left.coda = shorter;
}

/**
 * D3: after adjustBoundary may trim the previous coda, redraw the current
 * onset so it is conditioned on the surviving neighbour phone. The redrawn
 * onset must still be legal with the already-drawn nucleus+coda (otherwise
 * assertRootRimeCompatibility throws, e.g. /r/+/r/).
 */
export function adjustBoundaryThenAlignOnset(
  rules: FittedRules,
  prev: Syllable,
  current: Syllable,
  input: RootBuildInput,
  rightSyllableIndex: number,
  drawOnset: (previous: string, accept: (phones: readonly Phoneme[]) => boolean) => Phoneme[],
  isEndOfWord: boolean,
  acceptOnset: (phones: readonly Phoneme[]) => boolean,
): void {
  const phoneBefore = lastPhoneSound(prev);
  const onsetBefore = current.onset.map((p) => p.sound);
  trimMedialCoda(rules, prev, current, input, rightSyllableIndex);
  adjustBoundary(
    rules.tables,
    rules.boundaryDrops,
    prev,
    current,
    input.streams("adjust_boundary"),
    rightSyllableIndex,
    input.trace,
  );
  const phoneAfter = lastPhoneSound(prev);
  if (phoneAfter === phoneBefore) return;
  const compatible = (onset: readonly Phoneme[]) =>
    acceptOnset(onset) && rimeAccept(rules, onset, isEndOfWord)(current.nucleus, current.coda);
  const redrawn = drawOnset(phoneAfter, compatible);
  // If no legal onset matches the new neighbour, keep the pre-trim onset
  // rather than shipping an illegal root (capture would abort).
  if (!compatible(redrawn)) return;
  input.trace?.recordStructural({
    event: "onsetNeighborRedraw",
    syllableIndex: rightSyllableIndex,
    previousPhoneBefore: phoneBefore,
    previousPhoneAfter: phoneAfter,
    onsetBefore,
    onsetAfter: redrawn.map((p) => p.sound),
  });
  current.onset = redrawn;
}

export { fittedPosition };
