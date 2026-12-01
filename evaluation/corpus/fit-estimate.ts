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
}

export interface HeldOutScore {
  method: EstimationMethod;
  alpha: number | null;
  events: number;
  meanNats: number;
  unseenEvents: number;
  unseenMeanNats: number | null;
  singletonTrainContexts: number;
  supportConcentration: number;
}

function parseVowelNext(key: string): { context: string; outcome: string; vowel: string } | null {
  // Keys are `${position}:${stress}|${vowel} ${next}`
  const parts = /^((?:final|medial):\d+)\|(\S+) (.+)$/.exec(key);
  if (!parts) return null;
  return { context: `${parts[1]}|${parts[2]}`, outcome: parts[3], vowel: parts[2] };
}

function parsePreviousVowel(key: string): { context: string; outcome: string; vowel: string } | null {
  const parts = /^((?:initial|medial):\d+)\|(\S+) (.+)$/.exec(key);
  if (!parts) return null;
  // context = position:stress|previous, outcome = vowel
  return { context: `${parts[1]}|${parts[2]}`, outcome: parts[3], vowel: parts[3] };
}

type Family = "vowelNext" | "previousVowel";

function parseCell(family: Family, key: string) {
  return family === "vowelNext" ? parseVowelNext(key) : parsePreviousVowel(key);
}

function classContext(family: Family, context: string): string {
  // context = `${position:stress}|${conditioningSound}`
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
    // Extra levels travel with the table via closure in scoreEstimated.
    ...({ _class: byClass, _position: byPosition } as object),
  } as EstimatedTable & { _class: Record<string, ConditionalRow>; _position: Record<string, ConditionalRow> };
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

function scoreBackoff(
  model: EstimatedTable & { _class?: Record<string, ConditionalRow>; _position?: Record<string, ConditionalRow> },
  family: Family,
  context: string,
  outcome: string,
): number {
  const alpha = model.alpha ?? 1;
  const vocab = Math.max(model.vocabulary.length, 1);
  const full = model.contexts[context];
  const classRow = model._class?.[classContext(family, context)];
  const position = context.split("|")[0] ?? context;
  const positionRow = model._position?.[position];
  // Coarse → fine: position marginal, natural-class context, then full identity.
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
  return scoreBackoff(model as EstimatedTable & { _class?: Record<string, ConditionalRow> }, family, context, outcome);
}

export function scoreHeldOut(model: EstimatedTable, heldOut: Histogram, family: Family): HeldOutScore {
  let totalNats = 0;
  let events = 0;
  let unseenEvents = 0;
  let unseenNats = 0;
  let singletonTrainContexts = 0;
  for (const row of Object.values(model.contexts)) if (row.total === 1) singletonTrainContexts++;
  for (const [key, count] of Object.entries(heldOut.counts)) {
    const parsed = parseCell(family, key);
    if (!parsed) continue;
    const logProbability = scoreOutcome(model, family, parsed.context, parsed.outcome);
    const nats = -logProbability;
    if (!Number.isFinite(nats)) {
      // Raw method: skip zero cells; they are reported as unseen mass separately.
      unseenEvents += count;
      continue;
    }
    totalNats += nats * count;
    events += count;
    if (!(model.contexts[parsed.context]?.counts[parsed.outcome])) {
      unseenEvents += count;
      unseenNats += nats * count;
    }
  }
  const observedMass = Object.values(model.contexts).reduce((sum, row) => {
    const top = Object.values(row.counts).sort((a, b) => b - a).slice(0, 10)
      .reduce((inner, count) => inner + count, 0);
    return sum + (row.total ? top / row.total : 0);
  }, 0);
  const contextCount = Math.max(Object.keys(model.contexts).length, 1);
  return {
    method: model.method,
    alpha: model.alpha,
    events,
    meanNats: events ? totalNats / events : Number.POSITIVE_INFINITY,
    unseenEvents,
    unseenMeanNats: unseenEvents && Number.isFinite(unseenNats) ? unseenNats / unseenEvents : null,
    singletonTrainContexts,
    supportConcentration: observedMass / contextCount,
  };
}

export function selectAlpha(dev: Histogram, family: Family, method: "add-alpha" | "class-backoff",
  train: Histogram): { alpha: number; scores: HeldOutScore[] } {
  const scores: HeldOutScore[] = [];
  let best: { alpha: number; score: HeldOutScore } | null = null;
  for (const alpha of ALPHA_GRID) {
    const model = method === "add-alpha" ? estimateAddAlpha(train, family, alpha) : estimateClassBackoff(train, family, alpha);
    const score = scoreHeldOut(model, dev, family);
    scores.push(score);
    if (!best || score.meanNats < best.score.meanNats ||
      (score.meanNats === best.score.meanNats && alpha < best.alpha)) {
      best = { alpha, score };
    }
  }
  if (!best) throw new Error("Alpha grid is empty.");
  return { alpha: best.alpha, scores };
}

export function compareEstimationMethods(train: NeighborTables, dev: NeighborTables, heldOut: NeighborTables) {
  const families: Family[] = ["vowelNext", "previousVowel"];
  return Object.fromEntries(families.map(family => {
    const trainTable = train[family];
    const raw = estimateRaw(trainTable, family);
    const add = selectAlpha(dev[family], family, "add-alpha", trainTable);
    const backoff = selectAlpha(dev[family], family, "class-backoff", trainTable);
    const models = {
      raw,
      "add-alpha": estimateAddAlpha(trainTable, family, add.alpha),
      "class-backoff": estimateClassBackoff(trainTable, family, backoff.alpha),
    } as const;
    return [family, {
      selectedAlpha: { "add-alpha": add.alpha, "class-backoff": backoff.alpha },
      development: { "add-alpha": add.scores, "class-backoff": backoff.scores },
      heldOut: {
        raw: scoreHeldOut(models.raw, heldOut[family], family),
        "add-alpha": scoreHeldOut(models["add-alpha"], heldOut[family], family),
        "class-backoff": scoreHeldOut(models["class-backoff"], heldOut[family], family),
      },
      trainEvents: trainTable.total,
      heldOutEvents: heldOut[family].total,
      cells: {
        train: Object.keys(trainTable.counts).length,
        heldOut: Object.keys(heldOut[family].counts).length,
      },
    }];
  }));
}

/** Diversity check: effective support size under add-alpha (exp of entropy). */
export function effectiveSupport(model: EstimatedTable, context: string): number {
  const row = model.contexts[context];
  if (!row?.total) return 0;
  const alpha = model.alpha ?? 0;
  const vocab = Math.max(model.vocabulary.length, 1);
  let entropy = 0;
  for (const outcome of model.vocabulary) {
    const probability = (row.counts[outcome] ?? 0) + alpha;
    const denom = row.total + alpha * vocab;
    const p = probability / denom;
    if (p > 0) entropy -= p * Math.log(p);
  }
  // Remaining mass on unseen-outside-vocab is zero when vocabulary is the train support.
  return Math.exp(entropy);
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
