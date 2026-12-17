import { generateWord } from "../src/core/generate.js";
import { createSeededRng } from "../src/utils/random.js";
const N = Number(process.argv[2] ?? 50000);
const rand = createSeededRng(1);
for (let i = 0; i < 5000; i++) generateWord({ rand, morphology: true });
const t = performance.now();
for (let i = 0; i < N; i++) generateWord({ rand, morphology: true });
const ms = performance.now() - t;
console.log(`${N} words in ${ms.toFixed(0)}ms => ${(N / ms * 1000).toFixed(0)} words/s, ${(ms*1000/N).toFixed(1)}us/word`);
