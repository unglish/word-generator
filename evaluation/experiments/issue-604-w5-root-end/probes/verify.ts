// The scratch chain fitted on every aligned root, with the shipped probability, equals the shipped trigram on
// every fixed root, letter for letter.   REPO=… ALIGNED=… bun verify.ts fixed.jsonl
import { fallback, fullCounts, readFixed, soundsOfSyllables, spellStream } from "./common.ts";
import { sampler, shippedProb, spelled } from "./model.ts";
const roots = readFixed(process.argv[2]);
const c = fullCounts();
const sample = sampler(c, shippedProb(c), fallback);
let same = 0; const diff: string[] = [];
const t0 = performance.now();
for (const r of roots) {
  const out = spelled(sample(soundsOfSyllables(r.syl).map((x) => x.s), spellStream(r)));
  if (out === r.shipped) same++; else if (diff.length < 10) diff.push(`${r.seed} ${r.shipped} ${out}`);
}
console.log(`scratch = shipped on ${same} of ${roots.length} fixed roots (${((performance.now() - t0) / 1000).toFixed(1)} s)`);
if (diff.length) console.log(diff.join("\n"));
