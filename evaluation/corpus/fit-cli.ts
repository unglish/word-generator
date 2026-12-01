/**
 * E2 vowel-neighbor table fitting (#555).
 *
 *   node --import tsx evaluation/corpus/fit-cli.ts \
 *     --mapped-roots /path/mapped-roots.jsonl --out /path/fresh-dir
 *
 * Optional:
 *   --holdout-seed NAME          fold seed (default e2-vowel-neighbor-v1)
 *   --subsample N                also run X4 on an N-stem subsample (default 16000)
 *   --skip-estimation            raw counts only
 *   --skip-population-check      allow non-X5 populations (tests)
 */
import { createHash } from "node:crypto";
import { mkdir, open, readFile, rmdir, unlink } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { sha256 } from "../review/wordlikeness/model.js";
import { git } from "../quality/git.js";
import { E2_FITTING_ASSUMPTION } from "./fit-assumption.js";
import { compareEstimationMethods } from "./fit-estimate.js";
import {
  assertExpectedPopulation,
  assertSyllableSlotParity,
  countPronunciationLeaks,
  fitCountsDigest,
  fitRawTables,
  parseMappedRootsJsonl,
  serializeFitCounts,
  splitMappedRoots,
  stressedPronunciationKey,
  subsampleMappedRoots,
  type FitRawCounts,
  type MappedRootRow,
} from "./fit-tables.js";
import { jsonDigest } from "./identity.js";

/** Pre-fix spelling fold (for leak comparison only). */
function spellingFold(spelling: string, seed: string): "train" | "dev" | "heldOut" {
  const bucket = createHash("sha256").update(JSON.stringify([seed, spelling])).digest().readUInt32BE(0) % 10_000;
  if (bucket < 8_000) return "train";
  if (bucket < 9_000) return "dev";
  return "heldOut";
}

const { values } = parseArgs({
  options: {
    "mapped-roots": { type: "string" },
    out: { type: "string" },
    "holdout-seed": { type: "string", default: "e2-vowel-neighbor-v1" },
    subsample: { type: "string", default: "16000" },
    "skip-estimation": { type: "boolean", default: false },
    "skip-population-check": { type: "boolean", default: false },
  },
});

if (!values["mapped-roots"] || !values.out) {
  throw new Error("Use --mapped-roots X5_MAPPED_ROOTS.jsonl --out NEW_DIRECTORY");
}

const outputDirectory = resolve(values.out);
const mappedPath = resolve(values["mapped-roots"]);
const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const mappedText = await readFile(mappedPath, "utf8");
const mappedDigest = sha256(mappedText);
const rows = parseMappedRootsJsonl(mappedText);
const subsampleSize = Number(values.subsample);
if (!Number.isSafeInteger(subsampleSize) || subsampleSize < 0) {
  throw new Error("--subsample must be a nonnegative integer (0 skips the 16k arm).");
}

const owned: string[] = [];
async function write(name: string, content: string) {
  const file = await open(join(outputDirectory, name), "wx");
  owned.push(name);
  try {
    await file.writeFile(content);
  } finally {
    await file.close();
  }
  return sha256(content);
}

function runEstimation(population: readonly MappedRootRow[], label: string, seed: string) {
  const folds = splitMappedRoots(population, seed);
  const train = fitRawTables(folds.train, { weighting: "surface" });
  const dev = fitRawTables(folds.dev, { weighting: "surface" });
  const heldOut = fitRawTables(folds.heldOut, { weighting: "surface" });
  const spellingTrain = population.filter(row => spellingFold(row.source.spelling, seed) === "train");
  const spellingHeldOut = population.filter(row => spellingFold(row.source.spelling, seed) === "heldOut");
  return {
    label,
    roots: population.length,
    pronunciations: new Set(population.map(row => stressedPronunciationKey(row.phones))).size,
    holdoutSeed: seed,
    foldPolicy: "stressed-pronunciation-v1",
    foldSizes: {
      train: folds.train.length,
      dev: folds.dev.length,
      heldOut: folds.heldOut.length,
    },
    pronunciationLeak: {
      spellingKeyedHeldOutStems: spellingHeldOut.length,
      spellingKeyedHeldOutStemsSharingTrainPronunciation: countPronunciationLeaks(spellingTrain, spellingHeldOut),
      pronunciationKeyedLeaks: countPronunciationLeaks(folds.train, folds.heldOut),
    },
    methods: compareEstimationMethods(train.neighbor, dev.neighbor, heldOut.neighbor),
    rareTailCounts: {
      trainVowelNext: rareShare(train),
      heldOutVowelNext: rareShare(heldOut),
    },
  };
}

