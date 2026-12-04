/**
 * Replay capture: full seeded words + traces + RNG draw counts through public APIs.
 * Usage: node --import tsx replay.ts <repoDir> <out.jsonl>
 */
import { createHash } from "node:crypto";
import { writeFileSync } from "node:fs";
import path from "node:path";

const [repo, out] = process.argv.slice(2);
const api = await import(path.resolve(repo, "src/index.ts"));
const { createGenerator, generateWord, generateWords, englishConfig, createSeededRng } = api;

function stable(value: unknown): string {
  return JSON.stringify(value, (_k, v) => {
    if (v instanceof Map) return { __map: [...v.entries()] };
    if (v instanceof Set) return { __set: [...v] };
    if (v instanceof RegExp) return { __re: String(v) };
    if (typeof v === "number" && !Number.isFinite(v)) return String(v);
    return v;
  });
}
const hash = (s: string) => createHash("sha256").update(s).digest("hex").slice(0, 20);

function counting(seed: number) {
  const inner = createSeededRng(seed);
  const rng = () => { rng.calls++; return inner(); };
  rng.calls = 0;
  return rng as (() => number) & { calls: number };
}

const { rootEngine: _omit, ...withoutEngine } = englishConfig;
const gw = englishConfig.generationWeights;
const overrides: Record<string, object> = {
  base: {},
  reorderedRepairs: { rootRepairs: ["repairClusterShape", "repairHAfterBackVowel", "repairFinalCoda", "repairClusters"] },
  noGlides: { hiatusPolicy: { ...englishConfig.hiatusPolicy, postVowelGlideMultiplier: 0 } },
  dropHeavy: { generationWeights: { ...gw, boundaryPolicy: { equalSonorityDrop: 0.9, risingCodaDrop: 0.9 } } },
  noRepetition: { rootRepetition: undefined, unstressedRootNuclei: undefined },
  boundaryZero: {
    clusterWeights: {
      ...englishConfig.clusterWeights,
      onset: { ...englishConfig.clusterWeights?.onset, "s,t": 0 },
      boundary: { ...englishConfig.clusterWeights?.boundary, n: { ...englishConfig.clusterWeights?.boundary?.n, t: 0.001 } },
    },
  },
  noFinalProfile: {
    generationWeights: { ...gw, codaLength: { ...gw.codaLength, rootFinalByMode: undefined } },
  },
};

const lines: string[] = [];
function record(label: string, words: unknown[], calls?: number) {
  const body = stable(words);
  lines.push(JSON.stringify({ label, hash: hash(body), calls, written: (words as { written: { clean: string } }[]).map(w => w.written.clean).join(" ") }));
}

const syllableCounts = [undefined, 1, 2, 3, 4, 5, 7];
const configs: [string, object][] = [];
for (const engine of ["joint-rime-onset", "legacy-weighted", "omitted"]) {
  for (const [name, o] of Object.entries(overrides)) {
    if (engine === "omitted" && name !== "base") continue;
    const cfg = engine === "omitted" ? { ...withoutEngine } : { ...englishConfig, rootEngine: engine, ...o };
    configs.push([`${engine}/${name}`, cfg]);
  }
}

for (const [label, cfg] of configs) {
  const gen = createGenerator(cfg);
  const seeds = label.endsWith("/base") ? 30 : 10;
  for (let seed = 0; seed < seeds; seed++) {
    for (const mode of ["lexicon", "text"]) {
      for (const morphology of [true, false]) {
        for (const syllableCount of syllableCounts) {
          const rand = counting(seed * 7919 + 13);
          const word = gen.generateWord({ rand, mode, morphology, syllableCount, trace: true });
          record(`${label}|rand|${seed}|${mode}|${morphology}|${syllableCount}`, [word], rand.calls);
          if (syllableCount === undefined) {
            const seeded = gen.generateWord({ seed, mode, morphology, trace: true });
            record(`${label}|seed|${seed}|${mode}|${morphology}`, [seeded]);
          }
        }
      }
    }
  }
  // Continuous stream through one shared RNG.
  for (const mode of ["lexicon", "text"]) {
    const rand = counting(4242);
    const stream = [];
    for (let i = 0; i < 60; i++) stream.push(gen.generateWord({ rand, mode, trace: i % 3 === 0 }));
    record(`${label}|stream|${mode}`, stream, rand.calls);
  }
}

// Default English entry points.
for (const mode of ["lexicon", "text"]) {
  for (const morphology of [true, false]) {
    record(`default|generateWords|${mode}|${morphology}`, generateWords(80, { seed: 99, mode, morphology, trace: true }));
    for (let seed = 0; seed < 20; seed++) {
      record(`default|generateWord|${seed}|${mode}|${morphology}`, [generateWord({ seed, mode, morphology, trace: true, syllableCount: seed % 8 })]);
    }
  }
}
// Untraced words must match the traced ones minus the trace.
for (let seed = 0; seed < 40; seed++) {
  const w = generateWord({ seed });
  record(`default|untraced|${seed}`, [w]);
}

writeFileSync(out, lines.join("\n") + "\n");
console.log(`${lines.length} records -> ${out}`);
