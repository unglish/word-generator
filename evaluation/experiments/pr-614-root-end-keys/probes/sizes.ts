// Table sizes in source and the counts the chain builds from them, for one checkout and table version.
//   bun sizes.ts <checkout> v1|v2
import { readFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
const R = process.argv[2], ver = process.argv[3];
const { deriveLetterLevels } = await import(`${R}/src/core/writers/fitted-pair-letter-levels.ts`);
const b = JSON.parse(readFileSync(`${R}/src/core/writers/data/fitted-pair-bigram-${ver}.json`, "utf8"));
const t = JSON.parse(readFileSync(`${R}/src/core/writers/data/fitted-pair-trigram-${ver}.json`, "utf8"));
const kb = (f: string) => { const s = readFileSync(f); return `${s.length} bytes, ${(s.length / 1024).toFixed(0)} KB (${(gzipSync(s).length / 1024).toFixed(0)} KB gzipped)`; };
const letters = (p: number) => b.pairs[p].split(" ")[0];
const d = deriveLetterLevels(b, t, letters);
console.log(JSON.stringify({ pairs: b.pairs.length - 1, bigrams: b.follows.reduce((a: number, f: number[]) => a + f.length / 2, 0), histories: t.histories.length / 2, counts: t.follows.reduce((a: number, f: number[]) => a + f.length / 2, 0),
  letterAndPair: d.letterAndPair.size, lastTwo: d.lastTwoLetters.size, lastLetter: d.lastLetter.size,
  bigramFile: kb(`${R}/src/core/writers/data/fitted-pair-bigram-${ver}.json`), trigramFile: kb(`${R}/src/core/writers/data/fitted-pair-trigram-${ver}.json`) }, null, 1));
