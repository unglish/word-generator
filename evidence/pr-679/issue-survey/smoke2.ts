import { generateWord } from "/Users/ryanbetts/.t3/worktrees/word-generator/t3-c9d9cb62-515c9dc36c5649fc/src/index.ts";
let n = 0;
for (let s = 0; s < 200 && n < 2; s++) { const w: any = generateWord({ seed: s, trace: true }); if (w.trace.morphology?.template !== "bare") { n++; console.log(s, w.written.clean, w.pronunciation, JSON.stringify(w.trace.morphology)); console.log(JSON.stringify(w.lexical, (k, v) => (k === "onset" || k === "nucleus" || k === "coda") && Array.isArray(v) ? v.map((p: any) => p.sound) : v)); } }
