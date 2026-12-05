/** Reproduce the exploratory cell selection from saved paired draws. */
import { createReadStream, readFileSync } from "node:fs";
import { join } from "node:path";
import { createInterface } from "node:readline";
import { createGunzip } from "node:zlib";
import { loadFittedEngineTables } from "../../../../src/core/engines/fitted-data.ts";
const input = process.argv[2];
if (!input) throw Error("Expected the projections directory");
const protocol = JSON.parse(readFileSync(new URL("../../../quality/protocol.json", import.meta.url)));
const seeds = protocol.profiles.find((p) => p.id === "lexicon-bare").seeds.development.slice(0, 3);
const batchSize = 2000;
const counts = {};
const arms = ["control", "noTarget", "respell", "firstProposal"];
for (const seed of seeds) {
  counts[seed] = Object.fromEntries(arms.map((a) => [a, { mono: {}, init: {} }]));
  const stream = createReadStream(join(input, "lexicon-bare-" + seed + ".jsonl.gz")).pipe(createGunzip());
  const lines = createInterface({ input: stream });
  let draw = 0;
  for await (const line of lines) {
    const row = JSON.parse(line);
    if (row.seed !== seed || row.draw !== draw) throw Error("Draw coordinate mismatch");
    for (const arm of arms) {
      const root = arm === "firstProposal" ? row.firstProposal.root : row.arms[arm].root.syllables;
      const table = counts[seed][arm][root.length === 1 ? "mono" : "init"];
      const value = root[0].nucleus[0];
      table[value] = (table[value] ?? 0) + 1;
    }
    if (++draw === batchSize) break;
  }
  stream.destroy();
  if (draw !== batchSize) throw Error("Missing draws");
}
const raw = loadFittedEngineTables().nucleusByOnset;
const out = {};
for (const pos of ["mono", "init"]) {
  const reference = {};
  for (const [key, options] of Object.entries(raw))
    if (key.startsWith(pos + "|"))
      for (const { outcome, weight } of options) reference[outcome] = (reference[outcome] ?? 0) + weight;
  function share(table, sound) {
    return (table[sound] ?? 0) / Object.values(table).reduce((a, b) => a + b, 0);
  }
  out[pos] = Object.keys(reference)
    .map((phone) => {
      const target = share(reference, phone);
      const row = Object.fromEntries(
        arms.map((a) => [
          a,
          seeds.reduce((n, seed) => n + share(counts[seed][a][pos], phone), 0) / seeds.length,
        ]),
      );
      return {
        phone,
        target,
        ...row,
        extraDistance: Math.abs(row.respell - target) - Math.abs(row.control - target),
      };
    })
    .sort((a, b) => b.extraDistance - a.extraDistance);
}
console.log(JSON.stringify({ seeds, batchSize, rawCounts: counts, positionMarginals: out }, null, 2));
