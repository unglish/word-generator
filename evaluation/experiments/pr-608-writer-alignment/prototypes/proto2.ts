// Two-stage conditional EM. bun proto2.ts roots.tsv L S iters1 iters2 shape2
import { readFileSync } from "node:fs";
const [file, Ls, Ss, i1s, i2s, shape2 = "le"] = process.argv.slice(2);
const L = +Ls, S = +Ss, I1 = +i1s, I2 = +i2s;
const rows = readFileSync(file, "utf8").trimEnd().split("\n").map(line => {
  const [spelling, , syl] = line.split("\t");
  return { spelling, sounds: syl.split(" / ").flatMap(s => s.split("|").slice(1).flatMap(p => p ? p.split(" ").map(x => x.split("=")[0]) : [])) };
});
const ids = new Map<string, number>(); const names: string[] = []; const sizes: number[] = []; const soundOf: string[] = [];
const id = (k: string) => { let v = ids.get(k); if (v === undefined) { v = names.length; ids.set(k, v); names.push(k); const s = k.split("\t")[1]; soundOf.push(s); sizes.push(s.split(" ").length); } return v; };
const shapeOk = (a: number, b: number, sh: string) => b === 1 || (sh === "single" ? a === 1 : sh === "le" ? a <= 2 : a <= b) ;
function lattice(spelling: string, sounds: string[], sh: string) {
  const n = spelling.length, m = sounds.length; const edges: number[][] = [];
  for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const e: number[] = [];
    for (let a = 1; a <= L && a <= i; a++) for (let b = 1; b <= S && b <= j; b++) if (shapeOk(a, b, sh)) e.push(a, b, id(spelling.slice(i - a, i) + "\t" + sounds.slice(j - b, j).join(" ")));
    edges.push(e); }
  return { n, m, edges };
}
const one = rows.map(r => lattice(r.spelling, r.sounds, "one"));
for (const l of one) for (const e of l.edges) { const keep: number[] = []; for (let k = 0; k < e.length; k += 3) if (e[k + 1] === 1) keep.push(e[k], e[k + 1], e[k + 2]); e.length = 0; e.push(...keep); }
const two = rows.map(r => lattice(r.spelling, r.sounds, shape2));
function em(lats: typeof one, p: Float64Array, iters: number, tag: string) {
  for (let it = 0; it < iters; it++) {
    const c = new Float64Array(names.length); let ll = 0, dead = 0;
    for (const { n, m, edges } of lats) {
      const W = m + 1; const f = new Float64Array((n + 1) * W), bk = new Float64Array((n + 1) * W); f[0] = 1;
      for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const e = edges[i * W + j]; for (let k = 0; k < e.length; k += 3) f[i * W + j] += f[(i - e[k]) * W + j - e[k + 1]] * p[e[k + 2]]; }
      const Z = f[n * W + m]; if (!(Z > 0)) { dead++; continue; } ll += Math.log(Z); bk[n * W + m] = 1;
      for (let i = n; i >= 0; i--) for (let j = m; j >= 0; j--) { const e = edges[i * W + j]; for (let k = 0; k < e.length; k += 3) bk[(i - e[k]) * W + j - e[k + 1]] += bk[i * W + j] * p[e[k + 2]]; }
      for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const e = edges[i * W + j]; for (let k = 0; k < e.length; k += 3) c[e[k + 2]] += f[(i - e[k]) * W + j - e[k + 1]] * p[e[k + 2]] * bk[i * W + j] / Z; }
    }
    const bySound = new Map<string, number>(), bySize = new Map<number, number>(); let chunks = 0;
    c.forEach((v, k) => { bySound.set(soundOf[k], (bySound.get(soundOf[k]) ?? 0) + v); bySize.set(sizes[k], (bySize.get(sizes[k]) ?? 0) + v); chunks += v; });
    p = c.map((v, k) => v ? (v / bySound.get(soundOf[k])!) * (bySize.get(sizes[k])! / chunks) : 0) as Float64Array;
    if (it === iters - 1 || it % 10 === 0) console.error(tag, it + 1, "ll", ll.toFixed(1), "dead", dead, "q", [...bySize].map(([b, v]) => `${b}:${(v / chunks).toFixed(4)}`).join(" "));
  }
  return p;
}
let p = em(one, new Float64Array(names.length).fill(1), I1, "s1");
// stage 2: multi-sound pairs start at a uniform share given by FLOOR of the smallest single-sound probability seen
const floor = Number(process.env.FLOOR ?? "0");
const minSingle = Math.min(...[...p].filter((v, k) => v > 0 && sizes[k] === 1));
p = p.map((v, k) => sizes[k] > 1 ? (floor || minSingle) : v) as Float64Array;
p = em(two, p, I2, "s2");
const out: string[] = []; const pc = new Map<string, number>();
for (const [w, { n, m, edges }] of two.entries()) {
  const W = m + 1; const v = new Float64Array((n + 1) * W).fill(-Infinity), back = new Int32Array((n + 1) * W).fill(-1); v[0] = 0;
  for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const e = edges[i * W + j]; for (let k = 0; k < e.length; k += 3) { const s = v[(i - e[k]) * W + j - e[k + 1]] + Math.log(p[e[k + 2]]); if (s > v[i * W + j]) { v[i * W + j] = s; back[i * W + j] = k; } } }
  if (v[n * W + m] === -Infinity) { out.push(rows[w].spelling + "\tFAIL"); continue; }
  const pairs: string[] = []; let i = n, j = m;
  while (i > 0 || j > 0) { const e = edges[i * W + j], k = back[i * W + j]; const nm = names[e[k + 2]]; pairs.unshift(nm.replace("\t", "=")); pc.set(nm, (pc.get(nm) ?? 0) + 1); i -= e[k]; j -= e[k + 1]; }
  out.push(rows[w].spelling + "\t" + pairs.join(" · "));
}
console.log(out.join("\n"));
const sorted = [...pc].sort((a, b) => b[1] - a[1]);
console.error("types", sorted.length, "multi roots", out.filter(l => / [^ ·]+ [^ ·]+( ·|$)/.test(l.split("\t")[1] ?? "") ).length);
console.error("multi:", sorted.filter(([k]) => k.split("\t")[1].includes(" ")).slice(0, 45).map(([k, c]) => `${k.replace("\t", "=")}:${c}`).join("  "));
console.error("rare>=2:", sorted.filter(([, c]) => c >= 2).slice(-40).map(([k, c]) => `${k.replace("\t", "=")}:${c}`).join("  "));
if (process.env.DEBUG) for (const k of ["u\tə w", "u\tj ə", "t\ttʃ", "a\tə", "c\tk", "a\tæ", "l\tl"]) console.error(k, p[ids.get(k)!]);
