// The scratch chain fitted on every aligned root must reproduce the shipped bigram and trigram on the 5,000 fixed roots.
import { pairsFromTrace, rootOf, scratchWriters, SEEDS, shipped, spellTraced, aligned } from "./common.ts";
const { writers } = scratchWriters(aligned);
const bad: Record<string, number> = { bigram: 0, trigram: 0 };
for (const seed of SEEDS(604000, 5000)) {
  const root = rootOf(seed);
  for (const w of ["bigram", "trigram"]) {
    const a = pairsFromTrace(spellTraced(shipped[w], root, seed).selections).map((p) => p.key).join("|");
    const b = pairsFromTrace(spellTraced(writers[w], root, seed).selections).map((p) => p.key).join("|");
    if (a !== b) { bad[w]++; if (bad[w] < 4) console.log(w, seed, a, "≠", b); }
  }
}
console.log("mismatches of 5000:", JSON.stringify(bad));
