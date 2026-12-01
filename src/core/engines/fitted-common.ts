/**
 * Shared helpers for #555 E3 fitted root engines.
 */
import type { Phoneme, Syllable, SyllableShapePlan } from "../../types.js";
import { adjustBoundary, repairVowelHiatus } from "../segment-boundaries.js";
import {
  repairClusters,
  repairClusterShape,
  repairFinalCoda,
  repairHAfterBackVowel,
} from "../repair.js";
import { applyStress } from "../pronounce.js";
import { clearBannedSecondaryStress } from "../stress-repair.js";
import {
  alternateUnstressedRootNuclei,
  repairRootNuclei,
  repairStressedNuclei,
} from "../nucleus-repair.js";
import {
  engineWordContext,
  type RepairId,
  type RootBuildInput,
  type VarietyRules,
} from "../root-engine.js";
import { noDraws } from "../stage-streams.js";
import { traceStage } from "../trace.js";
import getWeightedOption from "../../utils/getWeightedOption.js";
import type { RNG } from "../../utils/random.js";
import { phonemes } from "../../elements/phonemes.js";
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
  vowelNextTablePos,
  type FittedEngineTables,
  type FittedPos,
  type FittedWeightedOutcome,
} from "./fitted-data.js";

/**
 * Diagnostic: exact contexts with fewer than this many observations are "sparse"
 * in tests. Runtime draws always use X4 class-backoff probabilities (not a
 * hard switch on this threshold).
 */
export const SPARSE_CONTEXT_MIN = 5;

/** E2 full-reference class-backoff α for vowelNext / previousVowel. */
export const FITTED_CLASS_BACKOFF_ALPHA = 64;

const bySound = new Map(phonemes.map((phone) => [phone.sound, phone]));

