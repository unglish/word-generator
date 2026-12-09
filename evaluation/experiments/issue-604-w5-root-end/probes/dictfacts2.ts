// Root-final /k s/ and /g z/ in the fitted roots, by the vowel before and its stress.
//   ALIGNED=… REPO=… bun dictfacts2.ts
import { aligned, fitted } from "./common.ts";
const roots = fitted(aligned);
const m = new Map<string, Map<string, number>>();
const add = (k: string, v: string) => { const x = m.get(k) ?? m.set(k, new Map()).get(k)!; x.set(v, (x.get(v) ?? 0) + 1); };
for (const r of roots) {
  const flat = r.pairs.flatMap((p, pi) => p.sounds.map((s) => ({ ...s, pi, letters: p.letters })));
  for (let i = 1; i + 1 < flat.length; i++) {
    const pair = `${flat[i].sound} ${flat[i + 1].sound}`;
    const final = i + 2 === flat.length;
    if (!((pair === "k s" && final) || (pair === "g z" && flat[i + 2]?.slot === "nucleus"))) continue;
    const v = flat[i - 1]; if (v.slot !== "nucleus") continue;
    const letters = [...new Set([flat[i].pi, flat[i + 1].pi])].map((pi) => r.pairs[pi].letters).join("+");
    add(`/${pair}/${final ? " root-final" : " before a vowel"} after ${v.letters}=/${v.sound}/ ${v.stress === "unstressed" ? "unstressed" : "stressed"}${v.syllable === 0 ? ", first syllable" : ""}`, letters);
  }
}
for (const [k, v] of [...m].sort()) { const n = [...v.values()].reduce((a, b) => a + b, 0); if (n >= 3) console.log(`  ${k} (${n}): ${[...v].sort((a, b) => b[1] - a[1]).map(([l, c]) => `${l} ${c}`).join(", ")}`); }
