import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
const key = JSON.parse(readFileSync(process.argv[2], "utf8"));
const votes = process.argv
  .slice(3)
  .join(" ")
  .replace(/^W7\s*[·:]?\s*/, "")
  .trim()
  .toUpperCase()
  .split(/\s+/);
assert.equal(votes.length, key.length, "Paste the full vote line, including skipped rows.");
assert(votes.every((v) => /^[ABT-]{2}$/.test(v)));
for (const [j, criterion] of ["ease", "English likeness"].entries()) {
  const pairs = {};
  for (const [i, record] of key.entries()) {
    const [left, right] = record.sides.map((s) => s.policy);
    const [a, b] = [left, right].sort();
    const name = a + " vs " + b;
    pairs[name] ??= { [a]: 0, [b]: 0, tie: 0, skipped: 0 };
    pairs[name][{ A: left, B: right, T: "tie", "-": "skipped" }[votes[i][j]]]++;
  }
  console.log(criterion, pairs);
}
