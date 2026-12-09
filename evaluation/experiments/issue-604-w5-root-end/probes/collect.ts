// Fixed-sound roots, as the W5 inventory's collect.ts holds them: the default English generator picks each root,
// a recording writer keeps the selected attempt's writer input, and the shipped trigram spells the same root on a
// fresh copy of that attempt's spell stream. One JSON line per seed: { seed, k, syl, shipped, following }.
//   REPO=… bun collect.ts --base 3604000 --count 50000 --out fixed.jsonl
import { writeFileSync } from "node:fs";
import { createGenerator, englishConfig, createWriterFromLanguage, registerWriter, writeRoot, shippedTrigram, createWordStreams, createSeededRng } from "./common.ts";
const arg = (n: string, f?: string) => { const i = process.argv.indexOf(`--${n}`); return i >= 0 ? process.argv[i + 1] : f!; };
const BASE = Number(arg("base")), COUNT = Number(arg("count")), OUT = arg("out");
const legacy = createWriterFromLanguage(englishConfig);
let calls: any[] = [];
registerWriter({ id: "scratch-record", configFromLanguage: (c: any) => c, create: () => ({ id: "scratch-record", write(input: any) { calls.push(input); return legacy.write(input); } }) });
const recorded = createGenerator({ ...englishConfig, writer: "scratch-record" });
const lines: string[] = [];
const t0 = performance.now();
for (let seed = BASE; seed < BASE + COUNT; seed++) {
  calls = [];
  const word = recorded.generateWord({ seed, trace: true });
  const sel = calls.filter((c) => c.trace?.selection);
  if (sel.length !== 1) throw new Error(`seed ${seed}: ${sel.length} selected calls`);
  const input = sel[0]; const k = word.trace.selection.selectedAttempt;
  const syl = input.syllables.map((s: any) => ({ stress: s.stress ?? null, onset: s.onset.map((p: any) => p.sound), nucleus: s.nucleus.map((p: any) => p.sound), coda: s.coda.map((p: any) => p.sound) }));
  const rand = createWordStreams(createSeededRng(seed)).attempt(k)("spell");
  const shipped = writeRoot(shippedTrigram, { syllables: input.syllables, rand, source: input.source }).written.clean;
  lines.push(JSON.stringify({ seed, k, syl, shipped, following: input.following ?? null }));
}
writeFileSync(OUT, lines.join("\n") + "\n");
console.log(`collected ${COUNT} seeds from ${BASE} in ${((performance.now() - t0) / 1000).toFixed(1)} s`);