await mkdir(outputDirectory);
const files: Record<string, string> = {};
try {
  const surface = fitRawTables(rows, { weighting: "surface" });
  const distinct = fitRawTables(rows, { weighting: "distinct" });
  assertSyllableSlotParity(surface);
  assertSyllableSlotParity(distinct);
  if (!values["skip-population-check"]) {
    assertExpectedPopulation(surface);
    assertExpectedPopulation(distinct);
  }

  files["counts-surface.json"] = await write("counts-surface.json", serializeFitCounts(surface));
  files["counts-distinct.json"] = await write("counts-distinct.json", serializeFitCounts(distinct));

  let estimation: unknown = null;
  if (!values["skip-estimation"]) {
    const seed = values["holdout-seed"]!;
    const full = runEstimation(rows, "full-reference", seed);
    const arms: unknown[] = [full];
    if (subsampleSize > 0) {
      const sample = subsampleMappedRoots(rows, Math.min(subsampleSize, rows.length), seed);
      arms.push(runEstimation(sample, `subsample-${sample.length}`, seed));
    }
    estimation = { holdoutSeed: seed, foldPolicy: "stressed-pronunciation-v1", arms };
    files["estimation.json"] = await write("estimation.json", `${JSON.stringify(estimation)}\n`);
  }

  const assumption = {
    ...E2_FITTING_ASSUMPTION,
    recordedAtCommit: git(root, "rev-parse", "HEAD"),
  };
  files["assumption.json"] = await write("assumption.json", `${JSON.stringify(assumption)}\n`);

  const manifest = {
    version: "e2-fit-run-v2",
    assumption: E2_FITTING_ASSUMPTION.version,
    mappedRoots: { path: mappedPath, sha256: mappedDigest, roots: rows.length },
    holdoutSeed: values["skip-estimation"] ? null : values["holdout-seed"],
    foldPolicy: values["skip-estimation"] ? null : "stressed-pronunciation-v1",
    digests: {
      surface: fitCountsDigest(surface),
      distinct: fitCountsDigest(distinct),
      files,
    },
    reconciliation: {
      e1aNativePairs: surface.nativePairs,
      syllableSlots: {
        onset: surface.syllables.onset.total,
        withheldOnset: surface.syllables.withheldOnset.total,
        rime: surface.syllables.rime.total,
        withheldRime: surface.syllables.withheldRime.total,
        policy: surface.syllables.policy,
      },
      neighborEvents: {
        vowelNext: surface.neighbor.vowelNext.total,
        previousVowel: surface.neighbor.previousVowel.total,
        interlude: surface.neighbor.interlude.total,
        phonemes: surface.neighbor.phonemes.total,
      },
    },
    estimation: estimation ? jsonDigest(estimation) : null,
  };
  files["manifest.json"] = await write("manifest.json", `${JSON.stringify(manifest)}\n`);
  console.log(JSON.stringify({
    out: outputDirectory,
    surfaceDigest: manifest.digests.surface,
    distinctDigest: manifest.digests.distinct,
    files: manifest.digests.files,
  }));
} catch (error) {
  await Promise.all(owned.map(name => unlink(join(outputDirectory, name)).catch(() => undefined)));
  await rmdir(outputDirectory).catch(() => undefined);
  throw error;
}

function rareShare(counts: FitRawCounts) {
  let rare = 0;
  for (const count of Object.values(counts.neighbor.vowelNext.counts)) if (count <= 2) rare += count;
  return counts.neighbor.vowelNext.total ? rare / counts.neighbor.vowelNext.total : 0;
}
