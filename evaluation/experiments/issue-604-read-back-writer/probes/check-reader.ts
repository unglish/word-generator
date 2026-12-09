// The branch reader (src/core/writers/read-back.ts, tables from evaluation/corpus/writer-fit.ts) against the scratch
// stress reader: witnesses and every 50th aligned root, all folds.
import { readAligned } from "./ngram.ts";
import { keyedOfAligned, keyedOfText, makeStressReader } from "./stress-reader.ts";
import { KEYED } from "./witnesses.ts";
import { englishConfig, fallback } from "./common.ts";
const R = process.env.REPO!;
const { fitReadBackPairs } = await import(`${R}/evaluation/corpus/writer-fit.ts`);
const { createReadBackReader, readBackFallback } = await import(`${R}/src/core/writers/read-back.ts`);
const aligned = readAligned(process.argv[2]);
const inventory = englishConfig.phonemes.map((p: any) => p.sound);
const scratch = makeStressReader(aligned, inventory, fallback);
const { pairs, histories } = fitReadBackPairs(aligned as any);
const reader = createReadBackReader(pairs, histories, readBackFallback(pairs, inventory, fallback));
let worst = 0, n = 0, weakDiff = 0;
const cmp = (word: string, keyed: any) => {
  const a = scratch.score(-1, word, keyed), b = reader.read(word, keyed);
  const d = Math.abs(a.postS - b.score); worst = Math.max(worst, d); n++;
  if (a.postS > 0 && Math.abs(a.wS - (b.weakest?.share ?? 1)) > 1e-12) weakDiff++;
  return [a, b] as const;
};
for (const [w, k] of Object.entries(KEYED)) { const [a, b] = cmp(w, keyedOfText(k)); console.log(w, a.postS.toExponential(3), b.score.toExponential(3), b.weakest?.letters, b.weakest?.sounds.join(" "), b.weakest?.share.toExponential(2)); }
const t0 = performance.now();
for (let i = 0; i < aligned.length; i += 50) cmp(aligned[i].spelling, keyedOfAligned(aligned[i]));
console.log({ n, worstAbsDiff: worst, weakestDiffers: weakDiff, msPerPair: ((performance.now() - t0) / (n - 22)).toFixed(2) });
