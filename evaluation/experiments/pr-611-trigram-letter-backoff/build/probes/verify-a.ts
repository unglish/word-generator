// Production fitted-pair-trigram against scratch idea A (letterBackoffProb), pair for pair, on the 5,000 fixed roots.
// Also checks traced weights agree to the last bit. Run from the repo root: REPO=$PWD ALIGNED=… ODD=<odd probes dir> bun verify-a.ts
const { pairsFromTrace, rootOf, scratchWriters, SEEDS, shipped, spellTraced, aligned } = await import(`${process.env.ODD}/common.ts`);
const { letterBackoffProb } = await import(`${process.env.ODD}/variants.ts`);
const { writers } = scratchWriters(aligned, { A: letterBackoffProb });
let pairs = 0, weights = 0, rolls = 0;
for (const seed of SEEDS(604000, 5000)) {
  const root = rootOf(seed);
  const a = spellTraced(shipped.trigram, root, seed).selections, b = spellTraced(writers.A, root, seed).selections;
  const ka = pairsFromTrace(a).map((p: any) => p.key).join("|"), kb = pairsFromTrace(b).map((p: any) => p.key).join("|");
  if (ka !== kb) { pairs++; if (pairs < 4) console.log(seed, ka, "≠", kb); }
  if (JSON.stringify(a.map((s: any) => s.weights)) !== JSON.stringify(b.map((s: any) => s.weights))) weights++;
  if (JSON.stringify(a.map((s: any) => s.roll)) !== JSON.stringify(b.map((s: any) => s.roll))) rolls++;
}
console.log(JSON.stringify({ roots: 5000, pairMismatches: pairs, weightMismatches: weights, rollMismatches: rolls }));
