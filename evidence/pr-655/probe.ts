import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";
import { generateWord } from "../src/core/generate.js";
import { createSeededRng } from "../src/utils/random.js";
import fs from "node:fs";

const PRON: Record<string, string[]> = {
  a: ["ə", "eɪ"], i: ["aɪ"], it: ["ɪt"], for: ["fɔr", "fər", "fɔ"], not: ["nɑt", "nɒt"], he: ["hi"], do: ["du"], his: ["hɪz"],
  by: ["baɪ"], my: ["maɪ"], their: ["ðɛr", "ðɛə", "ðeər", "ðeɪr"], if: ["ɪf"], get: ["ɡɛt"], him: ["hɪm"], into: ["ɪntu", "ɪntə"],
  only: ["əʊnli", "oʊnli"], also: ["ɔlsəʊ", "ɑlsəʊ", "ɔlsoʊ", "ɑlsoʊ"], even: ["ivən", "ivn"], any: ["ɛni"], us: ["ʌs"],
};
const norm = (p: string) => p.replace(/[ʰˈˌː.]/g, "").replace(/g/g, "ɡ");

if (isMainThread) {
  const src = fs.readFileSync("demo/commonWordsWorker.js", "utf8");
  const targets = [...src.matchAll(/'([^']+)'/g)].map(m => m[1]);
  const W = Number(process.argv[2] ?? 8), seconds = Number(process.argv[3] ?? 60);
  const total = { words: 0, hits: {} as Record<string, number>, homo: {} as Record<string, Record<string, number>>, len: [0, 0, 0, 0] };
  let done = 0;
  for (let w = 0; w < W; w++) {
    const worker = new Worker(new URL(import.meta.url), { workerData: { seed: 1000 + w, seconds, targets } });
    worker.on("message", (r) => {
      total.words += r.words;
      for (const [k, v] of Object.entries(r.hits as Record<string, number>)) total.hits[k] = (total.hits[k] ?? 0) + v;
      for (const [k, m] of Object.entries(r.homo as Record<string, Record<string, number>>)) for (const [s, v] of Object.entries(m)) ((total.homo[k] ??= {})[s] = (total.homo[k][s] ?? 0) + v);
      r.len.forEach((v: number, i: number) => total.len[i] += v);
      if (++done === W) {
        console.log("words", total.words, "letters<=3 counts [1,2,3]", total.len.slice(1));
        const rows = targets.map(t => [t, total.hits[t] ?? 0] as const).sort((a, b) => a[1] - b[1]);
        for (const [t, c] of rows) console.log(t.padEnd(8), String(c).padStart(7), (c / total.words * 1e6).toFixed(2).padStart(8) + "/M");
        for (const [t, m] of Object.entries(total.homo)) console.log("HOMO", t, Object.entries(m).sort((a, b) => b[1] - a[1]).slice(0, 12).map(([s, v]) => `${s}:${v}`).join(" "));
      }
    });
  }
} else {
  const { seed, seconds, targets } = workerData as { seed: number; seconds: number; targets: string[] };
  const set = new Set(targets);
  const byPron = new Map<string, string>();
  for (const [t, ps] of Object.entries(PRON)) for (const p of ps) byPron.set(norm(p), t);
  const rand = createSeededRng(seed);
  const hits: Record<string, number> = {}, homo: Record<string, Record<string, number>> = {}, len = [0, 0, 0, 0];
  let words = 0;
  const end = Date.now() + seconds * 1000;
  while (Date.now() < end) {
    for (let k = 0; k < 500; k++) {
      const w = generateWord({ rand, morphology: true });
      const s = w.written.clean.toLowerCase();
      words++;
      if (s.length <= 3) len[s.length]++;
      if (set.has(s)) hits[s] = (hits[s] ?? 0) + 1;
      const t = byPron.get(norm(w.pronunciation));
      if (t) (homo[t] ??= {})[s] = (homo[t][s] ?? 0) + 1;
    }
  }
  parentPort!.postMessage({ words, hits, homo, len });
}
