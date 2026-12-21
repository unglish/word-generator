import { generateWord } from "/Users/ryanbetts/.t3/worktrees/word-generator/t3-c9d9cb62-515c9dc36c5649fc/src/index.ts";
const w: any = generateWord({ seed: 1315, trace: true });
console.log(w.written.clean, w.pronunciation, Object.keys(w), Object.keys(w.trace));
console.log(JSON.stringify(w.lexical).slice(0, 600));
console.log(JSON.stringify(w.trace.morphology).slice(0, 1500));
console.log(JSON.stringify(w.trace.graphemeSelections[0]).slice(0, 400));
console.log(JSON.stringify(w.trace.baseSpelling).slice(0, 600));
const t0 = Date.now(); for (let s = 0; s < 3000; s++) generateWord({ seed: s, trace: true }); console.log("ms/3000", Date.now() - t0);
