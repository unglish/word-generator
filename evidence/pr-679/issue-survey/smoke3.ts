import { generateWord } from "/Users/ryanbetts/.t3/worktrees/word-generator/t3-c9d9cb62-515c9dc36c5649fc/src/index.ts";
const w: any = generateWord({ seed: 1, trace: true });
console.log(w.trace.stages.map((s: any) => s.name).join(", "));
const w2: any = generateWord({ seed: 1, trace: true, morphology: false });
console.log(w2.written.clean, w2.trace.morphology);
