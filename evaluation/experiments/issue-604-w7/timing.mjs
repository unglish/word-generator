import { performance } from "node:perf_hooks";
import { writeFileSync } from "node:fs";
import { createSeededRng } from "../../../src/index.ts";
import { arms, generators } from "./arms.mjs";
const median = (x) => {
  const a = [...x].sort((a, b) => a - b);
  return (a[Math.floor(a.length / 2)] + a[Math.floor((a.length - 1) / 2)]) / 2;
};
const n = Number(process.argv[2] ?? 1500);
const rotation = arms.map((_, i) => [0, 1, 4, 2, 3].map((k) => (k + i) % arms.length));
const orders = [...rotation, ...rotation.map((row) => row.slice().reverse())];
const timings = {};
for (const morphology of [false, true]) {
  const run = (arm, seed, size) => {
    const rand = createSeededRng(seed);
    let letters = 0;
    const g = generators[arm];
    const start = performance.now();
    for (let i = 0; i < size; i++)
      letters += g.generateWord({ rand, morphology, trace: false }).written.clean.length;
    return { rate: (1000 * size) / (performance.now() - start), letters };
  };
  for (const i of orders[0]) run(i, 442211, 500);
  const blocks = [];
  for (let k = 0; k < orders.length; k++) {
    const order = orders[k];
    const seed = 6040700 + k;
    const row = { seed, order: order.map((i) => arms[i]), measurements: {} };
    for (const i of order) row.measurements[arms[i]] = run(i, seed, n);
    blocks.push(row);
  }
  const summary = Object.fromEntries(
    arms.map((a) => [
      a,
      {
        wordsPerSecond: median(blocks.map((b) => b.measurements[a].rate)),
        relative: median(blocks.map((b) => b.measurements[a].rate / b.measurements.current.rate)),
      },
    ]),
  );
  timings[morphology ? "lexicon-default" : "lexicon-bare"] = { n, blocks, summary };
  console.log({ morphology, summary });
}
writeFileSync("timings.json", JSON.stringify(timings, null, 2) + "\n");
