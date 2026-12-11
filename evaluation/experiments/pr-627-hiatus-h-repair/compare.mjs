// Pair legacy-before.jsonl and legacy-after.jsonl by seed. Usage: node compare.mjs <before> <after>
import { readFileSync } from "node:fs";
const [beforePath, afterPath] = process.argv.slice(2);
const read = p => readFileSync(p, "utf8").trim().split("\n").map(l => JSON.parse(l));
const before = read(beforePath), after = read(afterPath);
const sum = (rows, k) => rows.reduce((n, r) => n + r[k], 0);
const words = rows => rows.filter(r => r.hiatus > 0).length;
const changed = [];
before.forEach((b, i) => {
  const a = after[i];
  if (a.seed !== b.seed) throw new Error("seed mismatch");
  if (a.w !== b.w || a.ipa !== b.ipa) changed.push({ seed: b.seed, before: `${b.w} /${b.ipa}/`, after: `${a.w} /${a.ipa}/`, removedBefore: b.removed, keptAfter: a.kept });
});
const stat = rows => ({
  fallbacks: sum(rows, "fb"), removedBridges: sum(rows, "removed"), keptEvents: sum(rows, "kept"),
  hRepairs: sum(rows, "hr"), hiatusBoundaries: sum(rows, "hiatus"), wordsWithRootHiatus: words(rows),
});
const pairedRemoved = before.filter(b => b.removed > 0);
console.log(JSON.stringify({
  seeds: before.length,
  before: stat(before),
  after: stat(after),
  changedWords: changed.length,
  seedsWithRemovedBridgeBefore: pairedRemoved.length,
  ofThoseKeptAfter: pairedRemoved.filter(b => after[before.indexOf(b)].kept > 0).length,
  changedWithoutRemovedBridge: changed.filter(c => c.removedBefore === 0).length,
}, null, 1));
for (const c of changed.slice(0, 12)) console.log(`${c.seed}\t${c.before}\t→ ${c.after}\tremovedBefore=${c.removedBefore} keptAfter=${c.keptAfter}`);
