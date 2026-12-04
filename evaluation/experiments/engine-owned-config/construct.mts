import path from "node:path";
const repo = process.argv[2];
const t0 = performance.now();
const api = await import(path.resolve(repo, "src/index.ts"));
const load = performance.now() - t0;
const times: number[] = [];
for (const engine of ["joint-rime-onset", "legacy-weighted"]) {
  for (let i = 0; i < 30; i++) {
    const t = performance.now();
    const g = api.createGenerator({ ...api.englishConfig, rootEngine: engine });
    g.generateWord({ seed: i, mode: i % 2 ? "text" : "lexicon" }); // forces lazy rime prep for one mode
    times.push(performance.now() - t);
  }
}
times.sort((a, b) => a - b);
console.log(JSON.stringify({ repo: path.basename(path.resolve(repo)), loadMs: +load.toFixed(1), medianCreateMs: +times[times.length >> 1].toFixed(2) }));
