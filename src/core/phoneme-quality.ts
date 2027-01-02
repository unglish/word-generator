/** Compares how often things occur in generated words and in a dictionary. */
type Counts = Readonly<Record<string, number>>;

export const sumOf = (values: readonly number[]): number => values.reduce((sum, value) => sum + value, 0);

export function toPercentMap(counts: Counts): Record<string, number> {
  const total = sumOf(Object.values(counts));
  if (!(Number.isFinite(total) && Object.values(counts).every((count) => count >= 0))) throw new Error("Counts must be finite and not negative.");
  return Object.fromEntries(Object.entries(counts).map(([key, count]) => [key, total ? count / total * 100 : 0]));
}

export function pearson(xs: readonly number[], ys: readonly number[]): number {
  const [meanX, meanY] = [sumOf(xs) / xs.length, sumOf(ys) / ys.length];
  const covariance = sumOf(xs.map((x, i) => (x - meanX) * (ys[i] - meanY)));
  const spread = Math.sqrt(sumOf(xs.map((x) => (x - meanX) ** 2)) * sumOf(ys.map((y) => (y - meanY) ** 2)));
  return spread ? covariance / spread : 0;
}

export interface ComparedUnit {
  readonly unit: string;
  readonly generatedPct: number;
  readonly baselinePct: number;
}

/** Every key of either side, with its share of each. */
export function compareUnits(generated: Counts, baseline: Counts): readonly ComparedUnit[] {
  const [ours, theirs] = [toPercentMap(generated), toPercentMap(baseline)];
  return [...new Set([...Object.keys(ours), ...Object.keys(theirs)])].map((unit) => ({ unit, generatedPct: ours[unit] ?? 0, baselinePct: theirs[unit] ?? 0 }));
}

/** The share, in percentage points, that would have to move to turn one side into the other. */
export const totalVariationPct = (units: readonly ComparedUnit[]): number =>
  sumOf(units.map(({ generatedPct, baselinePct }) => Math.abs(generatedPct - baselinePct))) / 2;

export interface DistributionQuality {
  readonly totalVariationPct: number;
  readonly pearsonR: number;
  /** 0 for the same shares, 1 for no key in common. */
  readonly jensenShannonBits: number;
  /** How much of the dictionary has no generated counterpart, and the other way round. */
  readonly missingPct: number;
  readonly extraPct: number;
  readonly missing: readonly string[];
}

export function measureUnits(units: readonly ComparedUnit[]): DistributionQuality {
  const bits = (share: number, other: number) => share ? share / 200 * Math.log2(2 * share / (share + other)) : 0;
  const missing = units.filter(({ generatedPct, baselinePct }) => !generatedPct && baselinePct);
  return {
    totalVariationPct: totalVariationPct(units),
    pearsonR: pearson(units.map(({ generatedPct }) => generatedPct), units.map(({ baselinePct }) => baselinePct)),
    jensenShannonBits: sumOf(units.map(({ generatedPct: a, baselinePct: b }) => bits(a, b) + bits(b, a))),
    missingPct: sumOf(missing.map(({ baselinePct }) => baselinePct)),
    extraPct: sumOf(units.map(({ generatedPct, baselinePct }) => baselinePct ? 0 : generatedPct)),
    missing: missing.map(({ unit }) => unit),
  };
}

/** The mean of numeric keys, weighted by their counts. */
export const meanKey = (counts: Counts): number =>
  sumOf(Object.entries(toPercentMap(counts)).map(([key, share]) => Number(key) * share / 100));

/** A generated sound as the dictionary counts it. */
export const plainSound = (sound: string, aliases: Readonly<Record<string, string>> = {}): string => {
  const plain = sound.replace(/ʰ/g, "");
  return aliases[plain] ?? plain;
};
