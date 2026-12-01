import { addCount, histogram, type Histogram } from "./joint.js";
import { naturalClass, type NeighborTables } from "./fit-tables.js";

export const ESTIMATION_METHODS = ["raw", "add-alpha", "class-backoff"] as const;
export type EstimationMethod = typeof ESTIMATION_METHODS[number];

/** Preregistered smoothing grid (X4 / #351). Dev picks; held-out reports. */
export const ALPHA_GRID = [0.5, 1, 2, 4, 8, 16, 32, 64] as const;

export interface ConditionalRow {
  total: number;
  counts: Record<string, number>;
}

export interface EstimatedTable {
  method: EstimationMethod;
  alpha: number | null;
  contexts: Record<string, ConditionalRow>;
  vocabulary: string[];
  events: number;
  _class?: Record<string, ConditionalRow>;
  _position?: Record<string, ConditionalRow>;
}

export interface MethodDiagnostics {
  /** Mean exp(entropy) of each training context's predictive distribution. */
  meanEffectiveSupport: number;
  /** Mean probability mass on outcomes with training count ≤ rareThreshold. */
  rareTailMass: number;
  rareThreshold: number;
  contexts: number;
}

export interface HeldOutScore {
  method: EstimationMethod;
  alpha: number | null;
  /** Every held-out event is graded; same denominator across methods. */
  events: number;
  coveredEvents: number;
  /** coveredEvents / events */
  coverage: number;
  zeroProbabilityEvents: number;
  /**
   * Mean −log p over all events. `"Infinity"` when any event has p = 0 (raw MLE).
   * JSON cannot carry IEEE Infinity, so the string is intentional.
   */
  meanNats: number | "Infinity";
  /** Mean −log p over covered events only; null when coverage is 0. */
  finiteMeanNats: number | null;
  singletonTrainContexts: number;
  diagnostics: MethodDiagnostics;
}

function parseVowelNext(key: string): { context: string; outcome: string; vowel: string } | null {
  const parts = /^((?:final|medial):\d+)\|(\S+) (.+)$/.exec(key);
  if (!parts) return null;
  return { context: `${parts[1]}|${parts[2]}`, outcome: parts[3], vowel: parts[2] };
}

function parsePreviousVowel(key: string): { context: string; outcome: string; vowel: string } | null {
  const parts = /^((?:initial|medial):\d+)\|(\S+) (.+)$/.exec(key);
  if (!parts) return null;
  return { context: `${parts[1]}|${parts[2]}`, outcome: parts[3], vowel: parts[3] };
}

/** Fitted onset→nucleus cells: `init|ʒ ɑ` (no stress tag; matches e2-engine-tables). */
function parseNucleusOnset(key: string): { context: string; outcome: string; vowel: string } | null {
  const parts = /^((?:init|medial|final|mono))\|(\S+) (.+)$/.exec(key);
  if (!parts) return null;
  return { context: `${parts[1]}|${parts[2]}`, outcome: parts[3], vowel: parts[3] };
}

/** Neighbor-table families used by compareEstimationMethods / NeighborTables. */
export type NeighborFamily = "vowelNext" | "previousVowel";
/** Includes fitted onset→nucleus cells for runtime/offline X4 checks. */
export type Family = NeighborFamily | "nucleusOnset";

function parseCell(family: Family, key: string) {
  if (family === "vowelNext") return parseVowelNext(key);
  if (family === "previousVowel") return parsePreviousVowel(key);
  if (family === "nucleusOnset") return parseNucleusOnset(key);
  const _exhaustive: never = family;
  return _exhaustive;
}

function classContext(family: Family, context: string): string {
  if (family === "nucleusOnset") {
    const parts = /^((?:init|medial|final|mono))\|(\S+)$/.exec(context);
    if (!parts) return `class|${context}`;
    return `${parts[1]}|${naturalClass(parts[2])}`;
  }
  const parts = /^((?:final|medial|initial):\d+)\|(\S+)$/.exec(context);
  if (!parts) return `class|${context}`;
  return `${parts[1]}|${naturalClass(parts[2])}`;
}

