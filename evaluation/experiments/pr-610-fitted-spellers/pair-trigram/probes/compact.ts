// One more compact encoding of the trigram table, measured only: each history's followers as one string of
// base-36 pair numbers, each the gap from the one before, with ":count" only when the count is above 1.
// Histories likewise as one string of base-36 gaps between keys (before · pairCount + last). Also the dist-style
// size of the plain layout (JSON re-spaced as tsc emits it).
import { readFileSync } from "node:fs"; import { gzipSync } from "node:zlib";
const t = JSON.parse(readFileSync("src/core/writers/data/fitted-pair-trigram-v1.json", "utf8"));
const keys: number[] = []; for (let k = 0; k < t.histories.length; k += 2) keys.push(t.histories[k] * t.pairCount + t.histories[k + 1]);
const gaps = (xs: number[]) => xs.map((x, i) => (x - (i ? xs[i - 1] : 0)).toString(36));
const compact = { ...t, histories: gaps(keys).join(","), follows: t.follows.map((f: number[]) => { const w: number[] = [], c: number[] = []; for (let k = 0; k < f.length; k += 2) { w.push(f[k]); c.push(f[k + 1]); } return gaps(w).map((g, i) => c[i] > 1 ? `${g}:${c[i].toString(36)}` : g).join(","); }) };
const plain = JSON.stringify(t) + "\n", spaced = JSON.stringify(t, null, 0).replace(/,/g, ", ");
const c = JSON.stringify(compact) + "\n";
const kb = (s: string) => `${(Buffer.byteLength(s) / 1000).toFixed(1)} KB, gzip ${(gzipSync(s, { level: 9 }).length / 1000).toFixed(1)} KB`;
console.log({ plain: kb(plain), plainRespacedLikeDist: kb(spaced), compact: kb(c), compactRespaced: kb(c.replace(/","/g, '", "')) });
