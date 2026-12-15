/**
 * Scratch measurement, not part of the repository.
 *
 * Root stress patterns of generated words against the fitted dictionary roots:
 * pattern shares by syllable count, total variation from the dictionary,
 * secondaries per root, clash and lapse rates.
 *
 *   bun stress-rates.ts REPO ENGINE FIRST_SEED COUNT OUT.json
 *
 * ENGINE: default | legacy-weighted | sound-first | dictionary
 *   dictionary reads REPO's fitted stress table, so the reference is exactly
 *   the fitted roots (two or more syllables, exactly one primary).
 * PROBE_OLD_LISTS=<checkout> puts that checkout's generic initial and final
 *   alternation lists back, to measure what dropping them did.
 * A generated root is `word.lexical.root`, the root before reduction, from
 * generateWord({ seed }). Clash: two adjacent syllables both stressed (P or S).
 * Lapse: three or more unstressed syllables in a row.
 */
import { readFileSync, writeFileSync } from "node:fs";
const [REPO, ENGINE, FIRST, COUNT, OUT] = process.argv.slice(2);
const level = (stress: string | undefined) => (stress === "ˈ" ? "P" : stress === "ˌ" ? "S" : "U");
const patterns: Record<string, Record<string, number>> = {};
let roots = 0, mono = 0;
const add = (pattern: string) => {
  roots++;
  if (pattern.length < 2) { mono++; return; }
  const byLength = (patterns[pattern.length] ??= {});
  byLength[pattern] = (byLength[pattern] ?? 0) + 1;
};
if (ENGINE === "dictionary") {
  const table = JSON.parse(readFileSync(`${REPO}/src/core/data/fitted-stress-v1.json`, "utf8"));
  for (const byLength of Object.values(table.patterns) as Record<string, number>[]) {
    for (const [pattern, count] of Object.entries(byLength)) for (let k = 0; k < count; k++) add(pattern);
  }
} else {
  const api = await import(`${REPO}/src/index.ts`);
  if (ENGINE === "sound-first") await import(`${REPO}/src/core/engines/sound-first.ts`);
  const config: any = ENGINE === "default" ? { ...api.englishConfig } : { ...api.englishConfig, rootEngine: ENGINE };
  if (process.env.PROBE_OLD_LISTS) {
    const old = (await import(`${process.env.PROBE_OLD_LISTS}/src/index.ts`)).englishConfig.unstressedRootNuclei;
    config.unstressedRootNuclei = { ...api.englishConfig.unstressedRootNuclei, initial: old.initial, final: old.final };
  }
  const generator = api.createGenerator(config);
  for (let k = 0; k < Number(COUNT); k++) {
    const word = generator.generateWord({ seed: Number(FIRST) + k });
    add(word.lexical.root.map((syllable: any) => level(syllable.stress)).join(""));
  }
}
const poly = roots - mono;
let secondaries = 0, clash = 0, lapse = 0, finalPrimary = 0, initialPrimary = 0;
for (const byLength of Object.values(patterns)) {
  for (const [pattern, count] of Object.entries(byLength)) {
    secondaries += count * (pattern.split("S").length - 1);
    if (/[PS][PS]/.test(pattern)) clash += count;
    if (/UUU/.test(pattern)) lapse += count;
    if (pattern.endsWith("P")) finalPrimary += count;
    if (pattern.startsWith("P")) initialPrimary += count;
  }
}
const byLength: Record<string, { roots: number; clash: number; finalPrimary: number; secondaries: number }> = {};
for (const [length, counted] of Object.entries(patterns)) {
  const row = (byLength[length] = { roots: 0, clash: 0, finalPrimary: 0, secondaries: 0 });
  for (const [pattern, count] of Object.entries(counted)) {
    row.roots += count;
    if (/[PS][PS]/.test(pattern)) row.clash += count;
    if (pattern.endsWith("P")) row.finalPrimary += count;
    row.secondaries += count * (pattern.split("S").length - 1);
  }
}
writeFileSync(OUT, JSON.stringify({ byLength,
  engine: ENGINE, first: Number(FIRST), count: Number(COUNT), roots, polysyllabic: poly,
  secondariesPerPolysyllabicRoot: secondaries / poly, clashShare: clash / poly, lapseShare: lapse / poly,
  finalPrimaryShare: finalPrimary / poly, initialPrimaryShare: initialPrimary / poly, patterns,
}, null, 1));
console.log(`${ENGINE}: ${poly} polysyllabic roots; secondaries/root ${(secondaries / poly).toFixed(3)}; clash ${(100 * clash / poly).toFixed(1)}%; lapse ${(100 * lapse / poly).toFixed(1)}%; final primary ${(100 * finalPrimary / poly).toFixed(1)}%`);