function buildRows(table: Histogram, family: Family): Record<string, ConditionalRow> {
  const rows: Record<string, ConditionalRow> = {};
  for (const [key, count] of Object.entries(table.counts)) {
    const parsed = parseCell(family, key);
    if (!parsed) continue;
    const row = rows[parsed.context] ??= { total: 0, counts: {} };
    row.total += count;
    row.counts[parsed.outcome] = (row.counts[parsed.outcome] ?? 0) + count;
  }
  return rows;
}

function vocabularyOf(rows: Record<string, ConditionalRow>): string[] {
  const vocab = new Set<string>();
  for (const row of Object.values(rows)) for (const outcome of Object.keys(row.counts)) vocab.add(outcome);
  return [...vocab].sort();
}

export function estimateRaw(table: Histogram, family: Family): EstimatedTable {
  const contexts = buildRows(table, family);
  return {
    method: "raw",
    alpha: null,
    contexts,
    vocabulary: vocabularyOf(contexts),
    events: table.total,
  };
}

export function estimateAddAlpha(table: Histogram, family: Family, alpha: number): EstimatedTable {
  if (!(alpha > 0) || !Number.isFinite(alpha)) throw new Error("add-alpha requires a positive finite alpha.");
  const raw = estimateRaw(table, family);
  return { ...raw, method: "add-alpha", alpha };
}

/**
 * Absolute-discounting-style backoff through natural classes of the conditioning
 * sound, then to the position/stress marginal. Open support via add-alpha at the
 * base so held-out unseen outcomes stay finite.
 */
export function estimateClassBackoff(table: Histogram, family: Family, alpha: number): EstimatedTable {
  if (!(alpha > 0) || !Number.isFinite(alpha)) throw new Error("class-backoff requires a positive finite alpha.");
  const full = buildRows(table, family);
  const byClass: Record<string, ConditionalRow> = {};
  const byPosition: Record<string, ConditionalRow> = {};
  for (const [context, row] of Object.entries(full)) {
    const classKey = classContext(family, context);
    const classRow = byClass[classKey] ??= { total: 0, counts: {} };
    classRow.total += row.total;
    for (const [outcome, count] of Object.entries(row.counts)) {
      classRow.counts[outcome] = (classRow.counts[outcome] ?? 0) + count;
    }
    const position = context.split("|")[0] ?? context;
    const positionRow = byPosition[position] ??= { total: 0, counts: {} };
    positionRow.total += row.total;
    for (const [outcome, count] of Object.entries(row.counts)) {
      positionRow.counts[outcome] = (positionRow.counts[outcome] ?? 0) + count;
    }
  }
  return {
    method: "class-backoff",
    alpha,
    contexts: full,
    vocabulary: vocabularyOf(full),
    events: table.total,
    _class: byClass,
    _position: byPosition,
  };
}

function logAdd(left: number, right: number): number {
  const maximum = Math.max(left, right);
  return maximum + Math.log(Math.exp(left - maximum) + Math.exp(right - maximum));
}

function scoreAddAlpha(row: ConditionalRow | undefined, outcome: string, alpha: number, vocabSize: number): number {
  const total = row?.total ?? 0;
  const count = row?.counts[outcome] ?? 0;
  return Math.log((count + alpha) / (total + alpha * Math.max(vocabSize, 1)));
}

function scoreBackoff(model: EstimatedTable, family: Family, context: string, outcome: string): number {
  const alpha = model.alpha ?? 1;
  const vocab = Math.max(model.vocabulary.length, 1);
  const full = model.contexts[context];
  const classRow = model._class?.[classContext(family, context)];
  const position = context.split("|")[0] ?? context;
  const positionRow = model._position?.[position];
  let logProbability = scoreAddAlpha(positionRow, outcome, alpha, vocab);
  for (const row of [classRow, full]) {
    logProbability = logAdd(
      row?.counts[outcome] ? Math.log(row.counts[outcome]) : -Infinity,
      Math.log(alpha) + logProbability,
    ) - Math.log((row?.total ?? 0) + alpha);
  }
  return logProbability;
}

