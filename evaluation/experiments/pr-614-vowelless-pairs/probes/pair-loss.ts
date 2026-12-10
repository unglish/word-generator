// Pairs whose count in the pair bigram table fell, before → after: every pair that left, and the largest shares lost.
//   bun pair-loss.ts BEFORE_DATA_DIR AFTER_DATA_DIR
import { readFileSync } from "node:fs";
const counts = (dir: string) => {
  const t = JSON.parse(readFileSync(`${dir}/fitted-pair-bigram-v2.json`, "utf8"));
  const m = new Map<string, number>();
  t.follows.forEach((f: number[]) => { for (let k = 0; k < f.length; k += 2) { const key = t.pairs[f[k]]; if (key) m.set(key, (m.get(key) ?? 0) + f[k + 1]); } });
  return m;
};
const [b, a] = [counts(process.argv[2]), counts(process.argv[3])];
const gone = [...b].filter(([k]) => !a.has(k)).sort((x, y) => y[1] - x[1]);
console.log(`## Pairs that left the tables (${gone.length})\n`);
console.log(gone.map(([k, n]) => `- \`${k}\` ${n}`).join("\n"));
const fell = [...b].filter(([k, n]) => a.has(k) && a.get(k)! < n).map(([k, n]) => [k, n, a.get(k)!] as const)
  .sort((x, y) => (y[1] - y[2]) / y[1] - (x[1] - x[2]) / x[1] || y[1] - x[1]);
console.log(`\n## Pairs that stayed with a lower count (${fell.length}), largest share lost first\n`);
console.log(fell.slice(0, 40).map(([k, n, m]) => `- \`${k}\` ${n} → ${m}`).join("\n"));
