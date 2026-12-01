/**
 * 50k paired control: lexicon-default development seeds (5 × 10_000).
 * Compares origin/main worktree vs current branch on spelling + IPA.
 */
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import { writeFileSync } from "node:fs";

const SEEDS = [69212153, 101601885, 3921817393, 3948943232, 2089697863];
const N = 10_000;
const OPTIONS = { mode: "lexicon", morphology: true };

async function loadGenerator(root) {
  // Prefer built dist if present; otherwise tsx-register via dynamic import of src.
  try {
    const mod = await import(pathToFileURL(`${root}/dist/index.js`).href);
    return mod;
  } catch {
    const require = createRequire(`${root}/package.json`);
    // Fall through to tsx via node --import in the parent command.
    const mod = await import(pathToFileURL(`${root}/src/index.ts`).href);
    return mod;
  }
}

function fingerprint(word) {
  return `${word.written.clean}\t${word.written.hyphenated}\t${word.pronunciation}`;
}

async function capture(label, root) {
  const mod = await loadGenerator(root);
  const { generateWords, englishConfig } = mod;
  const rows = [];
  for (const seed of SEEDS) {
    const words = generateWords(N, { ...OPTIONS, seed });
    for (let i = 0; i < words.length; i++) {
      rows.push({ seed, i, fp: fingerprint(words[i]) });
    }
    console.error(`${label}: seed ${seed} done (${words.length})`);
  }
  return rows;
}

const mainRoot = process.argv[2];
const branchRoot = process.argv[3];
const outPath = process.argv[4];

const before = await capture("main", mainRoot);
const after = await capture("branch", branchRoot);

if (before.length !== after.length) {
  throw new Error(`length mismatch ${before.length} vs ${after.length}`);
}

let changed = 0;
const samples = [];
for (let i = 0; i < before.length; i++) {
  if (before[i].fp !== after[i].fp) {
    changed++;
    if (samples.length < 20) {
      samples.push({
        seed: before[i].seed,
        index: before[i].i,
        before: before[i].fp,
        after: after[i].fp,
      });
    }
  }
}

const report = {
  total: before.length,
  changed,
  unchanged: before.length - changed,
  seeds: SEEDS,
  wordsPerSeed: N,
  samples,
};
writeFileSync(outPath, JSON.stringify(report, null, 2) + "\n");
console.log(JSON.stringify(report, null, 2));
