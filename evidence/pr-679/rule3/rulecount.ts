// Count the pairs rule3 removes when fitted on all roots, under the tables' own pair key.
import { fitArm, loadAligned, writerConfig, oneSoundHolders } from "./lib.ts";
import { pairKeys, isLeftOutOfFit } from "/Users/ryanbetts/.t3/worktrees/word-generator/t3-c9d9cb62-515c9dc36c5649fc/evaluation/corpus/writer-fit.ts";
const roots = loadAligned();
const base = fitArm(roots, "base"), rule = fitArm(roots, "rule3");
const oneSound = [...rule.holders.keys()];
const by1 = [...rule.dropped].filter((k) => rule.holders.get(k) === 1).length;
const fitted = roots.filter((r) => !isLeftOutOfFit(r));
const hit = fitted.filter((r) => pairKeys(r).some((k) => rule.dropped.has(k)));
console.log(`one-sound pair keys (letters + sound, root-final sound end-keyed with stress): ${oneSound.length}`);
console.log(`dropped (<3 roots): ${rule.dropped.size}; held by 1 root: ${by1}; by 2: ${rule.dropped.size - by1}; roots holding a dropped pair: ${hit.length} of ${fitted.length}`);
// plain definition for comparison (sound -> letters, no position)
const plain = new Map<string, Set<string>>();
for (const r of fitted) for (const p of r.pairs) if (p.sounds.length === 1) { const k = `${p.letters} ${p.sounds[0].sound}`; if (!plain.has(k)) plain.set(k, new Set()); plain.get(k)!.add(r.spelling); }
const plainDrop = [...plain].filter(([, s]) => s.size < 3);
console.log(`plain (sound+letters, no end key): ${plain.size} pairs, ${plainDrop.length} <3, ${plainDrop.filter(([, s]) => s.size === 1).length} by 1, roots ${new Set(plainDrop.flatMap(([, s]) => [...s])).size}`);
// end-keyed drops whose plain pair is common
const endOnly = [...rule.dropped].filter((k) => k.endsWith("$") && (plain.get(k.replace(/[+-]\$$/, ""))?.size ?? 0) >= 3);
console.log(`dropped end-keyed pairs whose plain pair has >=3 roots: ${endOnly.length}, e.g. ${endOnly.slice(0, 15).join(" | ")}`);
console.log(`bigram pairs base ${base.bigram.pairs.length - 1} rule3 ${rule.bigram.pairs.length - 1}; trigram histories ${base.trigram.histories.length / 2} -> ${rule.trigram.histories.length / 2}`);
const holdersOf = (k: string) => fitted.filter((r) => pairKeys(r).includes(k)).map((r) => r.spelling);
for (const k of ["r w", "pb b", "of v+$", "of v-$", "ge g+$", "ge g-$", "ce ʃ+$", "ce ʃ-$", "chi ʃ", "tsh ʃ", "se ʃ", "c k", "z z", "cz z"]) {
  console.log(`  ${k}: holders ${rule.holders.get(k) ?? 0} dropped ${rule.dropped.has(k)} ${holdersOf(k).slice(0, 6).join(",")}`);
}
const cfgB = writerConfig(base), cfgR = writerConfig(rule);
console.log("fallback base", JSON.stringify(cfgB.fallback), "rule3", JSON.stringify(cfgR.fallback));
console.log("misread count", cfgB.misread.length, cfgR.misread.length);
// list dropped sorted by holders
const list = [...rule.dropped].sort().map((k) => `${k} (${rule.holders.get(k)}: ${holdersOf(k).slice(0, 3).join(",")})`);
console.log("\nALL DROPPED:\n" + list.join("\n"));
