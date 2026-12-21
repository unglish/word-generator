import { generateWord } from "/Users/ryanbetts/.t3/worktrees/word-generator/t3-c9d9cb62-515c9dc36c5649fc/src/index.ts";
const [from, to] = process.argv.slice(2).map(Number);
for (let seed = from; seed < to; seed++) {
  const w = generateWord({ seed, morphology: true });
  if (w.written.clean === "into" && w.pronunciation === "ˌɪnˈtʰu") { console.log(seed); }
}
