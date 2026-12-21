// Dump one compact record per word for offline detectors.
// usage: node --import tsx scan.ts on|off N > out.jsonl
import { generateWord } from "/Users/ryanbetts/.t3/worktrees/word-generator/t3-c9d9cb62-515c9dc36c5649fc/src/index.ts";
import { rootFromWord } from "./writer-rules-7921.ts";
import { writeSync } from "node:fs";
const morphology = process.argv[2] !== "off";
const N = Number(process.argv[3] ?? 200000);
const out: string[] = [];
const flush = () => { if (out.length) { writeSync(1, out.join("\n") + "\n"); out.length = 0; } };
const syl = (s: any) => [s.onset.map((p: any) => p.sound), s.nucleus.map((p: any) => p.sound), s.coda.map((p: any) => p.sound), s.stress ?? ""];
for (let seed = 0; seed < N; seed++) {
  const w: any = generateWord({ seed, trace: true, morphology });
  const t = w.trace;
  const r = rootFromWord(seed, w);
  const m = t.morphology ?? {};
  const real = m.realization ?? {};
  const rnw = t.stages.find((s: any) => s.name === "repairNucleusWordPositions");
  out.push(JSON.stringify({
    id: seed, w: w.written.clean, pr: w.pronunciation, tpl: m.template ?? "none", pre: m.prefix ?? null, suf: m.suffix ?? null,
    sufW: real.suffix?.resolved?.written ?? null, parts: (real.emittedParts ?? []).map((p: any) => [p.role, p.text]),
    root: r.letters, snd: r.sounds.map((s) => [s.sound, s.syllable, s.slot[0], s.stressed ? 1 : 0]), grp: r.groups.map((g) => [g.letters, g.phones]),
    lex: w.lexical.root.map(syl), wsyl: w.syllables.length,
    rnwLastCoda: rnw ? rnw.after.at(-1).coda : null,
  }));
  if (out.length >= 2000) flush();
}
flush();
