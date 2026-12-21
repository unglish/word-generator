import { generateWord } from "/Users/ryanbetts/.t3/worktrees/word-generator/t3-c9d9cb62-515c9dc36c5649fc/src/index.ts";
for (const seed of [443829]) {
  const w = generateWord({ seed, morphology: true, trace: true });
  const m: any = w.trace!.morphology;
  console.log(seed, w.written.clean, w.pronunciation, JSON.stringify(m?.realization?.prefix ?? m?.prefix ?? Object.keys(m ?? {})).slice(0, 300), w.trace!.baseSpelling?.surface);
}
