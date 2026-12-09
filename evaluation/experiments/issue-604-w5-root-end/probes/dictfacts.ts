// What the fitted roots say about the three root-end patterns, read straight from the aligned corpus.
//   ALIGNED=… REPO=… bun dictfacts.ts
import { aligned, fitted } from "./common.ts";
import { keyOf } from "./model.ts";
import { SHORT } from "./gaps.ts";
const roots = fitted(aligned);
const tally = (m: Map<string, Map<string, number>>, k: string, v: string) => { const x = m.get(k) ?? m.set(k, new Map()).get(k)!; x.set(v, (x.get(v) ?? 0) + 1); };
const fmt = (m: Map<string, Map<string, number>>) => [...m].sort().map(([k, v]) => `  ${k}: ${[...v].sort((a, b) => b[1] - a[1]).map(([l, n]) => `${l} ${n}`).join(", ")}`).join("\n");

// 1. Root-final consonant /f s l z k/ right after a short-vowel pair: final group by syllable count and stress.
const fin = new Map<string, Map<string, number>>();
const finK = new Map<string, Map<string, number>>();
for (const r of roots) {
  const n = r.pairs.length; if (n < 2) continue;
  const last = r.pairs[n - 1], prev = r.pairs[n - 2];
  if (last.sounds.length !== 1 || prev.sounds.length !== 1) continue;
  const s = last.sounds[0].sound, v = prev.sounds[0];
  if (!"f s l z k".split(" ").includes(s) || !SHORT.has(v.sound)) continue;
  const syl = Math.max(...r.pairs.flatMap((p) => p.sounds.map((x) => x.syllable))) + 1;
  const cls = `${syl === 1 ? "one syllable" : "2+ syllables"}, ${v.stress === "unstressed" ? "unstressed" : "stressed"}`;
  tally(fin, `/${s}/ ${cls}`, last.letters);
  if (s === "k") tally(finK, `/${v.sound}/ ${cls}`, last.letters);
}
console.log("## Root-final /f s l z k/ right after a short vowel, by syllables and the vowel's stress (fitted roots)\n");
console.log(fmt(fin));
console.log("\n## Root-final /k/ after a short vowel, by vowel\n");
console.log(fmt(finK));

// 2. How /k s/ and /g z/ are grouped, at the root's end and elsewhere.
const ks = new Map<string, Map<string, number>>();
for (const r of roots) {
  const flat = r.pairs.flatMap((p, pi) => p.sounds.map((s, si) => ({ s: s.sound, pi, si, slot: s.slot })));
  for (let i = 0; i + 1 < flat.length; i++) {
    const pair = `${flat[i].s} ${flat[i + 1].s}`;
    if (pair !== "k s" && pair !== "g z") continue;
    const where = i + 2 === flat.length ? "root-final" : flat[i + 2]?.slot === "nucleus" ? "before a vowel" : "before a consonant";
    const pis = [...new Set([flat[i].pi, flat[i + 1].pi])];
    tally(ks, `/${pair}/ ${where}`, pis.map((pi) => keyOf(r.pairs[pi]).replace(/ /g, "=").replace(/=/, "=/") + "/").join(" + "));
  }
}
console.log("\n## How the aligner groups /k s/ and /g z/\n");
console.log(fmt(ks));
