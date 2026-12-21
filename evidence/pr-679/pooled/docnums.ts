// Numbers for docs/fitted-writer.md: dropped one-sound keys by plain support, and spot checks.
import { readFileSync } from "node:fs";
import { isLeftOutOfFit, pairKeys } from "/Users/ryanbetts/.t3/worktrees/word-generator/t3-c9d9cb62-515c9dc36c5649fc/evaluation/corpus/writer-fit.ts";
const roots = readFileSync(process.argv[2], "utf8").trimEnd().split("\n").map((l) => JSON.parse(l)).filter((r: any) => !isLeftOutOfFit(r));
const table = new Set(JSON.parse(readFileSync(process.argv[3], "utf8")).pairs as string[]);
const plain = new Map<string, Set<number>>(), keyPlain = new Map<string, string>();
roots.forEach((r: any, i: number) => pairKeys(r).forEach((k, j) => { const p = r.pairs[j]; if (p.sounds.length !== 1) return;
  const pk = `${p.letters} ${p.sounds[0].sound}`; keyPlain.set(k, pk); (plain.get(pk) ?? plain.set(pk, new Set()).get(pk)!).add(i); }));
const dropped = [...keyPlain.keys()].filter((k) => !table.has(k));
const by = new Map<number, number>(); for (const k of dropped) { const n = plain.get(keyPlain.get(k)!)!.size; by.set(n, (by.get(n) ?? 0) + 1); }
console.log("one-sound keys", keyPlain.size, "dropped", dropped.length, "by plain roots", JSON.stringify([...by].sort()), "plain spellings dropped", new Set(dropped.map((k) => keyPlain.get(k))).size, "of", plain.size);
for (const k of ["cz z", "ge g+$", "aye aɪ+$", "u ʊ+$", "ugh f+$", "dd d+$", "ce ʃ-$", "h θ+$", "h θ"]) console.log(k, table.has(k) ? "kept" : "dropped", keyPlain.has(k) ? plain.get(keyPlain.get(k)!)!.size : "-");
