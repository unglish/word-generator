/**
 * Shared helpers for #555 E3 fitted root engines.
 */
import { prepareRootFinalCodas } from "../root-final-codas.js";
import { matchingCodaPenalty, weightMatchingCoda } from "../root-repetition.js";
import type { RootShapeWeights } from "../shape-planner.js";
import { fittedClusterAccept } from "./fitted-cluster-legality.js";
import type { ClusterContext, Phoneme, Syllable, SyllableShapePlan } from "../../types.js";
import { adjustBoundary, type BoundaryDropPolicy } from "../segment-boundaries.js";
import { runRootRepairs } from "../repair.js";
import { applyStress } from "../pronounce.js";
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
import { vowelMultiplier, type ProtoLevel, type ProtoPosition } from "../proto-stress.js";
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
import {
  fittedPosition,
  onsetTablePos,
  rimeTablePos,
  type FittedEngineTables,
  type FittedPos,
  type FittedWeightedOutcome,
} from "./fitted-data.js";
import {
  createClusterResolver, createClusterSampler, prepareDistribution, sampleDistribution,
  type ClusterSampler, type WeightedDistribution,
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

/** Resolve table outcomes once, using the configured inventory and audited final codas. */
export function prepareRimes(
  rules: RootRules,
  config: Pick<FittedEdgeConfig, "model" | "rootFinalCodas">,
  pos: FittedPos,
) {
  const tables = rules.tables;
  const final = pos === "final" || pos === "mono";
  const counts = final && config.rootFinalCodas;
  const audit = counts ? prepareRootFinalCodas(tables, counts) : undefined;
  const legalCluster = fittedClusterAccept(tables, "coda", final);
  const resolveCoda = createClusterResolver(tables.positionPhonemes.coda);
  const byNucleus: RimesByNucleus = new Map();
  for (const row of pickRimeRows(config.model, pos)) {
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
    const key = `${vowel}/${length}/${onsetTail}`;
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
      let choices = fitted.filter(([coda]) => coda.length === length && accept(coda));
      if (!choices.length && length === 0 && accept([])) {
        distributions.set(key, "empty");
        return [];
      }
      if (!choices.length && audit) {
        // A custom corpus can license codas absent from the fitted training table.
        const listed = audit.get(vowel);
        choices = (listed?.get(length) ?? listed?.get(1) ?? []).filter(([coda]) => accept(coda));
      }
      if (!choices.length) choices = fitted.filter(([coda]) => accept(coda));
      if (!choices.length) {
        if (accept([])) {
          distributions.set(key, "empty");
          return [];
        }
        throw new Error("Fitted engine: no coda satisfies variety constraints.");
      }
      const penalty = matchingCodaPenalty(repetition, onset);
      if (penalty) choices = weightMatchingCoda(choices, coda => coda[0]?.sound ?? "", penalty, preserved);
      entry = prepareDistribution(choices, weightOf);
      distributions.set(key, entry);
    }
    return entry === "empty" ? [] : sampleDistribution(entry, rand)[0].slice();
  }

  return { byNucleus, audit, draw };
}

/**
 * Diagnostic: exact contexts with fewer than this many observations are "sparse"
 * in tests. Runtime draws always use X4 class-backoff probabilities (not a
 * hard switch on this threshold).
 */
export const SPARSE_CONTEXT_MIN = 5;

/** E2 full-reference class-backoff α for vowelNext / previousVowel. */
export const FITTED_CLASS_BACKOFF_ALPHA = 64;