export function scoreOutcome(model: EstimatedTable, family: Family, context: string, outcome: string): number {
  const vocab = Math.max(model.vocabulary.length, 1);
  if (model.method === "raw") {
    const row = model.contexts[context];
    const count = row?.counts[outcome] ?? 0;
    if (!row || !count) return Number.NEGATIVE_INFINITY;
    return Math.log(count / row.total);
  }
  if (model.method === "add-alpha") {
    return scoreAddAlpha(model.contexts[context], outcome, model.alpha ?? 1, vocab);
  }
  return scoreBackoff(model, family, context, outcome);
}

/** Predictive probability for one outcome under the fitted method. */
export function outcomeProbability(model: EstimatedTable, family: Family, context: string, outcome: string): number {
  const logProbability = scoreOutcome(model, family, context, outcome);
  return Number.isFinite(logProbability) ? Math.exp(logProbability) : 0;
}

/**
 * Enumerate the predictive support used for entropy / rare-tail mass.
 * Raw: train outcomes in the context (and empty if the context is unseen).
 * Smoothed methods: train vocabulary (open support approximated on observed labels).
 */
function predictiveOutcomes(model: EstimatedTable, context: string): string[] {
  if (model.method === "raw") {
    const row = model.contexts[context];
    return row ? Object.keys(row.counts).sort() : [];
  }
  return model.vocabulary;
}

export function contextEntropy(model: EstimatedTable, family: Family, context: string): number {
  const outcomes = predictiveOutcomes(model, context);
  if (!outcomes.length) return 0;
  let entropy = 0;
  for (const outcome of outcomes) {
    const p = outcomeProbability(model, family, context, outcome);
    if (p > 0) entropy -= p * Math.log(p);
  }
  return entropy;
}

export function effectiveSupport(model: EstimatedTable, family: Family, context: string): number {
  return Math.exp(contextEntropy(model, family, context));
}

export function rareTailMass(model: EstimatedTable, family: Family, context: string, rareThreshold = 2): number {
  const row = model.contexts[context];
  const outcomes = predictiveOutcomes(model, context);
  let mass = 0;
  for (const outcome of outcomes) {
    const trainCount = row?.counts[outcome] ?? 0;
    if (trainCount <= rareThreshold) mass += outcomeProbability(model, family, context, outcome);
  }
  return mass;
}

export function methodDiagnostics(model: EstimatedTable, family: Family, rareThreshold = 2): MethodDiagnostics {
  const contexts = Object.keys(model.contexts);
  if (!contexts.length) {
    return { meanEffectiveSupport: 0, rareTailMass: 0, rareThreshold, contexts: 0 };
  }
  let support = 0;
  let rare = 0;
  for (const context of contexts) {
    support += effectiveSupport(model, family, context);
    rare += rareTailMass(model, family, context, rareThreshold);
  }
  return {
    meanEffectiveSupport: support / contexts.length,
    rareTailMass: rare / contexts.length,
    rareThreshold,
    contexts: contexts.length,
  };
}

/**
 * Grade every held-out event. Methods share the same `events` denominator.
 * Zero-probability predictions (raw MLE) contribute infinite loss: `meanNats` is
 * `"Infinity"` and `coverage` reports the finite share.
 */
export function scoreHeldOut(model: EstimatedTable, heldOut: Histogram, family: Family): HeldOutScore {
  let events = 0;
  let coveredEvents = 0;
  let finiteNats = 0;
  let singletonTrainContexts = 0;
  for (const row of Object.values(model.contexts)) if (row.total === 1) singletonTrainContexts++;
  for (const [key, count] of Object.entries(heldOut.counts)) {
    const parsed = parseCell(family, key);
    if (!parsed) continue;
    events += count;
    const logProbability = scoreOutcome(model, family, parsed.context, parsed.outcome);
    if (Number.isFinite(logProbability)) {
      coveredEvents += count;
      finiteNats += -logProbability * count;
    }
  }
  const zeroProbabilityEvents = events - coveredEvents;
  return {
    method: model.method,
    alpha: model.alpha,
    events,
    coveredEvents,
    coverage: events ? coveredEvents / events : 1,
    zeroProbabilityEvents,
    meanNats: zeroProbabilityEvents > 0 ? "Infinity" : (events ? finiteNats / events : 0),
    finiteMeanNats: coveredEvents ? finiteNats / coveredEvents : null,
    singletonTrainContexts,
    diagnostics: methodDiagnostics(model, family),
  };
}

