// Measure alternative -ary/-ory configs on the seeds that pick them.
// Usage: npx tsx variants.mts <repoRoot> <after.jsonl>
import { readFileSync } from "node:fs";
const [repo, afterPath] = process.argv.slice(2);
const { createGenerator, englishConfig } = await import(`${repo}/src/index.ts`);
const rows = readFileSync(afterPath, "utf8").trim().split("\n").map(l => JSON.parse(l)).filter((r: any) => r.suf === "ary" || r.suf === "ory");
const m = englishConfig.morphology;
const variant = (edit: (a: any) => any) => createGenerator({
  ...englishConfig,
  morphology: { ...m, suffixes: m.suffixes.map((a: any) => (a.written === "ary" || a.written === "ory") ? edit(a) : a) },
});
const variants: Record<string, any> = {
  "P: secondary + attract-preceding (this branch)": createGenerator(englishConfig),
  "Q: secondary + stressEffect none": variant(a => ({ ...a, stressEffect: "none" })),
  "R: /ɚ.i:/ + attract-preceding": variant(a => ({ ...a, phonemes: ["ɚ", "i:"], syllables: [{ onset: [], nucleus: ["ɚ"], coda: [] }, { onset: [], nucleus: ["i:"], coda: [] }] })),
};
for (const [name, g] of Object.entries(variants)) {
  const cells = new Map<string, number>();
  let mismatched = 0;
  for (const r of rows) {
    const w = g.generateWord({ seed: r.seed, trace: true });
    if (w.trace.morphology?.suffix !== r.suf) { mismatched++; continue; }
    const s = w.lexical.syllables;
    const sx = s.length - 2;
    const prim = s.findIndex((x: any) => x.stress === "ˈ");
    const surf = w.syllables[sx];
    const key = `-${r.suf} d${sx - prim} ${surf.stress ?? "."}${surf.nucleus.map((p: any) => p.sound).join("")}`;
    cells.set(key, (cells.get(key) ?? 0) + 1);
  }
  console.log(name, mismatched ? `(${mismatched} seeds picked another suffix)` : "");
  for (const [k, v] of [...cells].sort()) console.log(`  ${k}: ${v}`);
}