/** Root rules plus the fitted engines' boundary drop chances. */
export interface FittedRules extends RootRules {
  boundaryDrops: BoundaryDropPolicy;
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
export function clusterHardBanAccept(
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

/** Filter onset draws against variety hard bans (weights + explicit lists). */
export function onsetAccept(
  rules: RootRules,
): (phones: readonly Phoneme[]) => boolean {
  return clusterHardBanAccept(rules, "onset", false);
}

/** Filter nucleus draws against onset→nucleus bans from the variety. */
function nucleusAccept(
  rules: RootRules,
  onset: readonly Phoneme[],
): (phones: readonly Phoneme[]) => boolean {
  return (phones) => {
    const sound = phones[0]?.sound;
    if (!sound) return false;
    return isNucleusCompatibleWithOnset(sound, onset, rules.nucleusRepair.rimes.onsetRime);
  };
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
  return tables.onsetByPos[onsetTablePos(pos)];
}

export function pickRimeRows(tables: FittedEngineTables, pos: FittedPos): FittedWeightedOutcome[] {
  return tables.rimeByPos[rimeTablePos(pos)];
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
  Map<FittedPos, FittedWeightedOutcome[]>
>();
/**
 * Position marginal for onset→nucleus class-backoff: sum of every
 * `pos|*` exact context (matches fit-estimate `_position` aggregation).
 * Do **not** substitute independent `nucleusByPos` / `nucleusByPosMarginal`,
 * which mixes a different conditioning family and maps `init`→`medial`.
 */
function nucleusOnsetPositionMarginal(
  tables: FittedEngineTables,
  pos: FittedPos,
): FittedWeightedOutcome[] {
  let byPos = nucleusOnsetPositionMarginalCache.get(tables);
  if (!byPos) {
    byPos = new Map();
    nucleusOnsetPositionMarginalCache.set(tables, byPos);
  }
  const cached = byPos.get(pos);
  if (cached) return cached;

  const prefix = `${pos}|`;
  const merged = new Map<string, number>();
  for (const [key, rows] of Object.entries(tables.nucleusByOnset)) {
    if (!key.startsWith(prefix)) continue;
    for (const row of rows) {
      merged.set(row.outcome, (merged.get(row.outcome) ?? 0) + row.weight);
    }
  }
  const rows = [...merged.entries()]
    .map(([outcome, weight]) => ({ outcome, weight }))
    .sort((a, b) => b.weight - a.weight || a.outcome.localeCompare(b.outcome));
  byPos.set(pos, rows);
  return rows;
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

/** Build an inventory-specific sampler for the fixed onset-conditioned backoff rows. */
export function createNucleusSampler(model: FittedEngineTables, rules: RootRules) {
  const { phonemeBySound, positionPhonemes } = rules.tables;
  const sample = createClusterSampler(positionPhonemes.nucleus);
  const prepared = new Map<string, FittedWeightedOutcome[]>();
  return (pos: FittedPos, onset: readonly Phoneme[], rand: RNG,
    penalty?: ClusterContext["repetitionPenalty"],
    proto?: { level: ProtoLevel; position: ProtoPosition; closed?: boolean }): Phoneme[] => {
    const onsetLast = onset.at(-1)?.sound ?? "#";
    // PROTOTYPE variant "planned": the planned stress level reweights each vowel.
    const baseKey = proto
      ? `${pos}|${onsetLast}|${proto.level}|${proto.position}|${proto.closed}`
      : `${pos}|${onsetLast}`;
    let baseRows = prepared.get(baseKey);
    if (!baseRows) {
      baseRows = pickNucleusRows(model, pos, onsetLast, phonemeBySound);
      if (proto) {
        baseRows = baseRows.map(row => ({
          ...row,
          weight: row.weight * vowelMultiplier(row.outcome, proto.level, proto.position, proto.closed),
        }));
      }
      prepared.set(baseKey, baseRows);
    }
    if (!penalty) return sample(baseRows, rand, 1, nucleusAccept(rules, onset));
    const penaltyKey = `${baseKey}|${penalty.sound}|${penalty.multiplier}`;
    let penalizedRows = prepared.get(penaltyKey);
    if (!penalizedRows) {
      penalizedRows = baseRows.map(row => row.outcome === penalty.sound
        ? { ...row, weight: row.weight * penalty.multiplier } : row);
      prepared.set(penaltyKey, penalizedRows);
    }
    return sample(penalizedRows, rand, 1, nucleusAccept(rules, onset));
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
  traceStage(t, "applyStress", word, () => applyStress(context, rules.stress));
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
  fitted: FittedEngineTables,
  pos: FittedPos,
  sampleOnset: ClusterSampler,
  onsetLength: number | undefined,
  selectRand: RNG,
  isEndOfWord: boolean,
  acceptOnset = onsetAccept(rules),
): void {
  const phoneBefore = lastPhoneSound(prev);
  const onsetBefore = current.onset.map((p) => p.sound);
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
  const redrawn = sampleOnset(
    pickOnsetRows(fitted, pos, phoneAfter),
    selectRand,
    onsetLength,
    compatible,
  );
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
