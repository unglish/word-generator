// Derived letter levels against the v2 table's stored ones, key for key and count for count.
//   REPO=<checkout with the derivation> ORACLE=<fitted-pair-trigram-v2.json> bun counts.ts OUT.json
import { readFileSync, writeFileSync } from "node:fs";
const R = process.env.REPO!;
const { loadFittedPairBigramTable } = await import(`${R}/src/core/writers/fitted-pair-bigram-data.ts`);
const { loadFittedPairTrigramTable } = await import(`${R}/src/core/writers/fitted-pair-trigram-data.ts`);
const { deriveLetterLevels } = await import(`${R}/src/core/writers/fitted-pair-letter-levels.ts`);
const oracle = JSON.parse(readFileSync(process.env.ORACLE!, "utf8"));
const table = loadFittedPairBigramTable();
const trigrams = loadFittedPairTrigramTable(table);
const letters = (pair: number) => table.pairs[pair].split(" ")[0];
const t0 = performance.now();
const derived = deriveLetterLevels(table, trigrams, letters);
const ms = performance.now() - t0;
// The stored form: keys sorted, followers flat as [pair, count, ...] in pair order.
const flat = (level: Map<string, Map<number, number>>) => Object.fromEntries([...level.keys()].sort().map((key) =>
  [key, [...level.get(key)!].sort(([a], [b]) => a - b).flat()]));
const result: Record<string, unknown> = { deriveMs: Number(ms.toFixed(2)) };
// The two-pair level and source the oracle shares with the v1 table.
result.twoPairLevelSame = JSON.stringify([oracle.pairCount, oracle.histories, oracle.follows, oracle.source])
  === JSON.stringify([trigrams.pairCount, trigrams.histories, trigrams.follows, trigrams.source]);
for (const name of ["letterAndPair", "lastTwoLetters", "lastLetter"] as const) {
  const mine = flat(derived[name] as Map<string, Map<number, number>>);
  const theirs = oracle[name] as Record<string, number[]>;
  const keys = new Set([...Object.keys(mine), ...Object.keys(theirs)]);
  const differing = [...keys].filter((key) => JSON.stringify(mine[key]) !== JSON.stringify(theirs[key]));
  const total = (level: Record<string, number[]>) => Object.values(level).flat().filter((_, k) => k % 2).reduce((a, b) => a + b, 0);
  result[name] = {
    derivedKeys: Object.keys(mine).length, storedKeys: Object.keys(theirs).length,
    derivedCounts: total(mine), storedCounts: total(theirs),
    keysThatDiffer: differing.length, sameKeyOrder: JSON.stringify(Object.keys(mine)) === JSON.stringify(Object.keys(theirs)),
    identical: JSON.stringify(mine) === JSON.stringify(theirs),
  };
}
writeFileSync(process.argv[2], JSON.stringify(result, null, 1) + "\n");
console.log(JSON.stringify(result, null, 1));
