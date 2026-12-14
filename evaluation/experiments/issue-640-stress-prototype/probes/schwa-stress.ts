// Scratch: when stress lands on a schwa, did the root have another vowel that could take it?
import { readFileSync } from "node:fs";
const REPO = process.argv[2]; const ALIGNED = process.argv[3];
const first = Number(process.argv[4]); const count = Number(process.argv[5]);
const { generateWord } = await import(`${REPO}/src/index.ts`);
const REDUCED = new Set(["ə"]);
let fired = 0, hadFull = 0, allSchwa = 0, poly = 0;
const byN = new Map<number, { roots: number; fired: number; hadFull: number; allSchwaRoots: number; fullCount: number[] }>();
const examples: string[] = [];
const fullAt = new Map<string, number>();
for (let k = 0; k < count; k++) {
  const seed = first + k;
  const w = generateWord({ seed, trace: true });
  const stages = w.trace.stages ?? [];
  const stress = stages.find((s: any) => s.name === "applyStress");
  const syls = stress ? (Array.isArray(stress.after) ? stress.after : stress.after?.syllables) : undefined;
  if (!syls || syls.length < 2) continue;
  poly++;
  const n = Math.min(syls.length, 5);
  const row = byN.get(n) ?? { roots: 0, fired: 0, hadFull: 0, allSchwaRoots: 0, fullCount: [] };
  row.roots++;
  const nuclei = syls.map((s: any) => s.nucleus.map((p: any) => p.sound ?? p).join(""));
  const full = nuclei.filter((v: string) => !REDUCED.has(v)).length;
  row.fullCount.push(full);
  if (full === 0) row.allSchwaRoots++;
  const primary = syls.findIndex((s: any) => s.stress === "ˈ");
  if (primary >= 0 && nuclei[primary] === "ə") {
    fired++; row.fired++;
    if (full > 0) {
      hadFull++; row.hadFull++;
      const where = nuclei.map((v: string, i: number) => (i === primary ? "[ə]" : v)).join(".");
      if (examples.length < 12) examples.push(`${seed} ${w.written.clean} /${w.pronunciation}/ drawn ${where}`);
      // Which vowel was passed over, and was its syllable closed?
      syls.forEach((s: any, i: number) => { if (i !== primary && nuclei[i] !== "ə") fullAt.set(`${nuclei[i]}${s.coda.length ? "+C" : ""}`, (fullAt.get(`${nuclei[i]}${s.coda.length ? "+C" : ""}`) ?? 0) + 1); });
    } else allSchwa++;
  }
  byN.set(n, row);
}
console.log(`# ${count} words, seeds ${first}.. ; ${poly} roots of two or more syllables, state right after applyStress`);
console.log(`primary stress landed on /ə/: ${fired} (${(100 * fired / poly).toFixed(2)}% of those roots)`);
console.log(`  another syllable had a vowel other than /ə/: ${hadFull} (${(100 * hadFull / fired).toFixed(1)}%)`);
console.log(`  every vowel in the root was /ə/: ${allSchwa} (${(100 * allSchwa / fired).toFixed(1)}%)`);
for (const [n, row] of [...byN].sort((a, b) => a[0] - b[0])) {
  const mean = row.fullCount.reduce((a, b) => a + b, 0) / row.fullCount.length;
  console.log(`  ${n}${n === 5 ? "+" : ""} syllables: ${row.roots} roots, stress on /ə/ ${(100 * row.fired / row.roots).toFixed(1)}% (${row.hadFull} with another non-schwa vowel), all-schwa roots ${(100 * row.allSchwaRoots / row.roots).toFixed(2)}%, mean non-schwa vowels ${mean.toFixed(2)}`);
}
console.log("passed-over vowels (top): " + [...fullAt].sort((a, b) => b[1] - a[1]).slice(0, 16).map(([k, v]) => `${k} ${v}`).join(" | "));
console.log("examples:\n  " + examples.join("\n  "));
// Dictionary side for comparison: non-schwa vowels per root by syllable count.
const dict = new Map<number, number[]>();
for (const line of readFileSync(ALIGNED, "utf8").trim().split("\n")) {
  const record = JSON.parse(line); const nuc = new Map<number, string>();
  for (const sound of record.pairs.flatMap((p: any) => p.sounds)) if (sound.slot === "nucleus") nuc.set(sound.syllable, sound.sound);
  if (nuc.size < 2) continue;
  const n = Math.min(nuc.size, 5);
  dict.set(n, [...(dict.get(n) ?? []), [...nuc.values()].filter((v) => v !== "ə").length]);
}
for (const [n, list] of [...dict].sort((a, b) => a[0] - b[0])) console.log(`  dictionary ${n}${n === 5 ? "+" : ""} syllables: mean non-schwa vowels ${(list.reduce((a, b) => a + b, 0) / list.length).toFixed(2)}, all-schwa roots ${(100 * list.filter((x) => x === 0).length / list.length).toFixed(2)}%`);
