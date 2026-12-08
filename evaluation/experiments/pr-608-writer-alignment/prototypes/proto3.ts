// Two-stage conditional EM with kinds one (a<=L letters,1 sound), multi (1 letter, 2..S sounds), swap (2 letters crossed over 2 sounds).
// bun proto3.ts roots.tsv L S iters1 iters2 [noswap]
import { readFileSync } from "node:fs";
const [file, Ls, Ss, i1s, i2s, flag] = process.argv.slice(2);
const L = +Ls, S = +Ss, I1 = +i1s, I2 = +i2s, SWAP = flag !== "noswap";
const rows = readFileSync(file, "utf8").trimEnd().split("\n").map(line => {
  const [spelling, , syl] = line.split("\t");
  const sounds: string[] = []; const swapOk: boolean[] = [];
  for (const sy of syl.split(" / ")) { const [st, on, nu, co] = sy.split("|"); const part = (p: string) => p ? p.split(" ").map(x => x.split("=")[0]) : [];
    for (const x of part(on)) { sounds.push(x); swapOk.push(false); }
    const N = part(nu), C = part(co);
    N.forEach((x, k) => { sounds.push(x); swapOk.push(process.env.RESTRICT !== "1" || (st === "0" && k === N.length - 1 && C.length > 0)); });
    for (const x of C) { sounds.push(x); swapOk.push(false); } }
  return { spelling, sounds, swapOk };
});
const ids = new Map<string, number>(); const names: string[] = []; const keyOf: string[] = []; const letOf: string[] = [];
const MA = Number(process.env.MA ?? "1"); const SYM = process.env.SYM === "1"; const ONESTAGE = process.env.ONESTAGE === "1";
const id = (g: string, s: string) => { const k = g + "\t" + s; let v = ids.get(k); if (v === undefined) { v = names.length; ids.set(k, v); names.push(k); keyOf.push(s); letOf.push(g); } return v; };
type Edge = { a: number; b: number; kind: 0 | 1 | 2; x: number; y: number };
const lats = rows.map(({ spelling, sounds, swapOk }) => {
  const n = spelling.length, m = sounds.length; const edges: Edge[][] = [];
  for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const e: Edge[] = [];
    for (let a = 1; a <= Math.min(L, i); a++) e.push({ a, b: 1, kind: 0, x: id(spelling.slice(i - a, i), sounds[j - 1] ?? "∅"), y: -1 });
    for (let a = 1; a <= Math.min(MA, i); a++) for (let b = 2; b <= Math.min(S, j); b++) e.push({ a, b, kind: 1, x: id(spelling.slice(i - a, i), sounds.slice(j - b, j).join(" ")), y: -1 });
    if (SWAP && i >= 2 && j >= 2 && swapOk[j - 2]) e.push({ a: 2, b: 2, kind: 2, x: id(spelling[i - 1], sounds[j - 2]), y: id(spelling[i - 2], sounds[j - 1]) });
    edges.push(j === 0 ? [] : e); }
  return { n, m, edges };
});
let p = new Float64Array(names.length).fill(1); let q = [1, 0, SWAP ? 1 : 0];
const w = (e: Edge) => q[e.kind] * p[e.x] * (e.kind === 2 ? p[e.y] : 1);
function em(iters: number, tag: string) {
  for (let it = 0; it < iters; it++) {
    const c = new Float64Array(names.length); const ck = [0, 0, 0]; let ll = 0, dead = 0;
    for (const { n, m, edges } of lats) {
      const W = m + 1; const f = new Float64Array((n + 1) * W), bk = new Float64Array((n + 1) * W); f[0] = 1;
      for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) for (const e of edges[i * W + j]) f[i * W + j] += f[(i - e.a) * W + j - e.b] * w(e);
      const Z = f[n * W + m]; if (!(Z > 0)) { dead++; continue; } ll += Math.log(Z); bk[n * W + m] = 1;
      for (let i = n; i >= 0; i--) for (let j = m; j >= 0; j--) for (const e of edges[i * W + j]) bk[(i - e.a) * W + j - e.b] += bk[i * W + j] * w(e);
      for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) for (const e of edges[i * W + j]) { const g = f[(i - e.a) * W + j - e.b] * w(e) * bk[i * W + j] / Z; if (!g) continue; c[e.x] += g; if (e.kind === 2) { c[e.y] += g; ck[0] += 2 * g; } else ck[e.kind] += g; }
    }
    const tot = new Map<string, number>(); c.forEach((v, k) => tot.set(keyOf[k], (tot.get(keyOf[k]) ?? 0) + v));
    const totL = new Map<string, number>(); c.forEach((v, k) => totL.set(letOf[k], (totL.get(letOf[k]) ?? 0) + v));
    p = c.map((v, k) => v ? (SYM ? Math.sqrt((v / tot.get(keyOf[k])!) * (v / totL.get(letOf[k])!)) : v / tot.get(keyOf[k])!) : 0) as Float64Array; const T = ck[0] + ck[1]; q = [ck[0] / T, ck[1] / T, SWAP ? (ck[0] / T) ** 2 : 0];
    if (it === iters - 1 || it % 5 === 0) console.error(tag, it + 1, "ll", ll.toFixed(1), "dead", dead, "q", q.map(v => v.toFixed(5)).join(" "));
  }
}
if (ONESTAGE) q = [1, 1, SWAP ? 1 : 0]; else em(I1, "s1");
const eps = 1 / rows.reduce((s, r) => s + r.sounds.length, 0);
if (!ONESTAGE) { p = p.map(v => v || eps) as Float64Array; q = [q[0], eps, q[2]]; }
em(I2, "s2");
const out: string[] = []; const pc = new Map<string, number>(); let fail = 0;
for (const [r, { n, m, edges }] of lats.entries()) {
  const W = m + 1; const v = new Float64Array((n + 1) * W).fill(-Infinity); const back: (Edge | null)[] = Array((n + 1) * W).fill(null); v[0] = 0;
  for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) for (const e of edges[i * W + j]) { const s = v[(i - e.a) * W + j - e.b] + Math.log(w(e)); if (s > v[i * W + j]) { v[i * W + j] = s; back[i * W + j] = e; } }
  if (v[n * W + m] === -Infinity) { out.push(rows[r].spelling + "\tFAIL"); fail++; continue; }
  const pairs: string[] = []; let i = n, j = m;
  while (i > 0) { const e = back[i * W + j]!; const k = rows[r].spelling.slice(i - e.a, i) + "=" + rows[r].sounds.slice(j - e.b, j).join(" ") + (e.kind === 2 ? "~" : ""); pairs.unshift(k); pc.set(k, (pc.get(k) ?? 0) + 1); i -= e.a; j -= e.b; }
  out.push(rows[r].spelling + "\t" + pairs.join(" · "));
}
console.log(out.join("\n"));
const sorted = [...pc].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1));
console.error("fail", fail, "types", sorted.length, "multi roots", out.filter(l => (l.split("\t")[1] ?? "").split(" · ").some(x => x.split("=")[1]?.includes(" "))).length);
console.error("multi:", sorted.filter(([k]) => k.split("=")[1].includes(" ")).slice(0, 50).map(([k, c]) => `${k}:${c}`).join("  "));
console.error("rare>=2:", sorted.filter(([, c]) => c >= 2).slice(-40).map(([k, c]) => `${k}:${c}`).join("  "));
console.error("letters>=4:", sorted.filter(([k]) => k.split("=")[0].length >= 4).slice(0, 30).map(([k, c]) => `${k}:${c}`).join("  "));
