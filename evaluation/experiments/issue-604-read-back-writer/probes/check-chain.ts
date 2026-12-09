// Check the scratch chain's P(w | a b) against ngram.ts (string-keyed, checked against the shipped writer before).
import { buildNgram, readAligned } from "./ngram.ts";
import { buildChain, chainTables } from "./chain.ts";
import { fallback } from "./common.ts";
const aligned = readAligned(process.argv[2]);
const tables = chainTables(aligned);
for (const order of [2, 3] as const) {
  const chain = buildChain(tables, order, fallback);
  const ref: any = buildNgram(aligned, order, fallback);
  const idOf = new Map(chain.letters.map((l, i) => [i === 0 ? "" : [l, ...chain.sounds[i]].join(" "), i]));
  let worst = 0, n = 0;
  for (let r = 0; r < aligned.length; r += 37) {
    const keys = aligned[r].pairs.map((p) => [p.letters, ...p.sounds.map((s) => s.sound)].join(" "));
    const toks = [ref.NONE, ref.EDGE, ...keys, ref.EDGE];
    const ids = [-1, 0, ...keys.map((k) => idOf.get(k)!), 0];
    let a = 1, b = 1;
    for (let i = 2; i < toks.length; i++) { a *= ref.p(toks[i - 2], toks[i - 1], toks[i]); b *= chain.p(ids[i - 2], ids[i - 1], ids[i]); }
    worst = Math.max(worst, Math.abs(Math.log(a / b))); n++;
  }
  console.log({ order, roots: n, worstLogDiff: worst });
}
