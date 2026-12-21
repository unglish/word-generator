// Aggregate heldout-fold-*.json: rates per arm, mean ± SD over folds, paired diffs vs base. Threshold: rule3/THRESHOLD.txt.
import { readFileSync } from "node:fs";
const folds = Array.from({ length: 10 }, (_, f) => JSON.parse(readFileSync(new URL(`./heldout-fold-${f}.json`, import.meta.url), "utf8")));
const ROWS = ["1", "2", "3", "4+", "all"], ARMS = ["base", "perKey", "pooled"];
const mean = (x: number[]) => x.reduce((a, b) => a + b, 0) / x.length;
const sd = (x: number[]) => { const m = mean(x); return Math.sqrt(x.reduce((a, b) => a + (b - m) ** 2, 0) / (x.length - 1)); };
const f = (x: number, d = 2) => x.toFixed(d);
console.log(`pairs per fold: ${ARMS.map((a) => `${a} ${folds.map((x) => x.pairs[a]).join(",")}`).join(" | ")}`);
console.log(`writer errors: ${ARMS.map((a) => `${a} ${folds.reduce((s, x) => s + x.errors[a], 0)}`).join(", ")}`);
for (const m of ["exact", "writerRare", "realWord", "duplicate"]) {
  console.log(`\n## ${m} (% of spellings, mean ± SD over 10 folds; diff = arm - base, paired by fold, ± SD (SE))`);
  console.log(`| syllables | roots | base | per-key | pooled | per-key - base | pooled - base | pooled - per-key |\n|---|---:|---|---|---|---|---|---|`);
  for (const r of ROWS) {
    const v = (a: string) => folds.map((x) => x.rates[a][r][m]);
    const dd = (a: string, b: string) => { const d = v(a).map((x, i) => x - v(b)[i]); return `${f(mean(d), 3)} ± ${f(sd(d), 3)} (${f(sd(d) / Math.sqrt(10), 3)})`; };
    const n = folds.reduce((s, x) => s + x.targets[r], 0);
    console.log(`| ${r} | ${n} | ${ARMS.map((a) => `${f(mean(v(a)))} ± ${f(sd(v(a)))}`).join(" | ")} | ${dd("perKey", "base")} | ${dd("pooled", "base")} | ${dd("pooled", "perKey")} |`);
  }
}
