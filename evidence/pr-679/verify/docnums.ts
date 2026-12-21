import { readFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
const tree = process.argv[2];
const { deriveLetterLevels } = await import(`${tree}/src/core/writers/fitted-pair-letter-levels.ts`);
const read = (f: string) => readFileSync(`${tree}/src/core/writers/data/${f}`);
const bigB = read("fitted-pair-bigram-v2.json"), triB = read("fitted-pair-trigram-v2.json");
const big = JSON.parse(bigB.toString()), tri = JSON.parse(triB.toString());
const kb = (b: Buffer) => `${(b.length / 1024).toFixed(1)}KB/${(gzipSync(b).length / 1024).toFixed(1)}KB gz`;
const total = (f: number[][]) => f.flat().filter((_, k) => k % 2).reduce((a, b) => a + b, 0);
const lv = deriveLetterLevels(big, tri, (p: number) => big.pairs[p].split(" ")[0]);
const ends = new Map<string, Set<string>>();
for (const key of big.pairs.slice(1)) { const parts = key.split(" "); if (parts.length !== 2) continue; const m = parts[1].match(/^(.*)([+-])\$$/); const s = m ? m[1] : parts[1]; if (!ends.has(s)) ends.set(s, new Set()); ends.get(s)!.add(m ? m[2] : "plain"); }
const onlyStressed = [...ends].filter(([, v]) => v.has("+") && !v.has("-")).map(([s]) => s);
const onlyUnstressed = [...ends].filter(([, v]) => v.has("-") && !v.has("+")).map(([s]) => s);
const noEnd = [...ends].filter(([, v]) => !v.has("+") && !v.has("-")).map(([s]) => s);
console.log(JSON.stringify({ pairs: big.pairs.length - 1, bigram: kb(bigB), trigram: kb(triB), histories: tri.follows.length, triCounts: total(tri.follows), bigCounts: total(big.follows),
  letterAndPair: lv.letterAndPair.size, lastTwo: lv.lastTwoLetters.size, last: lv.lastLetter.size, onlyStressed, onlyUnstressed, noEnd, sounds: ends.size }));
