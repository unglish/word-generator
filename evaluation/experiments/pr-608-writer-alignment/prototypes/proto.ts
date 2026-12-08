// Prototype many-to-many EM aligner. Usage: bun proto.ts roots.tsv L S shape iters
import { readFileSync } from "node:fs";
const [file, Ls, Ss, shape = "single", itersS = "30"] = process.argv.slice(2);
const L = Number(Ls), S = Number(Ss), iters = Number(itersS);
const rows = readFileSync(file, "utf8").trimEnd().split("\n").map(line => {
  const [spelling, , syl] = line.split("\t");
  const sounds = syl.split(" / ").flatMap(s => s.split("|").slice(1).flatMap(p => p ? p.split(" ").map(x => x.split("=")[0]) : []));
  return { spelling, sounds };
});
const allowed = (a: number, b: number) => shape === "any" ? true : shape === "single" ? (a === 1 || b === 1) : shape === "le" ? (a === 1 || b === 1 || (a === 2 && b === 2)) : (b === 1 || a <= b);
const ids = new Map<string, number>(); const names: string[] = [];
const sizes: number[] = []; const soundOf: string[] = [];
const id = (k: string) => { let v = ids.get(k); if (v === undefined) { v = names.length; ids.set(k, v); names.push(k); const s = k.split("\t")[1]; soundOf.push(s); sizes.push(s.split(" ").length); } return v; };
// edges[i][j] = list of [a, b, pairId] arriving at (i,j)
const lattices = rows.map(({ spelling, sounds }) => {
  const n = spelling.length, m = sounds.length; const edges: number[][] = [];
  for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) {
    const e: number[] = [];
    for (let a = 1; a <= L && a <= i; a++) for (let b = 1; b <= S && b <= j; b++) if (allowed(a, b))
      e.push(a, b, id(spelling.slice(i - a, i) + "\t" + sounds.slice(j - b, j).join(" ")));
    edges.push(e);
  }
  return { n, m, edges };
});
let p = new Float64Array(names.length).fill(process.env.INIT === "paths" ? 1 : 1 / names.length);
for (let it = 0; it < iters; it++) {
  const c = new Float64Array(names.length); let ll = 0; let dead = 0;
  for (const { n, m, edges } of lattices) {
    const W = m + 1; const f = new Float64Array((n + 1) * W); const bk = new Float64Array((n + 1) * W);
    f[0] = 1;
    for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const e = edges[i * W + j]; for (let k = 0; k < e.length; k += 3) f[i * W + j] += f[(i - e[k]) * W + j - e[k + 1]] * p[e[k + 2]]; }
    const Z = f[n * W + m]; if (!(Z > 0)) { dead++; continue; } ll += Math.log(Z);
    bk[n * W + m] = 1;
    for (let i = n; i >= 0; i--) for (let j = m; j >= 0; j--) { const e = edges[i * W + j]; for (let k = 0; k < e.length; k += 3) bk[(i - e[k]) * W + j - e[k + 1]] += bk[i * W + j] * p[e[k + 2]]; }
    for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const e = edges[i * W + j]; for (let k = 0; k < e.length; k += 3) c[e[k + 2]] += f[(i - e[k]) * W + j - e[k + 1]] * p[e[k + 2]] * bk[i * W + j] / Z; }
  }
  if (process.env.MODEL === "cond") {
    const bySound = new Map<string, number>(); const bySize = new Map<number, number>(); let chunks = 0;
    c.forEach((v, k) => { bySound.set(soundOf[k], (bySound.get(soundOf[k]) ?? 0) + v); bySize.set(sizes[k], (bySize.get(sizes[k]) ?? 0) + v); chunks += v; });
    p = c.map((v, k) => (v / bySound.get(soundOf[k])!) * (bySize.get(sizes[k])! / chunks)) as Float64Array;
    if (it === iters - 1) console.error("q", [...bySize].map(([b, v]) => `${b}:${(v / chunks).toFixed(4)}`).join(" "));
  } else { let tot = 0; for (const v of c) tot += v; p = c.map(v => v / tot) as Float64Array; }
  if (it % 5 === 4 || it === iters - 1) console.error(`iter ${it + 1} ll ${ll.toFixed(3)} dead ${dead}`);
}
// Viterbi
const out: string[] = []; const pairCounts = new Map<string, number>();
for (const [w, { n, m, edges }] of lattices.entries()) {
  const W = m + 1; const v = new Float64Array((n + 1) * W).fill(-Infinity); const back = new Int32Array((n + 1) * W).fill(-1);
  v[0] = 0;
  for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const e = edges[i * W + j]; for (let k = 0; k < e.length; k += 3) { const s = v[(i - e[k]) * W + j - e[k + 1]] + Math.log(p[e[k + 2]]); if (s > v[i * W + j]) { v[i * W + j] = s; back[i * W + j] = k; } } }
  if (v[n * W + m] === -Infinity) { out.push(rows[w].spelling + "\tFAIL"); continue; }
  const pairs: string[] = []; let i = n, j = m;
  while (i > 0 || j > 0) { const e = edges[i * W + j]; const k = back[i * W + j]; const nm = names[e[k + 2]]; pairs.unshift(nm.replace("\t", "=")); pairCounts.set(nm, (pairCounts.get(nm) ?? 0) + 1); i -= e[k]; j -= e[k + 1]; }
  out.push(rows[w].spelling + "\t" + pairs.join(" · "));
}
console.log(out.join("\n"));
const sorted = [...pairCounts].sort((a, b) => b[1] - a[1]);
console.error("types", sorted.length);
console.error("multi-sound:", sorted.filter(([k]) => k.split("\t")[1].includes(" ")).slice(0, 40).map(([k, c]) => `${k.replace("\t", "=")}:${c}`).join("  "));
console.error("rare>=2:", sorted.filter(([, c]) => c >= 2).slice(-40).map(([k, c]) => `${k.replace("\t", "=")}:${c}`).join("  "));
