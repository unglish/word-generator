// Time per root on the production code path (unchanged createFittedPairTrigramWriter, tables refitted from marked
// sounds), interleaved rounds so load affects every variant alike. Also the build time of each writer.
//   REPO=… ALIGNED=… bun speed.ts fixed.jsonl [count] [rounds]
import { aligned, fallback, fitted, readFixed, soundsOfSyllables, spellStream, writeRoot } from "./common.ts";
import { unmark } from "./model.ts";
import { markSounds } from "./variants.ts";
const R = process.env.REPO!;
const { fitPairBigramTable, fitPairTrigramTable } = await import(`${R}/evaluation/corpus/writer-fit.ts`);
const { createFittedPairTrigramWriter } = await import(`${R}/src/core/writers/fitted-pair-trigram.ts`);
const [path, countArg, roundsArg] = process.argv.slice(2);
const roots = readFixed(path).slice(0, Number(countArg ?? 5000)); const ROUNDS = Number(roundsArg ?? 5);
const MARKS: Record<string, { end?: boolean; stress?: boolean; endStress?: boolean }> = { shipped: {}, E: { end: true }, ES: { endStress: true }, EV: { end: true, stress: true } };
const setups = Object.entries(MARKS).map(([name, m]) => {
  const markedRoots = fitted(aligned).map((r) => { const flat = r.pairs.flatMap((p) => p.sounds); const n = markSounds(flat, flat.map((x) => x.sound), m); let at = 0; return { ...r, pairs: r.pairs.map((p) => ({ ...p, sounds: p.sounds.map((s) => ({ ...s, sound: n[at++] })) })) }; });
  const bigram = { version: "scratch", source: {}, ...fitPairBigramTable(markedRoots) };
  const trigram = { version: "scratch", source: {}, ...fitPairTrigramTable(markedRoots, bigram.pairs) };
  const b0 = performance.now();
  const writer = createFittedPairTrigramWriter({ table: bigram, trigrams: trigram, fallback });
  const build = performance.now() - b0;
  const spelledSounds = new Set(bigram.pairs.slice(1).map((k: string) => k.split(" ").slice(1)).filter((s: string[]) => s.length === 1).map((s: string[]) => s[0]));
  const inputs = roots.map((r) => {
    const sounds = soundsOfSyllables(r.syl);
    const marked = markSounds(sounds, sounds.map((x) => x.s), m).map((s) => unmark(s).find((u) => spelledSounds.has(u)) ?? unmark(s).at(-1)!);
    let i = 0;
    return { r, syllables: r.syl.map((s) => ({ stress: s.stress ?? undefined, onset: s.onset.map(() => ({ sound: marked[i++] })), nucleus: s.nucleus.map(() => ({ sound: marked[i++] })), coda: s.coda.map(() => ({ sound: marked[i++] })) })) };
  });
  return { name, writer, build, inputs, times: [] as number[] };
});
for (let round = 0; round < ROUNDS; round++) for (const s of setups) {
  const t0 = performance.now();
  for (const { r, syllables } of s.inputs) writeRoot(s.writer, { syllables, rand: spellStream(r) });
  s.times.push((performance.now() - t0) / s.inputs.length);
}
console.log(["| Variant | Build (ms) | ms per root, median of rounds | Range |", "| --- | ---: | ---: | --- |",
  ...setups.map((s) => { const t = [...s.times].sort((a, b) => a - b); return `| ${s.name} | ${s.build.toFixed(1)} | ${t[Math.floor(t.length / 2)].toFixed(3)} | ${t[0].toFixed(3)}–${t.at(-1)!.toFixed(3)} |`; })].join("\n"));
