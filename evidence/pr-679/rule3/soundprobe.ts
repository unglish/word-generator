// Trace the seeds whose root sounds differ between main and rule3: where in the pipeline do they split?
import { createGenerator, generateWord, englishConfig } from "/Users/ryanbetts/.t3/worktrees/word-generator/t3-c9d9cb62-515c9dc36c5649fc/src/index.ts";
import { registerWriter } from "/Users/ryanbetts/.t3/worktrees/word-generator/t3-c9d9cb62-515c9dc36c5649fc/src/core/writers/registry.ts";
import { createFittedPairTrigramWriter, FITTED_PAIR_TRIGRAM_WRITER_ID } from "/Users/ryanbetts/.t3/worktrees/word-generator/t3-c9d9cb62-515c9dc36c5649fc/src/core/writers/fitted-pair-trigram.ts";
import { fitArm, loadAligned, writerConfig } from "./lib.ts";
const rule3 = fitArm(loadAligned(), "rule3");
registerWriter({ id: FITTED_PAIR_TRIGRAM_WRITER_ID, configFromLanguage: (c) => writerConfig(rule3, c), create: createFittedPairTrigramWriter });
const gen3 = createGenerator(englishConfig);
const sylText = (s: any) => `${s.stress ?? ""}${[...s.onset, ...s.nucleus, ...s.coda].map((p: any) => p.sound ?? p).join(" ")}`;
const show = (v: any) => JSON.stringify(v, (k, x) => (x && typeof x === "object" && "sound" in x && "mannerOfArticulation" in x) ? x.sound : x);
for (const seed of process.argv.slice(2).map(Number)) {
  const a: any = generateWord({ seed, trace: true }), b: any = gen3.generateWord({ seed, trace: true });
  console.log(`\n== seed ${seed}: main ${a.written.clean} ${a.pronunciation} | rule3 ${b.written.clean} ${b.pronunciation}`);
  console.log("trace keys", Object.keys(a.trace).join(","));
  const n = Math.max(a.trace.stages.length, b.trace.stages.length);
  for (let i = 0; i < n; i++) {
    const x = a.trace.stages[i], y = b.trace.stages[i];
    const same = show(x) === show(y);
    console.log(`${same ? "  " : "!!"} ${x?.name} ${same ? "" : `\n     main:  ${show(x?.after ?? x).slice(0, 400)}\n     rule3: ${show(y?.after ?? y).slice(0, 400)}`}`);
  }
  for (const key of ["structural", "repairs", "rootAttempts", "rootSelection"]) if (key in a.trace) console.log(key, "main", show(a.trace[key]).slice(0, 700), "\n   rule3", show(b.trace[key]).slice(0, 700));
}