/** Natural class used for onset→nucleus backoff (mirrors E2 X4). */
export function naturalClass(sound: string): string {
  if (sound === "#") return "edge";
  const phone = bySound.get(sound);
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

export function runVarietyRepairs(
  id: RepairId,
  syllables: Syllable[],
  rules: VarietyRules,
  trace: RootBuildInput["trace"],
): void {
  const tables = rules.tables;
  switch (id) {
  case "repairClusters":
    if (tables.bannedSet) {
      repairClusters(syllables, tables.bannedSet, tables.clusterRepair!, trace);
    }
    return;
  case "repairFinalCoda":
    if (tables.allowedFinalSet) repairFinalCoda(syllables, tables.allowedFinalSet, trace);
    return;
  case "repairClusterShape":
    if (
      tables.clusterLimits ||
      tables.config.codaConstraints?.voicingAgreement ||
      tables.config.codaConstraints?.homorganicNasalStop
    ) {
      repairClusterShape(
        syllables,
        {
          clusterLimits: tables.clusterLimits,
          sonorityConstraints: tables.sonorityConstraints,
          codaConstraints: tables.config.codaConstraints,
          sonorityBySound: tables.sonorityBySound,
          codaAppendantSet: tables.codaAppendantSet,
          sonorityExemptSet: tables.sonorityExemptSet,
        },
        trace,
      );
    }
    return;
  case "repairHAfterBackVowel":
    repairHAfterBackVowel(syllables, trace);
    return;
  default: {
    const _exhaustive: never = id;
    void _exhaustive;
  }
  }
}

function phoneMap(pool: readonly Phoneme[]): Map<string, Phoneme> {
  const map = new Map<string, Phoneme>();
  for (const phone of pool) {
    if (!map.has(phone.sound)) map.set(phone.sound, phone);
  }
  return map;
}

/** Resolve space-separated sounds against a position inventory; skip unknown. */
export function resolveCluster(
  outcome: string,
  pool: readonly Phoneme[],
): Phoneme[] | undefined {
  if (outcome === "") return [];
  const bySound = phoneMap(pool);
  const phones: Phoneme[] = [];
  for (const sound of outcome.split(" ")) {
    const phone = bySound.get(sound);
    if (!phone) return undefined;
    phones.push(phone);
  }
  return phones;
}

function filterByLength(
  rows: readonly FittedWeightedOutcome[],
  length: number | undefined,
): FittedWeightedOutcome[] {
  if (length === undefined) return [...rows];
  const matched = rows.filter((row) => {
    const n = row.outcome === "" ? 0 : row.outcome.split(" ").length;
    return n === length;
  });
  return matched.length ? matched : [...rows];
}

export function drawOutcome(
  rows: readonly FittedWeightedOutcome[],
  rand: RNG,
  length?: number,
): string {
  const options = filterByLength(rows, length);
  if (options.length === 0) throw new Error("Fitted engine: empty weight table.");
  return getWeightedOption(
    options.map((row) => [row.outcome, row.weight] as [string, number]),
    rand,
  );
}

export function drawCluster(
  rows: readonly FittedWeightedOutcome[],
  pool: readonly Phoneme[],
  rand: RNG,
  length?: number,
  accept?: (phones: Phoneme[]) => boolean,
): Phoneme[] {
  const ok = (phones: Phoneme[]) => !accept || accept(phones);

  // Retry when a table outcome is outside the inventory or fails variety bans.
  for (let attempt = 0; attempt < 16; attempt++) {
    const outcome = drawOutcome(rows, rand, length);
    const phones = resolveCluster(outcome, pool);
    if (phones && ok(phones)) return phones;
  }
  // Prefer planned-length deterministic fallbacks, then any accepting non-empty
  // row (skip empty outcomes here so a banned length-3 plan does not collapse
  // to an empty onset before legal shorter clusters are tried).
  for (const row of filterByLength(rows, length)) {
    const phones = resolveCluster(row.outcome, pool);
    if (phones && ok(phones)) return phones;
  }
  for (const row of rows) {
    const phones = resolveCluster(row.outcome, pool);
    if (!phones || phones.length === 0) continue;
    if (ok(phones)) return phones;
  }
  // Legal singleton from the inventory when the planned shape is unavailable.
  for (const phone of pool) {
    if (ok([phone])) return [phone];
  }
  if (ok([])) return [];
  if (pool.length === 0) throw new Error("Fitted engine: empty phoneme pool.");
  throw new Error("Fitted engine: no cluster satisfies variety constraints.");
}

/** Shared variety hard-ban filter for a fully drawn onset or coda cluster. */
export function clusterHardBanAccept(
  rules: VarietyRules,
  position: "onset" | "coda",
  isEndOfWord: boolean,
): (phones: Phoneme[]) => boolean {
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

/** Filter onset draws against variety hard bans (weights + explicit lists). */
export function onsetAccept(
  rules: VarietyRules,
): (phones: Phoneme[]) => boolean {
  return clusterHardBanAccept(rules, "onset", false);
}

/** Filter nucleus draws against onset→nucleus bans from the variety. */
export function nucleusAccept(
  rules: VarietyRules,
  onset: readonly Phoneme[],
): (phones: Phoneme[]) => boolean {
  return (phones) => {
    const sound = phones[0]?.sound;
    if (!sound) return false;
    return isNucleusCompatibleWithOnset(sound, onset, rules.nucleusRepair.rimes.onsetRime);
  };
}

/**
 * Filter coda draws against onset→coda / nucleus→coda bans and shared variety
 * hard bans. Word-final coda bans (`bannedWordFinalCodas` / final weights)
 * apply only when `isEndOfWord` is true.
 */
export function codaAccept(
  rules: VarietyRules,
  onset: readonly Phoneme[],
  nucleus: readonly Phoneme[],
  isEndOfWord: boolean,
): (phones: Phoneme[]) => boolean {
  const banned = excludedAfterOnset(onset, "coda", rules.nucleusRepair.rimes.onsetRime);
  const hardOk = clusterHardBanAccept(rules, "coda", isEndOfWord);
  return (phones) => {
    if (banned && phones.some((p) => banned.has(p.sound))) return false;
    if (!hardOk(phones)) return false;
    const nucleusSound = nucleus[0]?.sound;
    if (!nucleusSound) return phones.length === 0;
    return isNucleusCompatibleWithCoda(nucleusSound, phones, rules.nucleusRepair.rimes.nucleusCoda);
  };
}

/**
 * Filter joint rime outcomes (nucleus + coda) against onset bans and shared
 * variety coda hard bans (final-only when `isEndOfWord`).
 */
export function rimeAccept(
  rules: VarietyRules,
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

export function rowTotal(rows: readonly FittedWeightedOutcome[] | undefined): number {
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

/** Predictive probability of one outcome under the same X4 class-backoff model. */
export function classBackoffProbability(
  exact: readonly FittedWeightedOutcome[] | undefined,
  classRows: readonly FittedWeightedOutcome[] | undefined,
  positionRows: readonly FittedWeightedOutcome[] | undefined,
  outcome: string,
  alpha: number = FITTED_CLASS_BACKOFF_ALPHA,
): number {
  const rows = materializeClassBackoffWeights(exact, classRows, positionRows, alpha);
  const hit = rows.find((row) => row.outcome === outcome);
  const sum = rowTotal(rows);
  return hit && sum > 0 ? hit.weight / sum : 0;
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
const vowelNextPositionMarginalCache = new WeakMap<
  FittedEngineTables,
  Map<FittedPos, FittedWeightedOutcome[]>
>();

/**
 * Position marginal for onset→nucleus class-backoff: sum of every
 * `pos|*` exact context (matches fit-estimate `_position` aggregation).
 * Do **not** substitute independent `nucleusByPos` / `nucleusByPosMarginal`,
 * which mixes a different conditioning family and maps `init`→`medial`.
 */
export function nucleusOnsetPositionMarginal(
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

function vowelNextPositionMarginal(
  tables: FittedEngineTables,
  slot: FittedPos,
): FittedWeightedOutcome[] {
  let byPos = vowelNextPositionMarginalCache.get(tables);
  if (!byPos) {
    byPos = new Map();
    vowelNextPositionMarginalCache.set(tables, byPos);
  }
  const cached = byPos.get(slot);
  if (cached) return cached;

  const prefix = `${slot}|`;
  const positionMerged = new Map<string, number>();
  for (const [key, rows] of Object.entries(tables.vowelNextByVowel)) {
    if (!key.startsWith(prefix)) continue;
    for (const row of rows) {
      positionMerged.set(row.outcome, (positionMerged.get(row.outcome) ?? 0) + row.weight);
    }
  }
  const rows = [...positionMerged.entries()]
    .map(([outcome, weight]) => ({ outcome, weight }))
    .sort((a, b) => b.weight - a.weight || a.outcome.localeCompare(b.outcome));
  byPos.set(slot, rows);
  return rows;
}

/**
 * Onset-conditioned nucleus rows from X4 class-backoff fitted probabilities.
 */
export function pickNucleusRows(
  tables: FittedEngineTables,
  pos: FittedPos,
  onsetLast: string | undefined,
  mode: "independent" | "onset-conditioned",
): FittedWeightedOutcome[] {
  if (mode === "onset-conditioned" && onsetLast !== undefined) {
    const key = `${pos}|${onsetLast}`;
    return materializeClassBackoffWeights(
      tables.nucleusByOnset[key],
      tables.nucleusByOnsetClass[`${pos}|${naturalClass(onsetLast)}`],
      nucleusOnsetPositionMarginal(tables, pos),
    );
  }
  return tables.nucleusByPosMarginal[rimeTablePos(pos)] ?? tables.nucleusByPos[rimeTablePos(pos)];
}

/** Vowel→next-sound rows via X4 class-backoff over E2 vowelNext tables. */
export function pickVowelNextRows(
  tables: FittedEngineTables,
  pos: FittedPos,
  vowel: string | undefined,
): FittedWeightedOutcome[] {
  const slot = vowelNextTablePos(pos);
  const positionRows = vowelNextPositionMarginal(tables, slot);
  if (vowel === undefined) return positionRows;
  return materializeClassBackoffWeights(
    tables.vowelNextByVowel[`${slot}|${vowel}`],
    tables.vowelNextByVowelClass[`${slot}|${naturalClass(vowel)}`],
    positionRows,
  );
}

export function pickCodaRows(tables: FittedEngineTables, pos: FittedPos): FittedWeightedOutcome[] {
  return tables.codaByPos[rimeTablePos(pos)];
}

export function lastPhoneSound(syllable: Syllable): string {
  const coda = syllable.coda.at(-1);
  if (coda) return coda.sound;
  return syllable.nucleus.at(-1)?.sound ?? "#";
}

export function finishLexicalRoot(
  word: { syllables: Syllable[]; pronunciation: string; written: { clean: string; hyphenated: string } },
  plans: readonly SyllableShapePlan[],
  input: RootBuildInput,
  rules: VarietyRules,
  engineLabel: string,
): Syllable[] {
  const t = input.trace;
  for (const repairId of rules.repairs) {
    traceStage(t, repairId, word, () => runVarietyRepairs(repairId, word.syllables, rules, t));
  }
  const context = engineWordContext(
    word.syllables,
    input,
    plans,
    noDraws(`${engineLabel} drew outside stress stages.`),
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
  const alternations = rules.tables.config.unstressedRootNuclei;
  if (alternations?.mode === input.mode && word.syllables.length > 1) {
    traceStage(t, "alternateUnstressedRootNuclei", word, () =>
      alternateUnstressedRootNuclei(context, rules.nucleusRepair, alternations, input.affixes),
    );
  }
  return word.syllables;
}

export function applyBoundaryAndHiatus(
  rules: VarietyRules,
  syllables: Syllable[],
  input: RootBuildInput,
): void {
  const t = input.trace;
  for (let i = 1; i < syllables.length; i++) {
    adjustBoundary(
      rules.tables,
      syllables[i - 1],
      syllables[i],
      input.streams("adjust_boundary"),
      i,
      t,
    );
  }
  if (syllables.length > 1) {
    repairVowelHiatus(
      rules.tables.bridgePhonemeOptions,
      syllables,
      input.streams("repair_vowel_hiatus"),
      t,
    );
  }
}

/**
 * D3: after adjustBoundary may trim the previous coda, redraw the current
 * onset so it is conditioned on the surviving neighbour phone. The redrawn
 * onset must still be legal with the already-drawn nucleus+coda (otherwise
 * assertRootRimeCompatibility throws, e.g. /r/+/r/).
 */
export function adjustBoundaryThenAlignOnset(
  rules: VarietyRules,
  prev: Syllable,
  current: Syllable,
  input: RootBuildInput,
  rightSyllableIndex: number,
  fitted: FittedEngineTables,
  pos: FittedPos,
  onsetPool: readonly Phoneme[],
  onsetLength: number | undefined,
  selectRand: RNG,
  isEndOfWord: boolean,
): void {
  const phoneBefore = lastPhoneSound(prev);
  const onsetBefore = current.onset.map((p) => p.sound);
  adjustBoundary(
    rules.tables,
    prev,
    current,
    input.streams("adjust_boundary"),
    rightSyllableIndex,
    input.trace,
  );
  const phoneAfter = lastPhoneSound(prev);
  if (phoneAfter === phoneBefore) return;
  const hardOnsetOk = onsetAccept(rules);
  const compatible = (onset: Phoneme[]) =>
    hardOnsetOk(onset) && rimeAccept(rules, onset, isEndOfWord)(current.nucleus, current.coda);
  const redrawn = drawCluster(
    pickOnsetRows(fitted, pos, phoneAfter),
    onsetPool,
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
