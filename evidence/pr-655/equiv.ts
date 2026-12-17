import { generateWord } from "../src/core/generate.js";
import { createSeededRng } from "../src/utils/random.js";
import { createHash } from "crypto";
const N = Number(process.argv[2] ?? 20000);
const out: string[] = [];
for (const morphology of [true, false]) {
  const rand = createSeededRng(morphology ? 7 : 8);
  for (let i = 0; i < N; i++) { const w = generateWord({ rand, morphology }); out.push(w.written.clean + "\t" + w.pronunciation + "\t" + w.syllables.length); }
}
const tr = createSeededRng(9);
for (let i = 0; i < 500; i++) out.push(JSON.stringify(generateWord({ rand: tr, morphology: true, trace: true }).trace?.graphemeSelections));
console.log(createHash("sha256").update(out.join("\n")).digest("hex"), out.length);
