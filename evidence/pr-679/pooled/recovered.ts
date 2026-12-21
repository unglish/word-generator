// Examples of the one-sound pairs per-key never used and pooled uses again, and pooled vs per-key changes.
import { readFileSync } from "node:fs";
import { respell } from "../verify/lib-main.ts";
const S = new URL("../", import.meta.url).pathname;
const load = (fs: string[]) => fs.flatMap((f) => readFileSync(S + f, "utf8").trimEnd().split("\n").map((l) => JSON.parse(l))).sort((a: any, b: any) => a.id - b.id);
const K = load([0, 1, 2, 3].map((i) => `verify/parts/branch-${i}.jsonl`)), P = load([0, 1, 2, 3, 4, 5, 6, 7].map((i) => `pooled/parts/branch-${i}.jsonl`));
const sole = (x: any, g: any) => (g[1].length === 1 ? x.snd[g[1][0]] : undefined);
const pairs = ["ugh f", "ot əʊ", "gne n", "wo u", "ae eɪ", "is i:", "awe ɑ", "ough u", "ough aʊ", "ay i:", "ieu u", "irr ɚ", "ge ʒ", "dd d", "ce ʃ"];
for (const key of pairs) {
  const [l, s] = key.split(" ");
  const hits = P.filter((r: any) => r.x.grp.some((g: any) => g[0] === l && sole(r.x, g)?.[0] === s && (key !== "dd d" && key !== "ce ʃ" || g[1].includes(r.x.snd.length - 1))));
  console.log(`${key}${key === "dd d" || key === "ce ʃ" ? " (root end)" : ""}: ${hits.length}; ${hits.slice(0, 5).map((r: any) => `${r.id} ${K[r.id].x.w}->${r.x.w} "${respell(r.x.pr)}"`).join(", ")}`);
}
let st = 4860; const rnd = () => ((st = (st * 1103515245 + 12345) >>> 0) / 2 ** 32);
const ch = P.filter((r: any, i: number) => r.x.w !== K[i].x.w);
console.log("pooled vs per-key changed", ch.length);
for (const r of ch.map((r: any) => [rnd(), r]).sort((a: any, b: any) => a[0] - b[0]).slice(0, 25).map(([, r]: any) => r)) console.log(`${r.id} "${respell(r.x.pr)}" per-key ${K[r.id].x.w} -> pooled ${r.x.w}`);
