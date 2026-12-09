// The marked variants on the production code path: tables refitted by the repository's own fit
// (fitPairBigramTable, fitPairTrigramTable) from aligned roots whose sounds carry the variant's marks, spelled by the
// unchanged createFittedPairTrigramWriter on syllables whose sounds carry the same marks. Reports table size (JSON,
// gzip), whether production equals the scratch chain on the fixed roots, and time per root.
//   REPO=… ALIGNED=… bun production.ts fixed.jsonl [count]
import { gzipSync } from "node:zlib";
import { aligned, fallback, fitted, readFixed, soundsOfSyllables, spellStream, writeRoot } from "./common.ts";
import { spelled, unmark, type Root } from "./model.ts";
import { makeSpeller, markSounds } from "./variants.ts";
const R = process.env.REPO!;
const { fitPairBigramTable, fitPairTrigramTable } = await import(`${R}/evaluation/corpus/writer-fit.ts`);
const { createFittedPairTrigramWriter } = await import(`${R}/src/core/writers/fitted-pair-trigram.ts`);
const { FITTED_PAIR_BIGRAM_TABLE_VERSION, loadFittedPairBigramTable } = await import(`${R}/src/core/writers/fitted-pair-bigram-data.ts`);
const { FITTED_PAIR_TRIGRAM_TABLE_VERSION } = await import(`${R}/src/core/writers/fitted-pair-trigram-data.ts`);
const source = loadFittedPairBigramTable().source;
const [fixedPath, countArg] = process.argv.slice(2);
const roots = readFixed(fixedPath).slice(0, Number(countArg ?? 5000));
const MARKS: Record<string, { end?: boolean; stress?: boolean; endStress?: boolean }> = { shipped: {}, E: { end: true }, V: { stress: true }, EV: { end: true, stress: true }, ES: { endStress: true } };
const kb = (s: string) => `${(Buffer.byteLength(s) / 1024).toFixed(0)} KB (${(gzipSync(s).length / 1024).toFixed(0)} KB gzipped)`;
const rows: string[] = ["| Variant | Pairs | Two-pair histories | Counts | Bigram table | Trigram table | Production = scratch | ms per root (production) |", "| --- | ---: | ---: | ---: | --- | --- | ---: | ---: |"];
for (const [name, m] of Object.entries(MARKS)) {
  // The letter-name rule reads unmarked sounds, so roots are left out before marking.
  const markedRoots: Root[] = fitted(aligned).map((r) => {
    const flat = r.pairs.flatMap((p) => p.sounds);
    const names = markSounds(flat, flat.map((x) => x.sound), m);
    let at = 0;
    return { ...r, pairs: r.pairs.map((p) => ({ ...p, sounds: p.sounds.map((s) => ({ ...s, sound: names[at++] })) })) };
  });
  const bigram = { version: FITTED_PAIR_BIGRAM_TABLE_VERSION, source, ...fitPairBigramTable(markedRoots as any) };
  const trigram = { version: FITTED_PAIR_TRIGRAM_TABLE_VERSION, source, ...fitPairTrigramTable(markedRoots as any, bigram.pairs) };
  // Sounds a one-sound pair spells; a marked sound no pair spells takes the first of its fewer marks that one does.
  const spelledSounds = new Set(bigram.pairs.slice(1).map((k: string) => k.split(" ").slice(1)).filter((s: string[]) => s.length === 1).map((s: string[]) => s[0]));
  const fb: Record<string, string> = { ...fallback };
  const writer = createFittedPairTrigramWriter({ table: bigram, trigrams: trigram, fallback: fb });
  const scratch = makeSpeller(name);
  let same = 0, ms = 0;
  for (const r of roots) {
    const sounds = soundsOfSyllables(r.syl);
    const marked = markSounds(sounds, sounds.map((x) => x.s), m).map((s) => unmark(s).find((u) => spelledSounds.has(u)) ?? unmark(s).at(-1)!);
    let i = 0;
    const syllables = r.syl.map((s) => ({ stress: s.stress ?? undefined, onset: s.onset.map(() => ({ sound: marked[i++] })), nucleus: s.nucleus.map(() => ({ sound: marked[i++] })), coda: s.coda.map(() => ({ sound: marked[i++] })) }));
    const t0 = performance.now();
    const prod = writeRoot(writer, { syllables, rand: spellStream(r) }).written.clean;
    ms += performance.now() - t0;
    const sc = spelled(scratch(sounds, spellStream(r)));
    if (prod === sc) same++; else console.error(`  mismatch ${name} ${r.seed} ${marked.join(" ")} production ${prod} scratch ${sc}`);
  }
  const counts = trigram.follows.reduce((a: number, f: number[]) => a + f.length / 2, 0);
  rows.push(`| ${name} | ${bigram.pairs.length - 1} | ${trigram.histories.length / 2} | ${counts} | ${kb(JSON.stringify(bigram))} | ${kb(JSON.stringify(trigram))} | ${same} of ${roots.length} | ${(ms / roots.length).toFixed(3)} |`);
  console.error(rows.at(-1));
}
console.log(rows.join("\n"));
