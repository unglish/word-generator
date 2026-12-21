import { readFileSync } from "node:fs";
import { isLeftOutOfFit, pairKeys } from "/Users/ryanbetts/.t3/worktrees/word-generator/t3-c9d9cb62-515c9dc36c5649fc/evaluation/corpus/writer-fit.ts";
const roots = readFileSync(process.argv[2], "utf8").trimEnd().split("\n").map(l => JSON.parse(l)).filter((r: any) => !isLeftOutOfFit(r));
for (const r of roots) { const k = pairKeys(r); if (k.some(x => / ʊ[+-]\$$/.test(x))) console.log(r.spelling, "|", k.join(" · ")); }
for (const arm of ["main", "perkey", "pooled"]) {
  const t = JSON.parse(readFileSync(new URL(`./tables/${arm}/fitted-pair-bigram-v2.json`, import.meta.url), "utf8"));
  const i = t.pairs.indexOf("u ʊ+$");
  const pre: string[] = [];
  t.follows.forEach((f: number[], j: number) => { for (let k = 0; k < f.length; k += 2) if (f[k] === i) pre.push(`${t.pairs[j]}:${f[k + 1]}`); });
  console.log(arm, "u ʊ+$ id", i, "follows", i >= 0 ? JSON.stringify(t.follows[i]) : "-", "preceded by", pre.join(" "));
}