function scoreForSelection(score: HeldOutScore): number {
  // Prefer full coverage; among finite means, lower nats wins.
  if (score.meanNats === "Infinity") return Number.POSITIVE_INFINITY;
  return score.meanNats;
}

export function selectAlpha(dev: Histogram, family: Family, method: "add-alpha" | "class-backoff",
  train: Histogram): { alpha: number; scores: HeldOutScore[] } {
  const scores: HeldOutScore[] = [];
  let best: { alpha: number; score: HeldOutScore } | null = null;
  for (const alpha of ALPHA_GRID) {
    const model = method === "add-alpha" ? estimateAddAlpha(train, family, alpha) : estimateClassBackoff(train, family, alpha);
    const score = scoreHeldOut(model, dev, family);
    scores.push(score);
    const loss = scoreForSelection(score);
    const bestLoss = best ? scoreForSelection(best.score) : Number.POSITIVE_INFINITY;
    if (!best || loss < bestLoss || (loss === bestLoss && alpha < best.alpha)) {
      best = { alpha, score };
    }
  }
  if (!best) throw new Error("Alpha grid is empty.");
  return { alpha: best.alpha, scores };
}

export function compareEstimationMethods(train: NeighborTables, dev: NeighborTables, heldOut: NeighborTables) {
  const families: NeighborFamily[] = ["vowelNext", "previousVowel"];
  return Object.fromEntries(families.map(family => {
    const trainTable = train[family];
    const heldOutTable = heldOut[family];
    const raw = estimateRaw(trainTable, family);
    const add = selectAlpha(dev[family], family, "add-alpha", trainTable);
    const backoff = selectAlpha(dev[family], family, "class-backoff", trainTable);
    const models = {
      raw,
      "add-alpha": estimateAddAlpha(trainTable, family, add.alpha),
      "class-backoff": estimateClassBackoff(trainTable, family, backoff.alpha),
    } as const;
    const heldOutScores = {
      raw: scoreHeldOut(models.raw, heldOutTable, family),
      "add-alpha": scoreHeldOut(models["add-alpha"], heldOutTable, family),
      "class-backoff": scoreHeldOut(models["class-backoff"], heldOutTable, family),
    };
    const eventCounts = new Set(Object.values(heldOutScores).map(score => score.events));
    if (eventCounts.size !== 1 || ![...eventCounts][0]) {
      throw new Error(`${family}: methods must grade the same nonempty held-out population.`);
    }
    if (heldOutScores.raw.events !== heldOutTable.total) {
      throw new Error(`${family}: graded events ${heldOutScores.raw.events} ≠ held-out total ${heldOutTable.total}.`);
    }
    return [family, {
      selectedAlpha: { "add-alpha": add.alpha, "class-backoff": backoff.alpha },
      development: { "add-alpha": add.scores, "class-backoff": backoff.scores },
      heldOut: heldOutScores,
      trainEvents: trainTable.total,
      heldOutEvents: heldOutTable.total,
      cells: {
        train: Object.keys(trainTable.counts).length,
        heldOut: Object.keys(heldOutTable.counts).length,
      },
    }];
  }));
}

export function rareTailShare(table: Histogram, maxCount = 2): number {
  let rare = 0;
  for (const count of Object.values(table.counts)) if (count <= maxCount) rare += count;
  return table.total ? rare / table.total : 0;
}

export function emptyNeighborAccumulators(): NeighborTables {
  return {
    vowelNext: histogram(),
    previousVowel: histogram(),
    interlude: histogram(),
    phonemes: histogram(),
  };
}

export function accumulateNeighbor(target: NeighborTables, source: NeighborTables) {
  for (const family of ["vowelNext", "previousVowel", "interlude", "phonemes"] as const) {
    for (const [key, count] of Object.entries(source[family].counts)) addCount(target[family], key, count);
  }
}
