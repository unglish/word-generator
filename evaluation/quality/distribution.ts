export interface DistributionScore {
  /** Jensen–Shannon divergence: 0 for the same shares, 1 for no category in common. */
  jensenShannonBits: number | null;
  /** The share of the reference in categories that were never generated, and the other way round. */
  missingReferenceMass: number | null;
  unseenGeneratedMass: number | null;
}
type Counts = Readonly<Record<string, number>>;

/** `capture.ts` digests this folder as the evaluator, so the score is worked out here and not in `src`. */
export function distributionDistance(generated: Counts, reference: Counts): DistributionScore {
  const [ours, theirs] = [generated, reference].map(counts => new Map(Object.entries(counts)));
  const [ourTotal, theirTotal] = [ours, theirs].map(counts => [...counts.values()].reduce((sum, count) => sum + count, 0));
  if (!ourTotal || !theirTotal) return { jensenShannonBits: null, missingReferenceMass: null, unseenGeneratedMass: null };
  const bits = (share: number, other: number) => share ? share * Math.log2(2 * share / (share + other)) / 2 : 0;
  const score = { jensenShannonBits: 0, missingReferenceMass: 0, unseenGeneratedMass: 0 };
  for (const category of new Set([...ours.keys(), ...theirs.keys()])) {
    const a = (ours.get(category) ?? 0) / ourTotal, b = (theirs.get(category) ?? 0) / theirTotal;
    score.jensenShannonBits += bits(a, b) + bits(b, a);
    if (!a) score.missingReferenceMass += b;
    if (!b) score.unseenGeneratedMass += a;
  }
  // Rounding can put almost equal shares just below zero.
  return { ...score, jensenShannonBits: Math.max(0, score.jensenShannonBits) };
}
