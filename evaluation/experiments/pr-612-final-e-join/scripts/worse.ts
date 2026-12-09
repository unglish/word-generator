// Words where the change puts three or more vowel letters at the join that were not there before (fixed-sound sample).
import { readFileSync } from "node:fs";
const load = (p: string) => new Map(readFileSync(p, "utf8").trim().split("\n").map((l) => JSON.parse(l)).filter((r) => !r.error && r.affixed && r.suffix).map((r) => [r.seed, r]));
const before = load(process.argv[2]), after = load(process.argv[3]);
for (const w of ["legacy", "other"]) {
  const bySuffix: Record<string, number> = {}; const rows: string[] = [];
  for (const [seed, rb] of before) {
    const ra = after.get(seed); const b = rb[w], a = ra?.[w]; if (!b?.parts || !a?.parts) continue;
    const v3 = (s: string) => /[aeiouy]{3}/.test(s.toLowerCase());
    if (v3(a.final) && !v3(b.final)) { const sfx = a.parts.at(-1); bySuffix[sfx] = (bySuffix[sfx] ?? 0) + 1; rows.push(`${seed}\t/${ra.pron}/\t${b.parts.join("·")}\t${a.parts.join("·")}`); }
  }
  console.log(`\n## ${w === "other" ? "fitted-pair-trigram" : "legacy"}: ${rows.length} words gain three vowel letters at the join\n`);
  console.log("By suffix: " + Object.entries(bySuffix).sort((x, y) => y[1] - x[1]).map(([k, n]) => `-${k} ${n}`).join(", ") + "\n");
  console.log("seed\tsounds\tbefore\tafter"); console.log(rows.join("\n"));
}
