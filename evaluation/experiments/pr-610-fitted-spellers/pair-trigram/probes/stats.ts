import { readFileSync } from "node:fs";
const rows = readFileSync(process.argv[2], "utf8").trim().split("\n").map((l) => JSON.parse(l));
const key = (p: any) => [p.letters, ...p.sounds.map((s: any) => s.sound)].join(" ");
const tri = new Map<string, Map<string, number>>(); const uni = new Map<string, number>(); let tokens = 0;
const bySound = new Map<string, Set<string>>();
for (const r of rows) {
  const ks = r.pairs.map(key);
  for (const k of ks) { uni.set(k, (uni.get(k) ?? 0) + 1); const s = k.split(" ").slice(1).join(" "); (bySound.get(s) ?? bySound.set(s, new Set()).get(s)!).add(k); }
  const ids = ["", ...ks, ""];
  for (let i = 2; i < ids.length; i++) { const c = ids[i - 2] + "\t" + ids[i - 1]; const m = tri.get(c) ?? tri.set(c, new Map()).get(c)!; m.set(ids[i], (m.get(ids[i]) ?? 0) + 1); tokens++; }
}
let trigrams = 0, ones = 0; for (const m of tri.values()) for (const c of m.values()) { trigrams++; if (c === 1) ones++; }
console.log({ roots: rows.length, pairs: uni.size, contexts: tri.size, trigrams, singletons: ones, tokens });
console.log([...bySound].map(([s, v]) => [s, v.size] as const).sort((a, b) => b[1] - a[1]).slice(0, 12));
