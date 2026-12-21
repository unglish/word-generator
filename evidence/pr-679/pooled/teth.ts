import { readFileSync } from "node:fs";
const S = new URL("../", import.meta.url).pathname;
const load = (fs: string[]) => new Map(fs.flatMap((f) => readFileSync(S + f, "utf8").trimEnd().split("\n").map((l) => JSON.parse(l))).map((r: any) => [r.id, r.x]));
const M = load([0, 1, 2, 3].map((i) => `verify/parts/main-${i}.jsonl`)), P = load([0, 1, 2, 3, 4, 5, 6, 7].map((i) => `pooled/parts/branch-${i}.jsonl`));
const sole = (x: any, g: any) => (g[1].length === 1 ? x.snd[g[1][0]] : undefined);
const teth = (x: any) => x.grp.some((g: any, i: number) => g[0] === "te" && sole(x, g)?.[0] === "t" && x.grp[i + 1]?.[0] === "th" && sole(x, x.grp[i + 1])?.[0] === "θ");
const tth = (x: any) => x.snd.some((s: any, i: number) => s[0] === "t" && x.snd[i + 1]?.[0] === "θ");
let n = 0; const mainT = new Map<string, number>(), poolT = new Map<string, number>();
for (const [id, p] of P) { const m = M.get(id); if (!tth(p)) continue; n++;
  const lt = (x: any) => { const i = x.snd.findIndex((s: any, k: number) => s[0] === "t" && x.snd[k + 1]?.[0] === "θ"); return x.grp.filter((g: any) => g[1].includes(i) || g[1].includes(i + 1)).map((g: any) => g[0]).join("+"); };
  mainT.set(lt(m), (mainT.get(lt(m)) ?? 0) + 1); poolT.set(lt(p), (poolT.get(lt(p)) ?? 0) + 1);
  if (teth(p) && n < 400) console.log(id, m.w, "->", p.w, JSON.stringify(m.grp), "|", m.snd.map((s: any) => s[0]).join(" "));
}
console.log("words with t then θ:", n, "main letters", JSON.stringify([...mainT]), "pooled letters", JSON.stringify([...poolT]));
