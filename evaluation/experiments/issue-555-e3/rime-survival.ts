/**
 * Measure how often engine-drawn nucleus+coda pairs survive post-selection
 * repairs (#555 E3). Compares the generateSyllables after-snapshot to the
 * final word syllables on a quality capture.
 *
 * Usage:
 *   node --import tsx evaluation/experiments/issue-555-e3/rime-survival.ts \
 *     --run /path/to/capture --out /path/to/rime-survival.json
 */
import { createReadStream } from "node:fs";
import { mkdir, readdir, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { createInterface } from "node:readline";
import { createGunzip } from "node:zlib";
import { parseArgs } from "node:util";

interface SyllableSnap {
  onset: string[];
  nucleus: string[];
  coda: string[];
}

interface Draw {
  profile: string;
  seed: number;
  drawIndex: number;
  word: {
    syllables: Array<{ onset: { sound: string }[]; nucleus: { sound: string }[]; coda: { sound: string }[] }>;
    trace?: {
      engine?: string;
      stages?: Array<{ name: string; after: SyllableSnap[] }>;
      structural?: Array<{ event: string }>;
    };
  };
}

function rimeKey(syllable: { nucleus: string[]; coda: string[] }): string {
  return `${syllable.nucleus.join(" ")}|${syllable.coda.join(" ")}`;
}

function surfaceRime(syllable: Draw["word"]["syllables"][number]): string {
  return `${syllable.nucleus.map((p) => p.sound).join(" ")}|${syllable.coda.map((p) => p.sound).join(" ")}`;
}

async function* readDraws(path: string): AsyncGenerator<Draw> {
  const stream = createReadStream(path).pipe(createGunzip());
  const lines = createInterface({ input: stream, crlfDelay: Infinity });
  for await (const line of lines) {
    if (!line.trim()) continue;
    yield JSON.parse(line) as Draw;
  }
}

async function main() {
  const { values } = parseArgs({
    options: { run: { type: "string" }, out: { type: "string" } },
  });
  if (!values.run || !values.out) throw new Error("--run and --out are required.");
  const runDir = resolve(values.run);
  const wordsDir = join(runDir, "words");
  const files = (await readdir(wordsDir))
    .filter((name) => name.endsWith(".jsonl.gz"))
    .sort()
    .map((name) => join(wordsDir, name));
  if (files.length === 0) throw new Error(`No word archives under ${wordsDir}`);

  let words = 0;
  let rimes = 0;
  let survived = 0;
  let wordsWithRewrite = 0;
  let engine: string | undefined;
  const byRepair = {
    stressedNucleus: { words: 0 },
    rootNucleus: { words: 0 },
    unstressedAlternation: { words: 0 },
  };
  const byRootSyllables: Record<string, { rimes: number; survived: number }> = {};

  for (const drawsPath of files) {
    for await (const draw of readDraws(drawsPath)) {
      words++;
      engine ??= draw.word.trace?.engine;
      const stages = draw.word.trace?.stages ?? [];
      const generated = stages.find((s) => s.name === "generateSyllables")?.after;
      if (!generated) continue;
      const finalSyllables = draw.word.syllables;
      // Morphology may add syllables; compare the root prefix of equal length.
      const rootCount = generated.length;
      const rootFinal = finalSyllables.slice(0, rootCount);
      if (rootFinal.length !== rootCount) continue;

      const bucket = byRootSyllables[String(rootCount)] ??= { rimes: 0, survived: 0 };
      let wordRewrote = false;
      let wordStressed = false;
      let wordRoot = false;
      let wordAlt = false;
      const names = new Set(stages.map((s) => s.name));
      for (let i = 0; i < rootCount; i++) {
        rimes++;
        bucket.rimes++;
        const before = rimeKey(generated[i]);
        const after = surfaceRime(rootFinal[i]);
        if (before === after) {
          survived++;
          bucket.survived++;
        } else {
          wordRewrote = true;
          const nucBefore = generated[i].nucleus.join(" ");
          const nucAfter = rootFinal[i].nucleus.map((p) => p.sound).join(" ");
          if (nucBefore !== nucAfter) {
            if (names.has("repairStressedNuclei")) wordStressed = true;
            if (names.has("repairNucleusWordPositions")) wordRoot = true;
            if (names.has("alternateUnstressedRootNuclei")) wordAlt = true;
          }
        }
      }
      if (wordRewrote) wordsWithRewrite++;
      if (wordStressed) byRepair.stressedNucleus.words++;
      if (wordRoot) byRepair.rootNucleus.words++;
      if (wordAlt) byRepair.unstressedAlternation.words++;
    }
  }

  const report = {
    engine,
    words,
    rimes,
    survived,
    survivalRate: rimes ? survived / rimes : null,
    wordsWithAnyRewrite: wordsWithRewrite,
    wordsWithAnyRewriteRate: words ? wordsWithRewrite / words : null,
    byRootSyllables: Object.fromEntries(
      Object.entries(byRootSyllables).map(([k, v]) => [
        k,
        { ...v, survivalRate: v.rimes ? v.survived / v.rimes : null },
      ]),
    ),
    repairStagePresenceAmongNucleusRewrites: byRepair,
  };

  const out = resolve(values.out);
  await mkdir(dirname(out), { recursive: true });
  await writeFile(out, `${JSON.stringify(report, null, 2)}\n`);
  process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
}

await main();
